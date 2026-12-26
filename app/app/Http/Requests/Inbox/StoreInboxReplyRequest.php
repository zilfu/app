<?php

namespace App\Http\Requests\Inbox;

use App\Models\InboxComment;
use App\Rules\CommentContentLength;
use Closure;
use Illuminate\Foundation\Http\FormRequest;

class StoreInboxReplyRequest extends FormRequest
{
    /**
     * Direct message ceilings. Instagram counts UTF-8 bytes, not characters,
     * so an emoji-heavy reply can hit it well before 1000 characters.
     *
     * @var array<string, array{limit: int, unit: 'bytes'|'characters'}>
     */
    public const MESSAGE_LIMITS = [
        'instagram' => ['limit' => 1000, 'unit' => 'bytes'],
        'facebook' => ['limit' => 2000, 'unit' => 'characters'],
    ];

    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        $inboxComment = $this->route('inboxComment');
        $social = $inboxComment instanceof InboxComment ? $inboxComment->account?->social : null;

        if ($inboxComment instanceof InboxComment && $inboxComment->isMessage() && isset(self::MESSAGE_LIMITS[$social])) {
            return ['content' => ['required', 'string', $this->messageLength(self::MESSAGE_LIMITS[$social])]];
        }

        return [
            'content' => ['required', 'string', new CommentContentLength(CommentContentLength::for($social))],
        ];
    }

    /**
     * @param  array{limit: int, unit: 'bytes'|'characters'}  $ceiling
     */
    private function messageLength(array $ceiling): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail) use ($ceiling): void {
            $length = $ceiling['unit'] === 'bytes' ? strlen((string) $value) : mb_strlen((string) $value);

            if ($length > $ceiling['limit']) {
                $fail('This message is too long to send. Try making it shorter.');
            }
        };
    }
}
