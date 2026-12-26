<?php

namespace App\Mcp\Tools\Concerns;

use App\Models\Post;
use App\Models\Space;
use Illuminate\Validation\Rule;
use Laravel\Mcp\Request;

trait FindsPostInSpace
{
    /**
     * Load the space and post named in the call. The tool still checks what the
     * person may do.
     *
     * @return array{0: Space, 1: Post}
     *
     * @throws \Illuminate\Validation\ValidationException
     */
    private function findPostInSpace(Request $request): array
    {
        $ids = [
            'space_id' => $request->get('space_id'),
            'post_id' => $request->get('post_id'),
        ];

        validator(
            $ids,
            [
                'space_id' => ['required', 'integer', Rule::exists('spaces', 'id')->whereNull('deleted_at')],
                'post_id' => ['required', 'integer', Rule::exists('posts', 'id')],
            ],
            [
                'space_id.exists' => 'Space not found.',
                'post_id.exists' => 'Post not found.',
            ],
        )->validate();

        return [Space::find($ids['space_id']), Post::find($ids['post_id'])];
    }
}
