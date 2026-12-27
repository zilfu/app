<?php

namespace App\Jobs;

use App\Enums\CsvImportRowStatus;
use App\Enums\PostCreatedWith;
use App\Enums\SpacePermission;
use App\Exceptions\MediaDownloadException;
use App\Jobs\Middleware\IdentifyUser;
use App\Models\CsvImport;
use App\Models\CsvImportRow;
use App\Services\CsvImport\CsvRowChecker;
use App\Services\Media\MediaDownloader;
use App\Services\Posts\PostCreator;
use App\Services\Posts\PostReviewService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Throwable;

/**
 * Copies the media of one CSV row and creates its posts, then queues the next
 * row.
 */
class ImportCsvRow implements ShouldQueue
{
    use Queueable;

    /**
     * The time for all downloads of a row. It leaves room for storing them
     * before the job's own timeout.
     */
    private const DOWNLOAD_SECONDS = 420;

    public int $tries = 3;

    public int $timeout = 600;

    /** @var int[] */
    public array $backoff = [30, 120];

    /** Undoing an import deletes its rows. */
    public bool $deleteWhenMissingModels = true;

    public function __construct(public CsvImportRow $row)
    {
        $this->onQueue('sync');
    }

    /** @return array<int, object> */
    public function middleware(): array
    {
        return [new IdentifyUser($this->row->csvImport?->user_id)];
    }

    public function handle(
        CsvRowChecker $checker,
        MediaDownloader $downloader,
        PostCreator $creator,
        PostReviewService $reviews,
    ): void {
        $import = $this->row->csvImport;

        if ($this->row->status === CsvImportRowStatus::Pending) {
            try {
                $this->import($import, $checker, $downloader, $creator, $reviews);
            } catch (MediaDownloadException $e) {
                $this->row->fail($e->getMessage());
            } catch (ValidationException $e) {
                $this->row->fail(CsvRowChecker::message($e));
            } catch (HttpException $e) {
                // The plan's post limit.
                if ($e->getStatusCode() !== 422) {
                    throw $e;
                }

                $this->row->fail($e->getMessage());
            }
        }

        $import->importNext();
    }

    /**
     * A row that keeps crashing must not stop the ones after it.
     */
    public function failed(?Throwable $exception): void
    {
        $row = $this->row->fresh();

        if ($row === null) {
            return;
        }

        if ($row->status === CsvImportRowStatus::Pending) {
            $row->fail('Something went wrong on our side. Import the file again to retry this post.');
        }

        $row->csvImport->importNext();
    }

    private function import(
        CsvImport $import,
        CsvRowChecker $checker,
        MediaDownloader $downloader,
        PostCreator $creator,
        PostReviewService $reviews,
    ): void {
        $space = $import->space;
        $user = $import->user;

        // Null when the workspace was deleted meanwhile.
        if ($space === null || ! $space->hasPermission($user, SpacePermission::CreatePosts)) {
            $this->row->fail('You can no longer create posts in this workspace.');

            return;
        }

        $payload = $this->row->payload;
        $payload['items'] = $this->withStoredMedia($checker->validate($space, $payload)['items'], $downloader);

        // Checked again, because the links don't always tell images and videos
        // apart.
        $validated = $checker->validate($space, $payload);

        DB::transaction(function () use ($space, $user, $payload, $validated, $creator, $reviews): void {
            $row = CsvImportRow::query()->whereKey($this->row->getKey())->lockForUpdate()->first();

            // Undone, or imported by an earlier attempt.
            if ($row?->status !== CsvImportRowStatus::Pending) {
                return;
            }

            $at = $payload['at'] !== null ? Carbon::createFromTimestampMs($payload['at']) : null;

            // Never publish a post late, or one without a date right away.
            $tooLate = ! $payload['is_draft'] && $at !== null && $at->isPast();
            $isDraft = $payload['is_draft'] || $at === null || $tooLate;
            $canPublish = $space->hasPermission($user, SpacePermission::PublishPosts);

            $posts = $creator->create([
                ...$validated,
                'is_draft' => $isDraft || ! $canPublish,
            ], $user, PostCreatedWith::Csv);

            foreach ($posts as $post) {
                if (! $isDraft && ! $canPublish) {
                    $reviews->submit($space, $post, $user, false, $at, notifyApprovers: false);
                } elseif ($isDraft && ! $tooLate) {
                    // The planned time, which the calendar shows and the
                    // composer starts from. Drafts are never published by it.
                    $post->update(['scheduled_at' => $at]);
                }
            }

            $row->update([
                'status' => CsvImportRowStatus::Imported,
                'post_ids' => array_column($posts, 'id'),
                'message' => $tooLate
                    ? 'Saved as a draft, because its time passed before it was imported.'
                    : null,
            ]);
        });
    }

    /**
     * Copy every file once, even when several accounts share it.
     *
     * @param  array<int, array<string, mixed>>  $items
     * @return array<int, array<string, mixed>>
     */
    private function withStoredMedia(array $items, MediaDownloader $downloader): array
    {
        $deadline = now()->addSeconds(self::DOWNLOAD_SECONDS);
        $stored = [];

        foreach ($items as $index => $item) {
            foreach ($item['main']['media'] ?? [] as $position => $media) {
                $url = $media['url'];
                $stored[$url] ??= $downloader->download($url, $this->row->csvImport->user, $deadline);
                $items[$index]['main']['media'][$position] = $stored[$url];
            }
        }

        return $items;
    }
}
