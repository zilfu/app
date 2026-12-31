<?php

use App\Enums\CsvImportRowStatus;
use App\Enums\OrganizationRole;
use App\Enums\Plan;
use App\Enums\PostCreatedWith;
use App\Enums\PostStatus;
use App\Jobs\ImportCsvRow;
use App\Jobs\PublishPost;
use App\Mail\Approvals\ApprovalRequested;
use App\Models\Account;
use App\Models\CsvImport;
use App\Models\CsvImportRow;
use App\Models\Media;
use App\Models\Post;
use App\Models\PostReview;
use App\Models\Space;
use App\Models\User;
use App\Services\LinkPreview\UrlGuard;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    config(['filesystems.media' => 'public']);
    Storage::fake('public', ['url' => 'http://localhost/storage']);
    $this->mock(UrlGuard::class)->shouldReceive('assertFetchable')->byDefault();
    Http::preventStrayRequests();

    $this->space = Space::factory()->create();
    $this->account = Account::factory()->threads()->for($this->space)->create();
    $this->at = now()->addDays(3)->startOfMinute();
});

/**
 * Build a row as the import page sends it.
 *
 * @param  array<string, mixed>  $row
 */
function csvRow(Account|array $accounts, string $content, array $row = [], array $media = [], array $metadata = []): array
{
    return [
        'line' => 2,
        'at' => test()->at->getTimestampMs(),
        'is_draft' => false,
        'items' => array_map(fn (Account $account): array => [
            'account_id' => $account->id,
            'social' => $account->social,
            'main' => ['content' => $content, 'media' => $media],
            ...($metadata === [] ? [] : ['metadata' => $metadata]),
        ], is_array($accounts) ? $accounts : [$accounts]),
        ...$row,
    ];
}

function importCsv(array $rows, ?User $user = null)
{
    $space = test()->space;

    return test()->actingAs($user ?? $space->user)
        ->post("/spaces/{$space->id}/csv-imports", ['file_name' => 'hootsuite.csv', 'rows' => $rows]);
}

it('schedules every row at its time, and shows the result', function () {
    $x = Account::factory()->x()->for($this->space)->create();

    importCsv([
        csvRow([$this->account, $x], 'For two accounts'),
        csvRow($this->account, 'Later', ['line' => 3, 'at' => $this->at->copy()->addDay()->getTimestampMs()]),
    ])->assertRedirect('/posts/import/'.CsvImport::sole()->id);

    $posts = Post::query()->orderBy('id')->get();

    expect($posts)->toHaveCount(3)
        ->and($posts->pluck('status')->unique()->all())->toBe([PostStatus::Scheduled])
        ->and($posts[0]->created_with)->toBe(PostCreatedWith::Csv)
        ->and($posts[0]->scheduled_at->equalTo($this->at))->toBeTrue()
        ->and($posts[0]->cluster_id)->toBe($posts[1]->cluster_id)
        ->and($posts[2]->cluster_id)->not->toBe($posts[0]->cluster_id);

    $this->get('/posts/import/'.CsvImport::sole()->id)->assertInertia(fn ($page) => $page
        ->component('posts/import-result')
        ->where('import.finished', true)
        ->where('import.imported', 2)
        ->where('import.failed', 0)
        ->has('notes', 0));

    $this->get('/posts/import')->assertInertia(fn ($page) => $page
        ->component('posts/import')
        ->has('accounts.data', 2)
        ->where('recent.0.file_name', 'hootsuite.csv'));
});

it('imports the posts that go out first before the others', function () {
    Queue::fake();

    importCsv([
        csvRow($this->account, 'No date', ['line' => 2, 'at' => null]),
        csvRow($this->account, 'Late', ['line' => 3, 'at' => $this->at->copy()->addDay()->getTimestampMs()]),
        csvRow($this->account, 'Early', ['line' => 4]),
    ]);

    Queue::assertPushedOn('sync', ImportCsvRow::class, fn (ImportCsvRow $job): bool => $job->row->line === 4);
    Queue::assertPushed(ImportCsvRow::class, 1);
});

it('keeps the planned time of a draft without ever publishing it', function () {
    importCsv([csvRow($this->account, 'Planned draft', ['is_draft' => true])]);

    $post = Post::sole();

    expect($post->status)->toBe(PostStatus::Draft)
        ->and($post->scheduled_at->equalTo($this->at))->toBeTrue();

    $this->travelTo($this->at->copy()->addHour());
    Queue::fake();
    $this->artisan('posts:schedule');

    Queue::assertNotPushed(PublishPost::class);
});

it('saves a post without a date, or with one that has passed, as a draft', function () {
    Queue::fake([PublishPost::class]);

    importCsv([
        csvRow($this->account, 'No date', ['at' => null]),
        csvRow($this->account, 'Too late', ['line' => 3, 'at' => now()->subMinute()->getTimestampMs()]),
    ]);

    expect(Post::query()->pluck('status')->all())->toBe([PostStatus::Draft, PostStatus::Draft])
        ->and(Post::query()->whereNotNull('scheduled_at')->exists())->toBeFalse()
        ->and(CsvImportRow::query()->where('line', 3)->sole()->message)->toContain('Saved as a draft');

    Queue::assertNotPushed(PublishPost::class);
});

