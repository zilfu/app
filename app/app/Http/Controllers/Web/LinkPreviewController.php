<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Services\LinkPreview\LinkPreviewFetcher;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use InvalidArgumentException;

class LinkPreviewController extends Controller
{
    /**
     * Get the link card for a URL typed into the composer.
     *
     * A refused URL looks the same as one without a card, so this can't be used
     * to find internal hosts.
     */
    public function __invoke(Request $request, LinkPreviewFetcher $fetcher): JsonResponse
    {
        $validated = $request->validate([
            'url' => ['required', 'string', 'url:http,https', 'max:2048'],
        ]);

        try {
            $preview = $fetcher->fetch($validated['url']);
        } catch (InvalidArgumentException) {
            $preview = null;
        }

        return response()->json(['preview' => $preview]);
    }
}
