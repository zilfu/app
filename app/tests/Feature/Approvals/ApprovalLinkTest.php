<?php

use App\Enums\OrganizationRole;
use App\Enums\PostStatus;
use App\Http\Resources\ClientReviewResource;
use App\Jobs\PublishPost;
use App\Mail\Approvals\ChangesRequested;
use App\Mail\Approvals\PostApproved;
use App\Models\Account;
use App\Models\ApprovalLink;
use App\Models\Media;
use App\Models\OrganizationMember;
use App\Models\Post;
use App\Models\PostReview;
use App\Models\Space;
use App\Models\User;
use App\Services\Posts\PostReviewService;
use App\Support\Branding;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;

beforeEach(function () {
    Mail::fake();
    Queue::fake();

    $this->owner = User::factory()->gifted()->create();
    $this->space = Space::factory()->for($this->owner)->create(['name' => 'Bakery']);
    $this->account = Account::factory()->instagram()->for($this->space)->create();
    $this->writer = approvalLinkMember($this->space, OrganizationRole::Creator);
    $this->link = ApprovalLink::mint($this->space, $this->owner);
});

function approvalLinkMember(Space $space, OrganizationRole $role): User
{
    $user = User::factory()->create();
    $space->members()->attach($user->id, ['permissions' => $role->permissionValues(), 'joined_at' => now()]);

    return $user;
}

function waitingReview(Account $account, User $writer, array $attributes = [], ?Carbon $at = null): PostReview
{
    $post = Post::factory()->draft()->for($writer)->for($account)->create($attributes);

    return app(PostReviewService::class)->submit($account->space, $post, $writer, $at === null, $at, false);
}

function clientDecision(ApprovalLink $link, PostReview $review, string $decision, array $data = []): string
{
    test()->from($link->url())->post("/approve/{$link->token}/reviews/{$review->id}/{$decision}", [
        'name' => 'Clara',
        'version' => ClientReviewResource::version($review),
        ...$data,
    ])->assertRedirect($link->url());

    return $link->url();
}

it('shows a client the posts that are waiting, soonest first', function () {
    $later = waitingReview($this->account, $this->writer, ['content' => 'Later'], now()->addWeek());
    $sooner = waitingReview($this->account, $this->writer, ['content' => 'Sooner'], now()->addDay());
    $now = waitingReview($this->account, $this->writer, ['content' => 'Now']);
    Post::factory()->for($this->owner)->for($this->account)->create(['content' => 'Already scheduled']);

    $elsewhere = Account::factory()->for(Space::factory()->for($this->owner))->create();
    waitingReview($elsewhere, $this->owner, ['content' => 'Another client']);

    $this->get($this->link->url())
        ->assertOk()
        ->assertHeader('X-Robots-Tag', 'noindex, nofollow')
        ->assertHeader('Referrer-Policy', 'no-referrer')
        ->assertInertia(fn ($page) => $page
            ->component('approve/show')
            ->where('space_name', 'Bakery')
            ->where('reviews', fn ($reviews) => $reviews->pluck('id')->all() === [$now->id, $sooner->id, $later->id]));
});

it("shows the agency's logo to its clients", function () {
    $this->space->organization->update(['branding' => ['logo' => 'logos/northlight.png']]);

    $this->get($this->link->url())
        ->assertInertia(fn ($page) => $page->where('organization_logo', Branding::urlFor('logos/northlight.png')));
});

it('shows only what gets published, and never the comments of the team', function () {
    $review = waitingReview($this->account, $this->writer, [
        'content' => 'Fresh bread',
        'metadata' => ['post_type' => 'story', 'error' => 'internal detail'],
    ]);
    Media::factory()->create(['post_id' => $review->post_id]);
    $review->comments()->create(['user_id' => $this->owner->id, 'body' => 'This client is difficult']);

    $response = $this->get($this->link->url())
        ->assertDontSee('This client is difficult')
        ->assertDontSee('internal detail')
        ->assertDontSee($this->writer->email)
        ->assertInertia(fn ($page) => $page
            ->where('reviews.0.post.content', 'Fresh bread')
            ->where('reviews.0.post.type', 'image')
            ->where('reviews.0.post.metadata', ['post_type' => 'story'])
            ->where('reviews.0.post.account.handler', $this->account->handler)
            ->has('reviews.0.post.media', 1)
            ->where('reviews.0.feedback', []));

    expect($response->inertiaProps('reviews.0.post.account'))->not->toHaveKey('id');
});

