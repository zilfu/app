<?php

namespace App\Console\Commands;

use App\Jobs\SendWeeklyDigest;
use App\Models\Organization;
use Illuminate\Console\Command;

class SendWeeklyDigests extends Command
{
    /** The local hour on Saturday from which an organization's digest goes out. */
    public const SEND_HOUR = 9;

    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'organizations:send-weekly-digests';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Queue the weekly digest for each organization where it is Saturday morning';

    /**
     * Runs every hour and picks the timezones where Saturday morning has
     * arrived. "From 9:00" rather than "at 9:00", so an hour the scheduler
     * missed is caught up by the next one; the stamp on the organization
     * keeps that from sending a week twice.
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
