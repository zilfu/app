<?php

namespace App\Services\OAuth;

use App\Features\Flags;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Laravel\Pennant\Feature;

/**
 * The backoffice switches that turn a social platform on or off.
 *
 * Every platform is on until an admin turns it off. A platform that is off can
 * still be given to one person at a time, to try it out before everyone gets
 * it. OAuthManager decides if one is available, because it also needs its OAuth
 * keys.
 */
class PlatformSwitches
{
    /**
     * The platforms that are off, read once per request or job.
     *
     * @var list<string>|null
     */
    private ?array $disabled = null;

    public function isOn(string $social): bool
    {
        $this->disabled ??= DB::table('disabled_platforms')->pluck('social')->all();

        return ! in_array($social, $this->disabled, true);
    }

    public function set(string $social, bool $on): void
    {
        $on
            ? DB::table('disabled_platforms')->where('social', $social)->delete()
            : DB::table('disabled_platforms')->insertOrIgnore(['social' => $social]);

        $this->disabled = null;
    }

    /**
     * Determine if the platform was given to this person, whatever the switch
     * says.
     */
    public function isPicked(string $social, User $user): bool
    {
        return Feature::for($user)->active($this->feature($social));
    }

    public function setForPerson(string $social, User $user, bool $on): void
    {
        $on
            ? Feature::for($user)->activate($this->feature($social))
            : Feature::for($user)->forget($this->feature($social));
    }

    /**
     * Get the platforms that are off for everyone, and which of them this
     * person was given.
     *
     * @param  string[]  $socials
     * @return list<array{id: string, enabled: bool}>
     */
    public function forUser(User $user, array $socials): array
    {
        $off = array_filter($socials, fn (string $social): bool => ! $this->isOn($social));

        return array_values(array_map(fn (string $social): array => [
            'id' => $social,
            'enabled' => $this->isPicked($social, $user),
        ], $off));
    }

    /**
     * Count the people who were given the platform.
     */
    public function peopleCount(string $social): int
    {
        return Flags::peopleCount($this->feature($social));
    }

    /**
     * Pennant never sees a definition for this name, so checking it stores
     * nothing. Only the people who were given the platform have a row.
     */
    private function feature(string $social): string
    {
        return "platform:{$social}";
    }
}