it('schedules a post that a client approves, and records their name', function () {
    $at = now()->addDay()->startOfMinute();
    $review = waitingReview($this->account, $this->writer, [], $at);

    clientDecision($this->link, $review, 'approve');

    $review->refresh();
    expect($review->decision)->toBe(PostReview::DECISION_APPROVED)
        ->and($review->decided_by_user_id)->toBeNull()
        ->and($review->decided_by_name)->toBe('Clara')
        ->and($review->post->status)->toBe(PostStatus::Scheduled)
        ->and($review->post->scheduled_at->equalTo($at))->toBeTrue();

    Mail::assertQueued(PostApproved::class, fn ($mail) => $mail->hasTo($this->writer->email));

    // The page remembers the name, and has nothing left to approve.
    $this->get($this->link->url())->assertInertia(fn ($page) => $page
        ->where('client_name', 'Clara')
        ->has('reviews', 0));

    $this->actingAs($this->owner)->get("/approvals/{$review->id}")
        ->assertInertia(fn ($page) => $page->where('selected.decided_by', ['type' => 'client', 'name' => 'Clara']));
});

it('publishes at once when the writer asked for that', function () {
    $review = waitingReview($this->account, $this->writer);

    clientDecision($this->link, $review, 'approve');

    Queue::assertPushed(PublishPost::class, fn ($job) => $job->post->is($review->post));
});

it('sends a post back with what the client wrote, and shows it when the post returns', function () {
    $review = waitingReview($this->account, $this->writer);

    clientDecision($this->link, $review, 'request-changes', ['comment' => 'Use the new logo']);

    $review->refresh();
    expect($review->decision)->toBe(PostReview::DECISION_CHANGES_REQUESTED)
        ->and($review->post->status)->toBe(PostStatus::Draft)
        ->and($review->comments()->sole()->only('user_id', 'author_name', 'body'))
        ->toBe(['user_id' => null, 'author_name' => 'Clara', 'body' => 'Use the new logo']);

    Mail::assertQueued(ChangesRequested::class, fn ($mail) => $mail->hasTo($this->writer->email) && $mail->comment === 'Use the new logo');

    $this->actingAs($this->owner)->get("/approvals/{$review->id}")
        ->assertInertia(fn ($page) => $page->where('selected.comments.0.author', ['type' => 'client', 'name' => 'Clara']));

    app(PostReviewService::class)->submit($this->space, $review->post, $this->writer, true, null, false);

    expect($review->rounds()->sole()->decided_by_name)->toBe('Clara')
        ->and($review->refresh()->decided_by_name)->toBeNull();

    $this->get($this->link->url())->assertInertia(fn ($page) => $page
        ->where('reviews.0.feedback.0.body', 'Use the new logo'));
});

it('asks for a name, and for what should change', function () {
    $review = waitingReview($this->account, $this->writer);

    $this->post("/approve/{$this->link->token}/reviews/{$review->id}/approve", ['version' => ClientReviewResource::version($review)])
        ->assertSessionHasErrors('name');
    $this->post("/approve/{$this->link->token}/reviews/{$review->id}/request-changes", ['name' => 'Clara', 'version' => ClientReviewResource::version($review)])
        ->assertSessionHasErrors('comment');

    expect($review->refresh()->isPending())->toBeTrue();
});

it('refuses a decision about a version the client has not seen', function () {
    $review = waitingReview($this->account, $this->writer);
    $seen = ClientReviewResource::version($review);

    $this->travel(5)->minutes();
    app(PostReviewService::class)->withdraw($review);
    $review->post->update(['content' => 'Something else']);
    $again = app(PostReviewService::class)->submit($this->space, $review->post->fresh(), $this->writer, true, null, false);

    clientDecision($this->link, $again, 'approve', ['version' => $seen]);

    $this->assertTrue(session('errors')->has('decision'));
    expect($again->refresh()->isPending())->toBeTrue();
    Queue::assertNotPushed(PublishPost::class);
});

