<?php

namespace App\Http\Controllers\Web;

use App\Enums\CsvImportRowStatus;
use App\Enums\PostStatus;
use App\Enums\SpacePermission;
use App\Http\Controllers\Controller;
use App\Http\Requests\CsvImports\CsvRowsRequest;
use App\Http\Resources\AccountResource;
use App\Models\CsvImport;
use App\Models\CsvImportRow;
use App\Models\Post;
use App\Models\Space;
use App\Services\CsvImport\CsvRowChecker;
use App\Services\PostQuota;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Response;

/**
 * Imports posts from a CSV file.
 *
 * The browser reads the file, so people can match its columns and accounts and
 * see the result before anything is sent.
 */
class CsvImportController extends Controller
{
    private const RECENT = 5;

    public function create(Request $request): Response
    {
        $space = $request->attributes->get('space');
        Gate::authorize('createPosts', $space);

        return inertia('posts/import', [
            'space' => $space->only('id', 'name', 'timezone'),
            'accounts' => AccountResource::collection($space->accounts),
            'max_rows' => CsvRowsRequest::MAX_ROWS,
            'recent' => CsvImport::query()
                ->where('space_id', $space->id)
                ->withCount($this->counts())
                ->latest('id')
                ->limit(self::RECENT)
                ->get()
                ->map($this->summary(...)),
        ]);
    }

    public function show(Request $request, CsvImport $csvImport): Response|RedirectResponse
    {
        $space = $request->attributes->get('space');
        Gate::authorize('createPosts', $space);

        // Reached by switching to another workspace on this page.
        if ($csvImport->space_id !== $space->id) {
            return redirect()->route('csv-imports.create');
        }

        $csvImport->loadCount($this->counts());

        return inertia('posts/import-result', [
            'space' => $space->only('id', 'name', 'timezone'),
            'import' => $this->summary($csvImport),
            'notes' => fn (): array => $csvImport->rows()
                ->whereNotNull('message')
                ->orderBy('line')
                ->get()
                ->map(fn (CsvImportRow $row): array => [
                    'id' => $row->id,
                    'line' => $row->line,
                    'failed' => $row->status === CsvImportRowStatus::Failed,
                    'content' => (string) ($row->payload['items'][0]['main']['content'] ?? ''),
                    'message' => $row->message,
                ])
                ->all(),
        ]);
    }

    /**
     * Get the rows that can't be imported, and why.
     */
    public function check(CsvRowsRequest $request, Space $space, CsvRowChecker $checker): JsonResponse
    {
        Gate::authorize('createPosts', $space);

        $problems = [];

        foreach ($request->rows() as $row) {
            $problem = $checker->problem($space, $row);

            if ($problem !== null) {
                $problems[] = [
                    'line' => $row['line'],
                    'message' => $problem,
                    // Nothing to fix, so the page only counts these.
                    'duplicate' => $problem === CsvRowChecker::ALREADY_IMPORTED,
                ];
            }
        }

        return response()->json(['data' => $problems]);
    }

    public function store(CsvRowsRequest $request, Space $space, PostQuota $quota): RedirectResponse
    {
        Gate::authorize('createPosts', $space);

        $rows = $request->rows();

        $needed = collect($rows)
            ->reject(fn (array $row): bool => $row['is_draft'] || $row['at'] === null)
            ->sum(fn (array $row): int => count($row['items']));

        if ($needed > 0 && ! $quota->canCreatePosts($space->user, $needed)) {
            throw ValidationException::withMessages(['rows' => $quota->limitMessage($space->user, $needed)]);
        }

        $import = DB::transaction(function () use ($request, $space, $rows): CsvImport {
            $import = CsvImport::create([
                'space_id' => $space->id,
                'user_id' => $request->user()->id,
                'file_name' => $request->validated('file_name'),
            ]);

            foreach (array_chunk($rows, 100) as $chunk) {
                CsvImportRow::insert(array_map(fn (array $row): array => [
                    'csv_import_id' => $import->id,
                    'line' => $row['line'],
                    'status' => CsvImportRowStatus::Pending->value,
                    'scheduled_at' => $row['at'] !== null ? Carbon::createFromTimestampMs($row['at']) : null,
                    'payload' => json_encode([
                        'at' => $row['at'],
                        'is_draft' => $row['is_draft'],
                        'items' => $row['items'],
                        'comment' => $row['comment'],
                    ], JSON_THROW_ON_ERROR),
                    'created_at' => now(),
                    'updated_at' => now(),
                ], $chunk));
            }

            return $import;
        });

        $import->importNext();

        return redirect()->route('csv-imports.show', $import);
    }

    /**
     * Undo an import: stop it, and delete its posts that aren't published.
     */
    public function destroy(Request $request, Space $space, CsvImport $csvImport): RedirectResponse
    {
        abort_unless($csvImport->space_id === $space->id, 404);
        abort_unless($space->hasPermission($request->user(), SpacePermission::DeletePosts), 403);

        $deleted = DB::transaction(function () use ($csvImport): int {
            // Wait for the row that is being imported, or its posts would stay.
            $csvImport->rows()->lockForUpdate()->get(['id']);

            $posts = Post::query()
                ->whereIn('id', $csvImport->postIds())
                ->whereNotIn('status', [PostStatus::Published, PostStatus::Processing])
                ->get();

            $posts->each->delete();
            $csvImport->delete();

            return $posts->count();
        });

        return redirect()->route('csv-imports.create')->with(
            'success',
            $deleted === 1 ? '1 post deleted.' : "{$deleted} posts deleted.",
        );
    }

    /**
     * @return array<int|string, mixed>
     */
    private function counts(): array
    {
        return [
            'rows',
            'rows as imported_count' => fn ($query) => $query->where('status', CsvImportRowStatus::Imported),
            'rows as failed_count' => fn ($query) => $query->where('status', CsvImportRowStatus::Failed),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function summary(CsvImport $import): array
    {
        return [
            'id' => $import->id,
            'file_name' => $import->file_name,
            'created_at' => $import->created_at->toIso8601String(),
            'finished' => $import->finished_at !== null,
            'total' => $import->rows_count,
            'imported' => $import->imported_count,
            'failed' => $import->failed_count,
        ];
    }
}
