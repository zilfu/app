<?php

namespace App\Console\Commands;

use App\Models\Media;
use App\Services\Media\PublishMediaPreparer;
use Illuminate\Console\Command;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Support\Facades\Storage;
use League\Flysystem\StorageAttributes;
use League\Flysystem\UnableToListContents;
use Throwable;

/**
 * Deletes stored media that nothing points at anymore.
 *
 * Rows deleted by a cascade fire no events, uploads may never get a row, and
 * resized copies outlive the row they were made for.
 *
 * Only these folders are swept, because the bucket also holds files without a
 * media row, such as avatars and logos.
 */
class PruneOrphanedMediaObjectsCommand extends Command
{
    protected $signature = 'media:prune-objects {--dry-run : Report what would go without deleting anything}';

    protected $description = 'Delete media objects on the storage disk that no media row accounts for';

    /**
     * Long enough to never delete a copy that a running publish job still
     * needs.
     */
    private const DERIVATIVE_DAYS = 1;

    /**
     * Long enough for a composer that stays open with an unsaved upload.
     */
    private const UPLOAD_DAYS = 7;

    /**
     * These can't be made again, so they get the widest margin.
     */
    private const ORIGINAL_DAYS = 30;

    /**
     * Long enough for a row that is being moved from one post to another.
     */
    private const UNREACHABLE_DAYS = 1;

    private const PREFIXES = ['uploads', 'media', 'imports'];

    /**
     * The wait before each new attempt at a failed listing, in milliseconds.
     *
     * It covers a storage outage of a minute or two.
     */
    private const LIST_BACKOFF = [5_000, 30_000, 60_000];

    public function handle(): int
    {
        $disk = Storage::disk(config('filesystems.media'));
        $dryRun = (bool) $this->option('dry-run');

        $rows = $this->pruneUnreachableRows($dryRun);

        if ($rows > 0) {
            $this->line(sprintf('%s %d unreachable row(s)', $dryRun ? 'Would delete' : 'Deleted', $rows));
        }

        [$paths, $directories] = $this->keepSets();

        $deleted = 0;
        $bytes = 0;

        foreach (self::PREFIXES as $prefix) {
            [$orphans, $size] = $this->orphansUnder($disk, $prefix, $paths, $directories);
            $bytes += $size;

            if ($orphans === []) {
                continue;
            }

            $deleted += count($orphans);
            $this->line(sprintf('%s/: %d object(s)', $prefix, count($orphans)));

            if (! $dryRun) {
                $disk->delete($orphans);
            }
        }

        $this->info(sprintf(
            '%s %d orphaned object(s), %s.',
            $dryRun ? 'Would prune' : 'Pruned',
            $deleted,
            $this->megabytes($bytes),
        ));

        return self::SUCCESS;
    }

    /**
     * Get the unused files in one folder and their total size.
     *
     * A failed listing starts over, which is safe because nothing is deleted
     * until it is complete.
     *
     * @param  array<string, true>  $paths
     * @param  array<string, true>  $directories
     * @return array{0: list<string>, 1: int}
     */
    private function orphansUnder(FilesystemAdapter $disk, string $prefix, array $paths, array $directories): array
    {
        return retry(self::LIST_BACKOFF, function () use ($disk, $prefix, $paths, $directories): array {
            $orphans = [];
            $bytes = 0;

            /** @var StorageAttributes $item */
            foreach ($disk->listContents($prefix, true) as $item) {
                if (! $item->isFile() || ! $this->isOrphan($item, $paths, $directories)) {
                    continue;
                }

                $orphans[] = $item->path();
                $bytes += (int) $item->fileSize();
            }

            return [$orphans, $bytes];
        }, when: fn (Throwable $e): bool => $e instanceof UnableToListContents);
    }

    /**
     * Determine if a file is unused and old enough to delete. A file of unknown
     * age is kept.
     *
     * @param  array<string, true>  $paths
     * @param  array<string, true>  $directories
     */
    private function isOrphan(StorageAttributes $item, array $paths, array $directories): bool
    {
        $path = $item->path();

        $days = match (true) {
            /**
             * Saving an upload moves it to `media/`, so no row ever points
             * here.
             */
            str_starts_with($path, 'uploads/') => self::UPLOAD_DAYS,

            /**
             * Checked before `media/`, which contains it.
             */
            str_starts_with($path, 'media/derivatives/') => isset($directories[dirname($path)])
                ? null
                : self::DERIVATIVE_DAYS,

            str_starts_with($path, 'media/'), str_starts_with($path, 'imports/') => isset($paths[$path])
                ? null
                : self::ORIGINAL_DAYS,

            default => null,
        };

        if ($days === null) {
            return false;
        }

        $modified = $item->lastModified();

        return $modified !== null && $modified < now()->subDays($days)->getTimestamp();
    }

    /**
     * Delete the rows that nothing can reach, so this run can also delete their
     * files.
     *
     * Every reachable row has a post or a space.
     */
    private function pruneUnreachableRows(bool $dryRun): int
    {
        $unreachable = Media::query()
            ->whereNull('post_id')
            ->whereNull('space_id')
            ->where('updated_at', '<', now()->subDays(self::UNREACHABLE_DAYS));

        return $dryRun ? $unreachable->count() : $unreachable->delete();
    }

    /**
     * Get the files, and the folders of resized copies, that the remaining rows
     * still use.
     *
     * Folder names are hashes, so they are built by the class that writes them.
     *
     * @return array{0: array<string, true>, 1: array<string, true>}
     */
    private function keepSets(): array
    {
        $paths = [];
        $directories = [];

        Media::query()
            ->select(['id', 'path'])
            ->whereNotNull('path')
            ->chunkById(1000, function ($rows) use (&$paths, &$directories): void {
                foreach ($rows as $row) {
                    $paths[$row->path] = true;
                    $directories[PublishMediaPreparer::derivativeDirectory($row)] = true;
                }
            });

        return [$paths, $directories];
    }

    private function megabytes(int $bytes): string
    {
        return rtrim(rtrim(number_format($bytes / 1024 / 1024, 1), '0'), '.').'MB';
    }
}
