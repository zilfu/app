<?php

namespace App\Services\CsvImport;

use App\Enums\PostStatus;
use App\Http\Requests\Posts\CreatePostsRules;
use App\Models\Post;
use App\Models\Space;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

/**
 * Decides if a row of a CSV file can become a post, with the same rules as the
 * composer.
 */
class CsvRowChecker
{
    public const ALREADY_IMPORTED = 'This post is already in Zilfu.';

    /**
     * Get why the row can't be imported, if it can't.
     *
     * @param  array{at: int|null, is_draft: bool, items: array<int, array<string, mixed>>, comment: array<string, mixed>|null}  $row
     */
    public function problem(Space $space, array $row): ?string
    {
        try {
            $this->validate($space, $row);
        } catch (ValidationException $e) {
            return self::message($e);
        }

        return null;
    }

    /**
     * Get the parts of a row that PostCreator takes.
     *
     * Anything else is dropped, because a post's metadata also holds what only
     * the server may write.
     *
     * @param  array{at: int|null, is_draft: bool, items: array<int, array<string, mixed>>, comment: array<string, mixed>|null}  $row
     * @return array{space_id: int, at?: int|null, items: array<int, array<string, mixed>>, comment?: array<string, mixed>|null}
     *
     * @throws ValidationException
     */
    public function validate(Space $space, array $row): array
    {
        $validated = Validator::make(
            [
                'space_id' => $space->id,
                'at' => $row['at'],
                'items' => $row['items'],
                'comment' => $row['comment'],
            ],
            [
                ...CreatePostsRules::rules(),
                'items.*.main.media.*.url' => ['required', 'string', 'url:http,https', 'max:4096'],
            ],
            [
                ...CreatePostsRules::messages(),
                'items.*.main.media.*.url' => 'A media link must be a full URL, starting with https://.',
            ],
        )->validate();

        if ($this->alreadyImported($validated)) {
            throw ValidationException::withMessages(['items' => self::ALREADY_IMPORTED]);
        }

        return $validated;
    }

    /**
     * Get the errors as one text. Several accounts often have the same problem.
     */
    public static function message(ValidationException $e): string
    {
        return implode(' ', array_unique($e->validator->errors()->all()));
    }

    /**
     * Uploading a file twice, or the rest of a long one, must not publish
     * anything twice.
     *
     * @param  array{at?: int|null, items: array<int, array<string, mixed>>}  $row
     */
    private function alreadyImported(array $row): bool
    {
        $at = isset($row['at']) ? Carbon::createFromTimestampMs($row['at']) : null;

        foreach ($row['items'] as $item) {
            $exists = Post::query()
                ->where('account_id', $item['account_id'])
                ->whereNull('parent_id')
                ->when(
                    $at !== null,
                    fn ($query) => $query->where('scheduled_at', $at),
                    fn ($query) => $query->whereNull('scheduled_at')->where('status', PostStatus::Draft),
                )
                ->where('content', $item['main']['content'] ?? '')
                ->exists();

            if ($exists) {
                return true;
            }
        }

        return false;
    }
}