it('does not decide twice', function () {
    $review = waitingReview($this->account, $this->writer);

    clientDecision($this->link, $review, 'request-changes', ['comment' => 'No']);
    clientDecision($this->link, $review, 'approve');

    expect(session('errors')->has('decision'))->toBeTrue()
        ->and($review->refresh()->decision)->toBe(PostReview::DECISION_CHANGES_REQUESTED);
});

it('never reaches the posts of another space', function () {
    $elsewhere = Account::factory()->for(Space::factory()->for($this->owner))->create();
    $review = waitingReview($elsewhere, $this->owner);

    $this->post("/approve/{$this->link->token}/reviews/{$review->id}/approve", ['name' => 'Clara', 'version' => ClientReviewResource::version($review)])
        ->assertNotFound();

    expect($review->refresh()->isPending())->toBeTrue();
});

it('stops working', function (Closure $stop) {
    $review = waitingReview($this->account, $this->writer);
    $url = $this->link->url();

    $stop->call($this);

    $this->get($url)->assertOk()->assertInertia(fn ($page) => $page
        ->where('token', null)
        ->where('space_name', null)
        ->where('reviews', []));

    clientDecision($this->link, $review, 'approve');
    expect($review->refresh()->isPending())->toBeTrue();
})->with([
    'when it is turned off' => [function () {
        $this->actingAs($this->owner)->delete("/spaces/{$this->space->id}/approval-link")->assertRedirect();
    }],
    'when it is replaced' => [function () {
        $this->actingAs($this->owner)->post("/spaces/{$this->space->id}/approval-link")->assertRedirect();
        expect(ApprovalLink::activeFor($this->space)->url())->not->toBe($this->link->url());
    }],
    'when the paid plan ends' => [function () {
        $this->owner->forceFill(['is_gifted' => false])->save();
    }],
    'when its creator no longer manages the workspace' => [function () {
        $this->link->update(['created_by' => $this->writer->id]);
    }],
    'when its creator is limited to other workspaces' => [function () {
        $manager = approvalLinkMember($this->space, OrganizationRole::Manager);
        $this->link->update(['created_by' => $manager->id]);
        $other = Space::factory()->for($this->owner)->for($this->space->organization)->create();

        OrganizationMember::query()->whereBelongsTo($manager)->sole()->limitToSpaces([$other->id]);
    }],
    'when the workspace is deleted' => [function () {
        $this->space->delete();
    }],
]);

it('is managed by owners and managers only', function () {
    $manager = approvalLinkMember($this->space, OrganizationRole::Manager);
    $approver = approvalLinkMember($this->space, OrganizationRole::Approver);

    foreach ([$this->writer, $approver] as $member) {
        $this->actingAs($member)->post("/spaces/{$this->space->id}/approval-link")->assertForbidden();
        $this->actingAs($member)->delete("/spaces/{$this->space->id}/approval-link")->assertForbidden();
        $this->actingAs($member)->get('/approvals')
            ->assertDontSee($this->link->token)
            ->assertInertia(fn ($page) => $page->where('approval_link', null));
    }

    $this->actingAs($manager)->get('/approvals')->assertInertia(fn ($page) => $page
        ->where('approval_link', ['available' => true, 'can_upgrade' => false, 'url' => $this->link->url()]));
    $this->actingAs($manager)->post("/spaces/{$this->space->id}/approval-link")->assertRedirect();

    expect(ApprovalLink::activeFor($this->space)->created_by)->toBe($manager->id)
        ->and(ApprovalLink::query()->live()->count())->toBe(1);
});

it('needs a paid plan', function () {
    $owner = User::factory()->create();
    $space = Space::factory()->for($owner)->create();

    $this->actingAs($owner)->post("/spaces/{$space->id}/approval-link")->assertForbidden();

    expect(ApprovalLink::query()->where('space_id', $space->id)->exists())->toBeFalse();
});
