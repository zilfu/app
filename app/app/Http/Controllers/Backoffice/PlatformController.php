<?php

namespace App\Http\Controllers\Backoffice;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\OAuth\OAuthManager;
use App\Services\OAuth\PlatformSwitches;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Response;

class PlatformController extends Controller
{
    public function index(OAuthManager $manager, PlatformSwitches $switches): Response
    {
        return inertia('backoffice/platforms', [
            'platforms' => array_map(fn (string $social): array => [
                'id' => $social,
                'enabled' => $switches->isOn($social),
                'missing_env' => $manager->missingEnv($social),
                'people' => $switches->peopleCount($social),
            ], $manager->supported()),
        ]);
    }

    public function update(Request $request, string $platform, OAuthManager $manager, PlatformSwitches $switches): RedirectResponse
    {
        abort_unless(in_array($platform, $manager->supported(), true), 404);
        $on = (bool) $request->validate(['enabled' => ['required', 'boolean']])['enabled'];

        $switches->set($platform, $on);
        $name = config("oauth.platform_names.{$platform}");

        return back()->with('success', $on
            ? "{$name} is now on for everyone."
            : "{$name} is now off for everyone.");
    }

    public function updateForUser(Request $request, User $user, string $platform, OAuthManager $manager, PlatformSwitches $switches): RedirectResponse
    {
        abort_unless(in_array($platform, $manager->supported(), true), 404);
        $on = (bool) $request->validate(['enabled' => ['required', 'boolean']])['enabled'];

        $switches->setForPerson($platform, $user, $on);
        $name = config("oauth.platform_names.{$platform}");

        return back()->with('success', $on
            ? "{$name} turned on for {$user->name}."
            : "{$name} turned off for {$user->name}.");
    }
}
