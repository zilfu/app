<?php

use App\Models\Media;
use App\Services\Media\PublishMediaPreparer;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Sleep;
use League\Flysystem\UnableToListContents;

beforeEach(function () {
    Storage::fake('s3');
});

/**
 * Write a file that looks the given number of days old.
 */
function aged(string $path, int $days): string
{
    Storage::disk('s3')->put($path, 'x');
    touch(Storage::disk('s3')->path($path), now()->subDays($days)->getTimestamp());

    return $path;
}

function storedRow(string $path): Media
{
    return Media::factory()->create(['path' => $path, 'disk' => 's3']);
}

/**
 * Make a row look old enough to be swept.
 *
 * Saving the model would reset its `updated_at`.
 */
function settled(Media $media): Media
{
    Media::query()->whereKey($media->id)->update(['updated_at' => now()->subWeek()]);

    return $media;
}

it('deletes an original no row points at, and keeps the ones that are pointed at', function () {
    $kept = storedRow('media/kept.jpg')->path;
    aged($kept, 90);
    $orphan = aged('media/orphan.jpg', 90);

    $this->artisan('media:prune-objects')->assertSuccessful();

    Storage::disk('s3')->assertExists($kept);
    Storage::disk('s3')->assertMissing($orphan);
});

it('deletes the copies made from an object nothing points at any more', function () {
    $live = storedRow('media/live.jpg');
    $keptCopy = aged(PublishMediaPreparer::derivativeDirectory($live).'/abc1234567.jpg', 30);

    $gone = new Media(['path' => 'media/deleted.jpg']);
    $orphanedCopy = aged(PublishMediaPreparer::derivativeDirectory($gone).'/abc1234567.jpg', 30);

    $this->artisan('media:prune-objects')->assertSuccessful();

    Storage::disk('s3')->assertExists($keptCopy);
    Storage::disk('s3')->assertMissing($orphanedCopy);
});

it('leaves a copy young enough to belong to a publish in flight', function () {
    $gone = new Media(['path' => 'media/deleted.jpg']);
    $fresh = aged(PublishMediaPreparer::derivativeDirectory($gone).'/abc1234567.jpg', 0);

    $this->artisan('media:prune-objects')->assertSuccessful();

    Storage::disk('s3')->assertExists($fresh);
});

it('deletes a stale upload and leaves a recent one for the draft that may still save it', function () {
    $stale = aged('uploads/1/stale.jpg', 30);
    $recent = aged('uploads/1/recent.jpg', 2);

    $this->artisan('media:prune-objects')->assertSuccessful();

    Storage::disk('s3')->assertMissing($stale);
    Storage::disk('s3')->assertExists($recent);
});

it('sweeps imported objects on the same terms as uploaded ones', function () {
    $kept = storedRow('imports/kept.jpg')->path;
    aged($kept, 90);
    $orphan = aged('imports/orphan.jpg', 90);

    $this->artisan('media:prune-objects')->assertSuccessful();

    Storage::disk('s3')->assertExists($kept);
    Storage::disk('s3')->assertMissing($orphan);
});

it('leaves an unreferenced original alone until it is a month old', function () {
    $recent = aged('media/recent.jpg', 10);

    $this->artisan('media:prune-objects')->assertSuccessful();

    Storage::disk('s3')->assertExists($recent);
});

it('does not touch the prefixes other models own', function () {
    $others = [
        aged('avatars/'.fake()->uuid().'.jpg', 400),
        aged('bio-blocks/1/'.fake()->uuid().'.jpg', 400),
        aged('logos/'.fake()->uuid().'.png', 400),
        aged('images/'.fake()->uuid().'.jpg', 400),
    ];

    $this->artisan('media:prune-objects')->assertSuccessful();

    foreach ($others as $path) {
        Storage::disk('s3')->assertExists($path);
    }
});

it('deletes nothing on a dry run, and says what it would have taken', function () {
    $orphan = aged('media/orphan.jpg', 90);

    $this->artisan('media:prune-objects', ['--dry-run' => true])
        ->expectsOutputToContain('Would prune 1 orphaned object(s)')
        ->assertSuccessful();

    Storage::disk('s3')->assertExists($orphan);
});

it('deletes an unreachable row and collects what it was holding', function () {
    $path = aged('media/stranded.jpg', 90);
    $stranded = settled(storedRow($path));
    $copy = aged(PublishMediaPreparer::derivativeDirectory($stranded).'/abc1234567.jpg', 30);

    $this->artisan('media:prune-objects')->assertSuccessful();

    expect(Media::find($stranded->id))->toBeNull();
    Storage::disk('s3')->assertMissing($path);
    Storage::disk('s3')->assertMissing($copy);
});

it('leaves a row that has only just come loose', function () {
    $path = aged('media/in-flight.jpg', 90);
    $row = storedRow($path);

    $this->artisan('media:prune-objects')->assertSuccessful();

    expect(Media::find($row->id))->not->toBeNull();
    Storage::disk('s3')->assertExists($path);
});

it('leaves a library row alone however old it is', function () {
    $space = App\Models\Space::factory()->create();
    $library = settled(Media::factory()->create([
        'path' => aged('media/library.jpg', 90),
        'space_id' => $space->id,
    ]));

    $this->artisan('media:prune-objects')->assertSuccessful();

    expect(Media::find($library->id))->not->toBeNull();
    Storage::disk('s3')->assertExists($library->path);
});

/**
 * Make the bucket unreachable for the given number of listings.
 */
function unreachableFor(int $failures): void
{
    $disk = Storage::disk('s3');

    $flaky = Mockery::mock($disk)->makePartial();
    $flaky->shouldReceive('listContents')->andReturnUsing(
        function (string $location, bool $deep = false) use ($disk, &$failures) {
            if ($failures-- > 0) {
                throw UnableToListContents::atLocation($location, $deep, new RuntimeException('cURL error 7'));
            }

            return $disk->listContents($location, $deep);
        },
    );

    Storage::set('s3', $flaky);
}

it('tries a listing again when the bucket cannot be reached for a moment', function () {
    Sleep::fake();
    $orphan = aged('uploads/abandoned.jpg', 30);
    unreachableFor(2);

    $this->artisan('media:prune-objects')->assertSuccessful();

    Storage::disk('s3')->assertMissing($orphan);
    Sleep::assertSleptTimes(2);
});

it('fails when the bucket stays out of reach', function () {
    Sleep::fake();
    $orphan = aged('uploads/abandoned.jpg', 30);
    unreachableFor(PHP_INT_MAX);

    expect(fn () => $this->artisan('media:prune-objects')->run())->toThrow(UnableToListContents::class);

    Storage::disk('s3')->assertExists($orphan);
    Sleep::assertSleptTimes(3);
});
