<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Str;
use Resend\Exceptions\ErrorException;
use Resend\Laravel\Facades\Resend;

/**
 * Manages the users on the Resend mailing list.
 *
 * Does nothing without a configured segment.
 */
class ResendSegment
{
    public function subscribe(User $user): void
    {
        $segmentId = config('services.resend.segment_id');

        if (empty($segmentId)) {
            return;
        }

        Resend::contacts()->create([
            'email' => $user->email,
            'first_name' => $this->firstName($user),
            'last_name' => $this->lastName($user),
            'unsubscribed' => false,
            'segments' => [
                ['id' => $segmentId],
            ],
        ]);
    }

    /**
     * Delete the contact, so a deleted user gets no more emails. One that is
     * already gone counts as done.
     */
    public function remove(string $email): void
    {
        if (empty(config('services.resend.segment_id'))) {
            return;
        }

        try {
            Resend::contacts()->remove($email);
        } catch (ErrorException $e) {
            if ($e->getErrorCode() !== 404) {
                throw $e;
            }
        }
    }

    /**
     * Get every contact in the segment.
     *
     * Stops at a page that isn't full. The list must be complete, because
     * callers use it to decide what to delete.
     *
     * @return array<int, array{id: string, email: string}>
     */
    public function contacts(): array
    {
        $segmentId = config('services.resend.segment_id');

        if (empty($segmentId)) {
            return [];
        }

        $contacts = [];
        $after = null;
        $limit = 100;

        do {
            $page = Resend::contacts()->list(array_filter([
                'segment_id' => $segmentId,
                'limit' => $limit,
                'after' => $after,
            ]));

            $rows = $page->data ?? [];

            foreach ($rows as $row) {
                $contacts[] = ['id' => $row->id, 'email' => $row->email];
            }

            $after = $rows === [] ? null : end($rows)->id;
        } while (count($rows) === $limit);

        return $contacts;
    }

    protected function firstName(User $user): ?string
    {
        return Str::of($user->name)->trim()->before(' ')->value() ?: null;
    }

    protected function lastName(User $user): ?string
    {
        $name = Str::of($user->name)->trim();

        if (! $name->contains(' ')) {
            return null;
        }

        return $name->after(' ')->trim()->value() ?: null;
    }
}
