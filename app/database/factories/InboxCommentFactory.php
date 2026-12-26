<?php

namespace Database\Factories;

use App\Enums\InboxCommentStatus;
use App\Models\Account;
use App\Models\InboxComment;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\InboxComment>
 */
class InboxCommentFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'status' => InboxCommentStatus::Open,
            'account_id' => Account::factory()->threads(),
            'post_id' => null,
            'remote_comment_id' => (string) fake()->unique()->numberBetween(1_000_000, 9_999_999_999),
            'remote_parent_id' => null,
            // Set in configure(), so they follow an overridden id.
            'thread_root_remote_id' => null,
            'remote_post_id' => (string) fake()->numberBetween(1_000_000, 9_999_999_999),
            'remote_author_id' => (string) fake()->numberBetween(1_000_000, 9_999_999_999),
            'author_username' => fake()->userName(),
            'author_name' => fake()->name(),
            'author_avatar' => fake()->imageUrl(100, 100),
            'content' => fake()->sentence(),
            'permalink' => fake()->url(),
            'is_owned_by_me' => false,
            'remote_created_at' => now(),
            'latest_activity_at' => null,
            'removed_at' => null,
            'metadata' => null,
        ];
    }

    /**
     * A comment on its own starts its conversation, unless a state says
     * otherwise.
     */
    public function configure(): static
    {
        return $this->afterMaking(function (InboxComment $comment) {
            if ($comment->thread_root_remote_id === null) {
                $comment->thread_root_remote_id = $comment->remote_comment_id;
            }

            if ($comment->latest_activity_at === null) {
                $comment->latest_activity_at = $comment->remote_created_at;
            }
        });
    }

    public function ownedByMe(): static
    {
        return $this->state(fn () => ['is_owned_by_me' => true]);
    }

    /**
     * Place the comment in an existing conversation, as a reply to its first
     * comment by default.
     */
    public function inThread(string $rootRemoteId, ?string $parentRemoteId = null): static
    {
        return $this->state(fn () => [
            'thread_root_remote_id' => $rootRemoteId,
            'remote_parent_id' => $parentRemoteId ?? $rootRemoteId,
        ]);
    }
}
