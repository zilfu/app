<?php

namespace App\Http\Controllers\OAuth;

use App\Http\Controllers\Controller;
use App\Services\Bluesky\SignInServer;
use App\Services\OAuth\OAuthManager;
use Illuminate\Http\JsonResponse;

/**
 * The public file that describes this app to Bluesky.
 *
 * It stays up while Bluesky is switched off in the backoffice, because Bluesky
 * ends every connection when the file is gone.
 */
class BlueskyClientMetadataController extends Controller
{
    public function __invoke(OAuthManager $manager, SignInServer $server): JsonResponse
    {
        abort_if($manager->missingEnv('bluesky') !== [], 404);

        return response()->json($server->clientMetadata());
    }
}
