<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Services\Media\MediaLimits;
use App\Services\Media\MediaSigner;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;

/**
 * Takes the uploads MediaSigner signs when media is kept on this server, in the
 * place an S3 bucket has otherwise: one PUT, with the file as its body.
 *
 * Laravel's own upload route for local disks reads the whole body into memory,
 * which a video would exhaust. This one streams it.
 */
class ReceiveMediaController extends Controller
{
    public function __invoke(Request $request, string $path, MediaLimits $limits): Response
    {
        $size = $request->header('Content-Length');

        abort_unless(is_numeric($size), 411);

        $mime = in_array(pathinfo($path, PATHINFO_EXTENSION), ['mp4', 'mov'], true) ? 'video/mp4' : 'image/jpeg';

        abort_if($limits->uploadViolation((int) $size, $mime) !== null, 413);

        // Threaded PHP counts the wait for a slow connection as execution time.
        set_time_limit(MediaSigner::MINUTES * 60);

        $disk = Storage::disk(config('filesystems.media'));

        // A connection that drops ends the stream early and leaves half a file.
        if (! $disk->writeStream($path, $request->getContent(true)) || $disk->size($path) !== (int) $size) {
            $disk->delete($path);

            abort(400, 'The upload was incomplete.');
        }

        return response()->noContent();
    }
}
