<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Media\IngestMediaRequest;
use App\Http\Requests\Media\SignMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use App\Models\Space;
use App\Services\Media\MediaResolver;
use App\Services\Media\MediaSigner;
use App\Services\Media\PublishMediaPreparer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;

class MediaController extends Controller
{
    /**
     * Get an upload URL.
     *
     * PUT the file to the returned `upload_url` with `Content-Type: <mime>`, then send `url` back when creating or updating a post.
     */
    public function sign(SignMediaRequest $request, MediaSigner $signer): JsonResponse
    {
        return response()->json(
            $signer->sign($request->user(), $request->validated('mime')),
        );
    }

    /**
     * List a space's reusable media library.
     */
    public function index(Request $request, Space $space): AnonymousResourceCollection
    {
        Gate::authorize('editPosts', $space);

        $media = $space->media()
            ->whereNull('post_id')
            ->latest()
            ->paginate(min((int) $request->query('per_page', 30), 100));

        return MediaResource::collection($media);
    }

    /**
     * Ingest a completed upload into the space's media library.
     */
    public function store(IngestMediaRequest $request, Space $space, MediaResolver $resolver): MediaResource
    {
        Gate::authorize('editPosts', $space);

        $media = $resolver->ingest($request->validated(), $request->user(), $space);

        return new MediaResource($media);
    }

    /**
     * Remove a media asset from the space library.
     *
     * Posts that already use the file keep it.
     */
    // Only the row is certain to go, because the posts that use this file have
    // their own rows. Kept out of the docblock, which is published in the API
    // docs.
    public function destroy(Space $space, Media $media): JsonResponse
    {
        Gate::authorize('editPosts', $space);
        abort_unless($media->space_id === $space->id && $media->post_id === null, 404);
        Gate::authorize('delete', $media);

        /**
         * Delete the file and its resized copies together, once no other row
         * points at the file. Scheduled posts may still publish from them.
         */
        if (! Media::query()->where('path', $media->path)->whereKeyNot($media->id)->exists()) {
            Storage::disk($media->disk)->delete($media->path);
            Storage::disk($media->disk)->deleteDirectory(PublishMediaPreparer::derivativeDirectory($media));
        }

        $media->delete();

        return response()->json(['deleted' => true]);
    }
}
