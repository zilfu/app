<?php

namespace App\Services\OAuth;

use Illuminate\Support\Facades\DB;

/**
 * The backoffice switches that turn a social platform on or off.
 *
 * Every platform is on until an admin turns it off. OAuthManager decides if one
 * is available, because it also needs its OAuth keys.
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
}
