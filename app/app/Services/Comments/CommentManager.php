<?php

namespace App\Services\Comments;

use App\Contracts\CommentDriver;
use App\Services\Comments\Drivers\FacebookCommentDriver;
use App\Services\Comments\Drivers\InstagramCommentDriver;
use App\Services\Comments\Drivers\ThreadsCommentDriver;

class CommentManager
{
    /** @var array<string, class-string<CommentDriver>> */
    protected array $drivers = [
        'threads' => ThreadsCommentDriver::class,
        'instagram' => InstagramCommentDriver::class,
        'facebook' => FacebookCommentDriver::class,
    ];

    public function driver(string $social): CommentDriver
    {
        if (! isset($this->drivers[$social])) {
            throw new \InvalidArgumentException("Unsupported comment driver: {$social}");
        }

        return app($this->drivers[$social]);
    }

    /**
     * Determine if the platform's comments can appear in the inbox.
     */
    public function supportsComments(string $social): bool
    {
        return isset($this->drivers[$social]) && $this->driver($social)->commentIngestion() !== null;
    }

    /**
     * Get the socials whose comments can appear in the inbox.
     *
     * @return list<string>
     */
    public function supported(): array
    {
        return array_values(array_filter(
            array_keys($this->drivers),
            fn (string $social) => $this->supportsComments($social),
        ));
    }
}
