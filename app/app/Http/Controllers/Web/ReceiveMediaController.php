<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Services\Media\MediaLimits;
use App\Services\Media\MediaSigner;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;

/**
 * Receives the uploads signed by MediaSigner when media is kept on this server.
 *
 * It streams the file, because Laravel's own upload route would load a whole
 * video into memory.
 */
class ReceiveMediaController extends Controller
{
    public function __invoke(Request $request, string $path, MediaLimits $limits): Response
    {
        $size = $request->header('Content-Length');

        abort_unless(is_numeric($size), 411);

        $mime = match (pathinfo($path, PATHINFO_EXTENSION)) {
            'mp4', 'mov' => 'video/mp4',
            'pdf' => 'application/pdf',
            default => 'image/jpeg',
        };

        abort_if($limits->uploadViolation((int) $size, $mime) !== null, 413);

        // Threaded PHP counts waiting for a slow connection as execution time.
        set_time_limit(MediaSigner::MINUTES * 60);

        $disk = Storage::disk(config('filesystems.media'));

        // A dropped connection ends the stream early and leaves half a file.
        if (! $disk->writeStream($path, $request->getContent(true)) || $disk->size($path) !== (int) $size) {
            $disk->delete($path);

            abort(400, 'The upload was incomplete.');
        }

        return response()->noContent();
    }
}
