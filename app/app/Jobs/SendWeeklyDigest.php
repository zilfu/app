<?php

namespace App\Jobs;

use App\Mail\Workspace\WeeklyDigestMail;
use App\Models\Organization;
use App\Services\WeeklyDigestBuilder;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Mail;

class SendWeeklyDigest implements ShouldBeUnique, ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public int $timeout = 120;

    // The hourly command queues the organization again until its week is
    // stamped, so a lost lock only has to clear before the next run.
    public int $uniqueFor = 3600;

    /**
     * @param  string  $day  The organization's local Saturday, as Y-m-d.
     */
    public function __construct(public int $organizationId, public string $day) {}

    public function uniqueId(): string
    {
        return (string) $this->organizationId;
    }

    public function handle(WeeklyDigestBuilder $builder): void
    {
        $organization = Organization::query()->with('user')->find($this->organizationId);

        if ($organization === null
            || ! $organization->weekly_digest_enabled
            || $organization->weekly_digest_sent_for?->toDateString() >= $this->day) {
            return;
        }

        $owner = $organization->user;
        $digest = $owner?->hasVerifiedEmail() ? $builder->for($organization, $this->day) : null;

        if ($digest !== null) {
            Mail::to($owner)->send(new WeeklyDigestMail($digest, $organization->weeklyDigestUnsubscribeUrl()));
        }

        // Stamped after delivery, and when no digest was due too: a mail
        // failure leaves the week open for the next hourly run, while a week
        // with nothing to send is not rebuilt every hour until Sunday.
        $organization->forceFill(['weekly_digest_sent_for' => $this->day])->saveQuietly();
    }
}
