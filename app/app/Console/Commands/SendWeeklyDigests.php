<?php

namespace App\Console\Commands;

use App\Jobs\SendWeeklyDigest;
use App\Models\Organization;
use Illuminate\Console\Command;

class SendWeeklyDigests extends Command
{
    /**
     * The local hour on Saturday from which a digest is sent.
     */
    public const SEND_HOUR = 9;

    /**
     * @var string
     */
    protected $signature = 'organizations:send-weekly-digests';

    /**
     * @var string
     */
    protected $description = 'Queue the weekly digest for each organization where it is Saturday morning';

    /**
     * Runs every hour and sends the digests of the timezones where it is
     * Saturday morning.
     *
     * A missed hour is caught up by the next one, and a digest is never sent
     * twice.
     */
    public function handle(): int
    {
        $due = Organization::query()->where('weekly_digest_enabled', true);

        foreach ((clone $due)->distinct()->pluck('timezone') as $timezone) {
            $local = now()->setTimezone($timezone ?: 'UTC');

            if (! $local->isSaturday() || $local->hour < self::SEND_HOUR) {
                continue;
            }

            $day = $local->toDateString();

            (clone $due)
                ->where('timezone', $timezone)
                ->where(fn ($sent) => $sent
                    ->whereNull('weekly_digest_sent_for')
                    ->orWhereDate('weekly_digest_sent_for', '<', $day))
                ->select('id')
                ->chunkById(100, function ($organizations) use ($day) {
                    foreach ($organizations as $organization) {
                        SendWeeklyDigest::dispatch($organization->id, $day);
                    }
                });
        }

        return self::SUCCESS;
    }
}