it('copies the media into the library, once for every account', function () {
    Http::fake(['files.example.com/*' => Http::response(fakePng(800, 600))]);
    $instagram = Account::factory()->instagram()->for($this->space)->create();

    importCsv([csvRow([$this->account, $instagram], 'With a picture', media: [
        ['url' => 'https://files.example.com/a/beach.png?signature=1', 'type' => 'image'],
    ])]);

    Http::assertSentCount(1);

    $library = Media::query()->whereNull('post_id')->sole();
    Storage::disk('public')->assertExists($library->path);

    expect($library->space_id)->toBe($this->space->id)
        ->and($library->name)->toBe('beach.png')
        ->and($library->width)->toBe(800)
        ->and(Post::query()->withCount('media')->pluck('media_count')->all())->toBe([1, 1]);
});

it('uses the real type of a file when its link says something else', function () {
    Http::fake(['files.example.com/*' => Http::response(fakeMp4(1080, 1920))]);

    importCsv([csvRow($this->account, 'A video', media: [
        ['url' => 'https://files.example.com/download/123', 'type' => 'image'],
    ])]);

    expect(Post::sole()->media->sole()->type->value)->toBe('video');
});

it('reports a row whose media is gone, and imports the others', function (mixed $response, string $message) {
    Http::fake(['files.example.com/*' => $response]);

    importCsv([
        csvRow($this->account, 'Broken', media: [['url' => 'https://files.example.com/a.png', 'type' => 'image']]),
        csvRow($this->account, 'Fine', ['line' => 3]),
    ]);

    expect(Post::sole()->content)->toBe('Fine')
        ->and(Media::query()->exists())->toBeFalse();

    $this->get('/posts/import/'.CsvImport::sole()->id)->assertInertia(fn ($page) => $page
        ->where('import.failed', 1)
        ->where('import.finished', true)
        ->where('notes.0.line', 2)
        ->where('notes.0.content', 'Broken')
        ->where('notes.0.message', fn (string $text): bool => str_contains($text, $message)));
})->with([
    'an expired link' => [fn () => Http::response('Expired', 403), 'its link has stopped working (error 403)'],
    'a web page' => [fn () => Http::response('<!doctype html><html><body>Sign in</body></html>'), 'opens a web page'],
    'a format no network takes' => [fn () => Http::response("GIF89a\x01\x00\x01\x00\x00\x00\x00;"), 'image/gif'],
    'an empty file' => [fn () => Http::response(''), 'could not be downloaded completely'],
]);

it('never downloads from a private address', function () {
    $this->app->forgetInstance(UrlGuard::class);
    $this->app->bind(UrlGuard::class, fn () => new UrlGuard);
    Http::fake();

    importCsv([csvRow($this->account, 'Internal', media: [['url' => 'http://127.0.0.1/a.png', 'type' => 'image']])]);

    Http::assertNothingSent();
    expect(CsvImportRow::sole()->status)->toBe(CsvImportRowStatus::Failed);
});

it('refuses a file larger than any network takes', function () {
    config(['media.limits.video.max_bytes' => 10]);
    Http::fake(['files.example.com/*' => Http::response(fakePng(800, 600))]);

    importCsv([csvRow($this->account, 'Huge', media: [['url' => 'https://files.example.com/a.png', 'type' => 'image']])]);

    expect(CsvImportRow::sole()->message)->toContain('more than we accept');
});

it('checks the rows with the rules of the composer', function () {
    $instagram = Account::factory()->instagram()->for($this->space)->create();
    $other = Account::factory()->threads()->create();

    $response = $this->actingAs($this->space->user)->postJson("/spaces/{$this->space->id}/csv-imports/check", ['rows' => [
        csvRow($this->account, 'Fine'),
        csvRow($this->account, str_repeat('a', 501), ['line' => 3]),
        csvRow($instagram, 'No picture', ['line' => 4]),
        csvRow($other, 'Not mine', ['line' => 5]),
        csvRow($this->account, 'Odd link', ['line' => 6], media: [['url' => 'ftp://example.com/a.png', 'type' => 'image']]),
    ]])->assertOk();

    expect(collect($response->json('data'))->pluck('message', 'line')->all())->toBe([
        3 => 'Content for threads cannot exceed 500 characters.',
        4 => 'This Instagram post needs at least one image or video.',
        5 => 'Account not found.',
        6 => 'A media link must be a full URL, starting with https://.',
    ]);
});

it('does not import the same post twice', function () {
    $rows = [csvRow($this->account, 'Once'), csvRow($this->account, 'Undated', ['line' => 3, 'at' => null])];

    importCsv($rows);

    $this->postJson("/spaces/{$this->space->id}/csv-imports/check", ['rows' => $rows])
        ->assertJsonCount(2, 'data')
        ->assertJsonPath('data.0.message', 'This post is already in Zilfu.')
        ->assertJsonPath('data.0.duplicate', true);

    importCsv($rows);

    expect(Post::query()->count())->toBe(2);
});

