<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AnalyticsAvatarController extends Controller
{
    /**
     * Stream an account's avatar from the app's own domain, because the share
     * image can't read it from the storage bucket.
     */
    public function __invoke(Request $request, int $account): StreamedResponse
    {
        $space = $request->attributes->get('space');
        Gate::authorize('view', $space);

        $account = $space->accounts()->findOrFail($account);
        $path = $account->getRawOriginal('avatar');

        abort_unless(is_string($path) && $path !== '', 404);
        abort_unless(Storage::disk(config('filesystems.media'))->exists($path), 404);

        return Storage::disk(config('filesystems.media'))->response($path, null, [
            'Cache-Control' => 'private, max-age=3600',
        ]);
    }
}
