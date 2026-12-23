<?php

use App\Jobs\SendWeeklyDigest;
use App\Mail\Workspace\WeeklyDigestMail;
use App\Models\Account;
use App\Models\MetricSnapshot;
use App\Models\Organization;
use App\Models\Post;
use App\Models\Space;
use App\Services\WeeklyDigestBuilder;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;

beforeEach(function () {
    // Saturday 12 December 2026, 10:00 in Rome: the digest covers 5 to 11 December.
    $this->travelTo(Carbon\Carbon::parse('2026-12-12 09:00:00', 'UTC'));
    $this->organization = Organization::factory()->create(['name' => 'Studio North', 'timezone' => 'Europe/Rome']);
    $this->space = Space::factory()->for($this->organization)->for($this->organization->user)->create(['name' => 'Main']);
});

function digestAccount(Space $space, string $platform = 'pinterest', string $name = 'Studio North'): Account
{
    return Account::factory()->{$platform}()->for($space)->create([
        'display_name' => $name,
        'analytics_fetched_at' => now(),
    ]);
}

function publishedDigestPost(Account $account, string $at, array $analytics = []): Post
{
    return Post::factory()->published()->for($account)->create([
        'user_id' => $account->space->user_id,
        'published_at' => $at,
        'analytics' => $analytics === [] ? null : $analytics,
    ]);
}

it('summarises the week per account against the week before', function () {
    $pinterest = digestAccount($this->space);
    $instagram = digestAccount($this->space, 'instagram', '@studionorth');

    publishedDigestPost($pinterest, '2026-12-07 10:00:00', ['saves' => 30, 'impressions' => 900]);
    publishedDigestPost($pinterest, '2026-12-10 10:00:00', ['saves' => 10, 'impressions' => 300]);
    publishedDigestPost($pinterest, '2026-11-30 10:00:00', ['saves' => 20, 'impressions' => 500]);
    publishedDigestPost($instagram, '2026-12-08 10:00:00', ['total_interactions' => 90]);
    publishedDigestPost($instagram, '2026-12-01 10:00:00', ['total_interactions' => 60]);
    // Outside the week on both sides, and an import, which the organization did not publish here.
    publishedDigestPost($pinterest, '2026-12-12 08:00:00');
    Post::factory()->published()->for($pinterest)->create([
        'published_at' => '2026-12-09 10:00:00',
        'metadata' => ['imported_at' => now()->toIso8601String()],
    ]);

    MetricSnapshot::factory()->create(['subject_type' => (new Account)->getMorphClass(), 'subject_id' => $pinterest->id, 'date' => '2026-12-04', 'metrics' => ['followers' => 2444]]);
    MetricSnapshot::factory()->create(['subject_type' => (new Account)->getMorphClass(), 'subject_id' => $pinterest->id, 'date' => '2026-12-11', 'metrics' => ['followers' => 2481]]);

    $digest = app(WeeklyDigestBuilder::class)->for($this->organization, '2026-12-12');

    expect($digest['organization'])->toBe('Studio North')
        ->and($digest['published'])->toBe(3)
        ->and($digest['published_change_pct'])->toBe(50.0)
        ->and($digest['failed'])->toBe(0)
        ->and($digest['spaces'])->toHaveCount(1)
        ->and($digest['spaces'][0]['accounts'][0])->toMatchArray([
            'platform' => 'Pinterest',
            'name' => 'Studio North',
            'published' => 2,
            'interactions' => 40,
            // Pinterest reports saves over a rolling window, so there is no fair earlier week.
            'interactions_change_pct' => null,
            'followers' => 2481,
            'followers_change' => 37,
        ])
        ->and($digest['spaces'][0]['accounts'][1])->toMatchArray([
            'platform' => 'Instagram',
            'published' => 1,
            'interactions' => 90,
            'interactions_change_pct' => 50.0,
            'followers' => null,
        ]);
});

