<?php

namespace App\Services\Messages;

use App\Contracts\MessageDriver;
use App\Services\Messages\Drivers\FacebookMessageDriver;
use App\Services\Messages\Drivers\InstagramMessageDriver;

class MessageManager
{
    /** @var array<string, class-string<MessageDriver>> */
    protected array $drivers = [
        'instagram' => InstagramMessageDriver::class,
        'facebook' => FacebookMessageDriver::class,
    ];

    public function driver(string $social): MessageDriver
    {
        if (! isset($this->drivers[$social])) {
            throw new \InvalidArgumentException("Unsupported message driver: {$social}");
        }

        return app($this->drivers[$social]);
    }

    /**
     * Whether direct messages reach the inbox for this platform right now.
     */
    public function supports(string $social): bool
    {
        return isset($this->drivers[$social]) && $this->driver($social)->enabled();
    }
}
