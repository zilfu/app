<?php

namespace App\Services\Publishing\Drivers\Concerns;

use Illuminate\Support\Facades\Http;
use RuntimeException;

/**
 * Downloads a file to disk before it is uploaded to a network, because a video
 * may not fit in the worker's memory.
 */
trait DownloadsVideos
{
    /**
     * Download the file, pass its path to the callback, then delete it.
     *
     * The timeout and the ones of the upload must add up to less than
     * PublishPost's own timeout.
     *
     * @template T
     *
     * @param  callable(string): T  $callback
     * @return T
     */
    private function withDownloadedFile(string $url, int $timeout, callable $callback): mixed
    {
        $file = tempnam(sys_get_temp_dir(), 'publish-upload-');

        if ($file === false) {
            throw new RuntimeException('Could not open a temporary file for the video.');
        }

        try {
            Http::timeout($timeout)->sink($file)->get($url)->throw();

            return $callback($file);
        } finally {
            @unlink($file);
        }
    }

    /**
     * @return resource
     */
    private function openDownloadedFile(string $file)
    {
        return fopen($file, 'rb')
            ?: throw new RuntimeException('Could not read the video that was downloaded for upload.');
    }
}