it('reminds the owner to schedule posts after a quiet week', function () {
    Mail::fake();
    publishedDigestPost(digestAccount($this->space), '2026-12-04 10:00:00');

    (new SendWeeklyDigest($this->organization->id, '2026-12-12'))->handle(app(WeeklyDigestBuilder::class));

    Mail::assertSent(WeeklyDigestMail::class, function (WeeklyDigestMail $mail) {
        $mail->assertHasSubject('Weekly digest for Studio North')
            ->assertSeeInHtml('No posts went out this week.')
            ->assertSeeInHtml('Schedule your posts')
            ->assertDontSeeInHtml('0 posts')
            ->assertSeeInHtml('Turn off the weekly digest');

        return $mail->hasTo($this->organization->user->email);
    });
});

it('stops the reminders after three quiet weeks in a row', function (string $lastPost, bool $reminds) {
    $this->organization->forceFill(['created_at' => '2026-01-01'])->save();
    publishedDigestPost(digestAccount($this->space), $lastPost);

    expect(app(WeeklyDigestBuilder::class)->for($this->organization, '2026-12-12') !== null)->toBe($reminds);
})->with([
    'first quiet week' => ['2026-12-04 10:00:00', true],
    'third quiet week' => ['2026-11-14 10:00:00', true],
    'fourth quiet week' => ['2026-11-13 10:00:00', false],
]);

it('counts the quiet weeks of an organization that never posted from its creation', function (string $createdAt, bool $reminds) {
    $this->organization->forceFill(['created_at' => $createdAt])->save();
    digestAccount($this->space);

    expect(app(WeeklyDigestBuilder::class)->for($this->organization, '2026-12-12') !== null)->toBe($reminds);
})->with([
    'created this week' => ['2026-12-09 10:00:00', false],
    'created last week' => ['2026-12-02 10:00:00', true],
    'created long ago' => ['2026-11-13 10:00:00', false],
]);

it('sends no reminder that would not help', function (Closure $arrange) {
    $account = digestAccount($this->space);
    publishedDigestPost($account, '2026-12-04 10:00:00');
    $arrange($this->organization, $account);

    expect(app(WeeklyDigestBuilder::class)->for($this->organization->fresh(), '2026-12-12'))->toBeNull();
})->with([
    'posts already scheduled' => [fn (Organization $organization, Account $account) => Post::factory()->for($account)->create(['user_id' => $organization->user_id])],
    'an owner without a plan' => [fn (Organization $organization) => $organization->user->forceFill(['legacy_free_plan_at' => null])->save()],
    'no connected account' => [fn (Organization $organization, Account $account) => $account->delete()],
]);

it('reports a week with only failures', function () {
    $account = digestAccount($this->space);
    Post::factory()->error()->for($account)->create(['user_id' => $account->space->user_id, 'updated_at' => '2026-12-09 10:00:00']);

    $digest = app(WeeklyDigestBuilder::class)->for($this->organization, '2026-12-12');

    expect($digest['published'])->toBe(0)->and($digest['failed'])->toBe(1)->and($digest['spaces'])->toBe([]);
});

it('mails the owner once per week with a subject naming the organization', function () {
    Mail::fake();
    $account = digestAccount($this->space, name: 'Shelves [click](https://evil.test)');
    publishedDigestPost($account, '2026-12-09 10:00:00', ['saves' => 12]);

    (new SendWeeklyDigest($this->organization->id, '2026-12-12'))->handle(app(WeeklyDigestBuilder::class));
    (new SendWeeklyDigest($this->organization->id, '2026-12-12'))->handle(app(WeeklyDigestBuilder::class));

    Mail::assertSentCount(1);
    Mail::assertSent(WeeklyDigestMail::class, function (WeeklyDigestMail $mail) {
        $mail->assertHasSubject('Weekly digest for Studio North')
            ->assertSeeInHtml('Pinterest · Shelves')
            ->assertSeeInHtml('1 post published')
            ->assertSeeInHtml('12 interactions')
            ->assertDontSeeInHtml('href="https://evil.test"')
            ->assertSeeInHtml('Turn off the weekly digest');

        return $mail->hasTo($this->organization->user->email)
            && str_contains($mail->headers()->text['List-Unsubscribe'], '/digest/unsubscribe/');
    });
    expect($this->organization->fresh()->weekly_digest_sent_for->toDateString())->toBe('2026-12-12');
});