it('drops metadata that only the server may write', function () {
    importCsv([csvRow($this->account, 'Sneaky', metadata: ['topic_tag' => 'Tech', 'imported_at' => '2026-01-01'])]);

    expect(Post::sole()->metadata)->toBe(['topic_tag' => 'Tech']);
});

it('refuses more posts than the plan has left', function () {
    config(['stripe.prices.pro' => 'price_pro_test']);
    Post::factory()->count(Plan::Free->monthlyPostLimit())->for($this->space->user)->for($this->account)->create();

    importCsv([csvRow($this->account, 'Too many')])->assertSessionHasErrors('rows');

    expect(CsvImport::query()->exists())->toBeFalse();
});

it('sends the posts of someone who cannot publish to approval, with one email', function () {
    Mail::fake();
    $writer = User::factory()->create();
    $this->space->members()->attach($writer->id, ['permissions' => OrganizationRole::Creator->permissionValues(), 'joined_at' => now()]);

    importCsv([
        csvRow($this->account, 'First'),
        csvRow($this->account, 'Second', ['line' => 3, 'at' => $this->at->copy()->addDay()->getTimestampMs()]),
    ], $writer);

    expect(Post::query()->pluck('status')->unique()->all())->toBe([PostStatus::PendingApproval])
        ->and(PostReview::query()->orderBy('id')->first()->scheduled_at->equalTo($this->at))->toBeTrue();

    Mail::assertQueued(ApprovalRequested::class, 1);
});

it('is only for people who can create posts', function () {
    $reader = User::factory()->create();
    $this->space->members()->attach($reader->id, ['permissions' => [], 'joined_at' => now()]);

    importCsv([csvRow($this->account, 'No')], $reader)->assertForbidden();
    $this->postJson("/spaces/{$this->space->id}/csv-imports/check", ['rows' => [csvRow($this->account, 'No')]])->assertForbidden();
    $this->withCookie('space_id', (string) $this->space->id)->get('/posts/import')->assertForbidden();
});

it('stops when the person loses access during the import', function () {
    $writer = User::factory()->create();
    $import = CsvImport::factory()->for($this->space)->for($writer)->create();
    $row = CsvImportRow::factory()->for($import)->create(['payload' => [...csvRow($this->account, 'Late'), 'comment' => null]]);

    ImportCsvRow::dispatchSync($row);

    expect(Post::query()->exists())->toBeFalse()
        ->and($row->fresh()->message)->toContain('no longer');
});

it('goes on after a row that crashes', function () {
    Queue::fake();
    $import = CsvImport::factory()->for($this->space)->for($this->space->user)->create();
    [$crashed, $next] = CsvImportRow::factory()->count(2)->for($import)->create();

    (new ImportCsvRow($crashed))->failed(new RuntimeException('Boom'));

    expect($crashed->fresh()->status)->toBe(CsvImportRowStatus::Failed);
    Queue::assertPushed(ImportCsvRow::class, fn (ImportCsvRow $job): bool => $job->row->is($next));
});

it('keeps a post as imported when the queue runs its job twice', function () {
    Queue::fake();
    importCsv([csvRow($this->account, 'Only once')]);
    // As two workers see it: both loaded the row before one of them finished.
    [$first, $second] = [CsvImportRow::sole(), CsvImportRow::sole()];

    foreach ([$first, $second] as $row) {
        app()->call([new ImportCsvRow($row), 'handle']);
    }

    expect(Post::query()->count())->toBe(1)
        ->and(CsvImportRow::sole()->status)->toBe(CsvImportRowStatus::Imported);
});

it('undoes an import, except for the posts that are live', function () {
    importCsv([
        csvRow($this->account, 'Live'),
        csvRow($this->account, 'Waiting', ['line' => 3]),
    ]);
    $own = Post::factory()->for($this->account)->for($this->space->user)->create();
    Post::query()->where('content', 'Live')->update(['status' => PostStatus::Published]);
    $import = CsvImport::sole();

    $this->delete("/spaces/{$this->space->id}/csv-imports/{$import->id}")
        ->assertRedirect('/posts/import')
        ->assertSessionHas('success', '1 post deleted.');

    expect(Post::query()->orderBy('id')->pluck('id')->all())->toBe([Post::query()->where('content', 'Live')->value('id'), $own->id])
        ->and(CsvImport::query()->exists())->toBeFalse();
});

it('cannot undo the import of another workspace', function () {
    $import = CsvImport::factory()->create();

    $this->actingAs($this->space->user)
        ->delete("/spaces/{$this->space->id}/csv-imports/{$import->id}")
        ->assertNotFound();
    $this->get("/posts/import/{$import->id}")->assertRedirect('/posts/import');

    expect($import->exists())->toBeTrue();
});

it('forgets old files but keeps their posts', function () {
    importCsv([csvRow($this->account, 'Kept')]);

    $this->travel(31)->days();
    $this->artisan('model:prune', ['--model' => [CsvImport::class]]);

    expect(CsvImport::query()->exists())->toBeFalse()
        ->and(CsvImportRow::query()->exists())->toBeFalse()
        ->and(Post::query()->count())->toBe(1);
});