it('sends nothing to an organization that turned the digest off or an unverified owner', function () {
    Mail::fake();
    $account = digestAccount($this->space);
    publishedDigestPost($account, '2026-12-09 10:00:00');

    $this->organization->forceFill(['weekly_digest_enabled' => false])->save();
    (new SendWeeklyDigest($this->organization->id, '2026-12-12'))->handle(app(WeeklyDigestBuilder::class));

    $this->organization->forceFill(['weekly_digest_enabled' => true])->save();
    $this->organization->user->forceFill(['email_verified_at' => null])->save();
    (new SendWeeklyDigest($this->organization->id, '2026-12-12'))->handle(app(WeeklyDigestBuilder::class));

    Mail::assertNothingSent();
});

it('queues only the organizations where Saturday morning has arrived', function () {
    Queue::fake();
    $tokyo = Organization::factory()->create(['timezone' => 'Asia/Tokyo']);
    $honolulu = Organization::factory()->create(['timezone' => 'Pacific/Honolulu']);
    $off = Organization::factory()->create(['timezone' => 'Europe/Rome', 'weekly_digest_enabled' => false]);
    $done = Organization::factory()->create(['timezone' => 'Europe/Rome']);
    $done->forceFill(['weekly_digest_sent_for' => '2026-12-12'])->save();

    $this->artisan('organizations:send-weekly-digests')->assertSuccessful();

    // 10:00 in Rome and 18:00 in Tokyo are Saturday mornings or later; Honolulu is still on Friday.
    Queue::assertPushed(SendWeeklyDigest::class, 2);
    Queue::assertPushed(SendWeeklyDigest::class, fn ($job) => $job->organizationId === $this->organization->id && $job->day === '2026-12-12');
    Queue::assertPushed(SendWeeklyDigest::class, fn ($job) => $job->organizationId === $tokyo->id);
    Queue::assertNotPushed(SendWeeklyDigest::class, fn ($job) => in_array($job->organizationId, [$honolulu->id, $off->id, $done->id], true));
});

it('turns the digest off from the signed link only after a confirming post', function () {
    $url = $this->organization->weeklyDigestUnsubscribeUrl();

    $this->get($url)->assertOk()->assertSee('Turn off the weekly digest?');
    expect($this->organization->fresh()->weekly_digest_enabled)->toBeTrue();

    $this->post($url)->assertOk()->assertSee('The weekly digest is off');
    expect($this->organization->fresh()->weekly_digest_enabled)->toBeFalse();
});

it('refuses an unsigned or tampered unsubscribe link', function () {
    $other = Organization::factory()->create();
    $url = $this->organization->weeklyDigestUnsubscribeUrl();

    $this->post(route('digest.unsubscribe.store', ['organization' => $this->organization->id]))->assertForbidden();
    $this->post(str_replace('/'.$this->organization->id.'?', '/'.$other->id.'?', $url))->assertForbidden();
    expect($other->fresh()->weekly_digest_enabled)->toBeTrue();
});

it('lets the owner switch the digest from organization settings', function () {
    $this->actingAs($this->organization->user)
        ->withUnencryptedCookie('space_id', (string) $this->space->id)
        ->put('/settings/organization', ['name' => 'Studio North', 'weekly_digest_enabled' => false])
        ->assertSessionHasNoErrors()->assertRedirect();

    expect($this->organization->fresh()->weekly_digest_enabled)->toBeFalse();
});
