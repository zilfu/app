<?php

namespace App\Services\Media;

use App\Enums\MediaType;
use App\Models\Media;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Throwable;

/**
 * Fits a post's images to the network they are about to go to.
 *
 * The library keeps the original. The copies are cached and shared by every
 * post that uses the same upload.
 */
class PublishMediaPreparer
{
    public function __construct(private ImageResizer $resizer, private MediaMeasurer $measurer) {}

    /**
     * @param  Collection<int, Media>  $media
     * @return Collection<int, Media>
     */
    public function prepare(Collection $media, string $social): Collection
    {
        $target = config("media.publish.{$social}");

        if (! is_array($target)) {
            return $media;
        }

        $maxBytes = (int) ($target['max_bytes'] ?? 0);
        $maxWidth = $target['max_width'] ?? null;
        $maxHeight = $target['max_height'] ?? null;
        $maxPixels = $target['max_pixels'] ?? null;
        $mimes = is_array($target['mimes'] ?? null) ? $target['mimes'] : null;

        if ($maxBytes <= 0) {
            return $media;
        }

        return $media->map(fn (Media $item) => $this->fit($item, $maxBytes, $maxWidth, $maxPixels, $mimes, $maxHeight));
    }

    /**
     * Point an unsaved copy of the media at the resized file.
     *
     * The drivers also read the type, weight and dimensions, so those must
     * describe the new file.
     *
     * @param  list<string>|null  $mimes
     */
    private function fit(Media $item, int $maxBytes, ?int $maxWidth, ?int $maxPixels, ?array $mimes, ?int $maxHeight): Media
    {
        if (! $this->needsFitting($item, $maxBytes, $maxWidth, $maxPixels, $mimes, $maxHeight)) {
            return $item;
        }

        $diskName = $item->disk ?: config('filesystems.media');
        $disk = Storage::disk($diskName);
        $path = $this->derivativePath($item, $maxBytes, $maxWidth, $maxPixels, $maxHeight);

        if ($disk->exists($path)) {
            $cached = $this->describe($diskName, $path);

            if ($cached !== null) {
                return $this->copyPointingAt($item, $path, $cached);
            }
        }

        $original = $disk->get($item->path);

        if ($original === null) {
            return $item;
        }

        /**
         * GD can refuse files that the probe reads fine, such as CMYK JPEGs, so
         * publish the original instead. Disk failures below still throw,
         * because then there is nothing to publish.
         */
        /**
         * The resizer can't tell that only the format is wrong, so ask for a
         * copy outright.
         */
        try {
            $fitted = $this->resizer->fit($original, $maxBytes, $maxWidth, $maxPixels, force: $this->wrongFormat($item, $mimes), maxHeight: $maxHeight);
        } catch (Throwable $e) {
            Log::warning('Publish resize failed, publishing the original', [
                'media_id' => $item->id,
                'disk' => $diskName,
                'path' => $item->path,
                'max_bytes' => $maxBytes,
                'max_width' => $maxWidth,
                'max_height' => $maxHeight,
                'max_pixels' => $maxPixels,
                'reason' => $e->getMessage(),
            ]);

            return $item;
        }

        if ($fitted === null) {
            return $item;
        }

        /**
         * The disks return false instead of throwing. Throw here so the job
         * retries, rather than publishing a file that doesn't exist.
         */
        if (! $disk->put($path, $fitted['contents'])) {
            throw new RuntimeException("Could not write the resized image to the [{$diskName}] disk.");
        }

        return $this->copyPointingAt($item, $path, [
            'size' => strlen($fitted['contents']),
            'width' => $fitted['width'],
            'height' => $fitted['height'],
        ]);
    }

    /**
     * Describe an existing copy without downloading it, or return null when it
     * can't be read.
     *
     * @return array{size: int, width: int, height: int}|null
     */
    private function describe(string $disk, string $path): ?array
    {
        $probed = $this->measurer->probe($disk, $path, MediaType::Image);

        if ($probed === null) {
            return null;
        }

        return [
            'size' => (int) Storage::disk($disk)->size($path),
            'width' => $probed['width'],
            'height' => $probed['height'],
        ];
    }

    /**
     * The resizer only ever encodes JPEG.
     *
     * @param  array{size: int, width: int, height: int}  $derivative
     */
    private function copyPointingAt(Media $item, string $path, array $derivative): Media
    {
        $copy = clone $item;

        $copy->path = $path;
        $copy->mime = 'image/jpeg';
        $copy->size = $derivative['size'];
        $copy->width = $derivative['width'];
        $copy->height = $derivative['height'];

        return $copy;
    }

    /**
     * @param  list<string>|null  $mimes
     */
    private function needsFitting(Media $item, int $maxBytes, ?int $maxWidth, ?int $maxPixels, ?array $mimes, ?int $maxHeight): bool
    {
        if ($item->type !== MediaType::Image || $item->path === null) {
            return false;
        }

        $tooHeavy = $item->size !== null && $item->size > $maxBytes;
        $tooWide = $maxWidth !== null && ($item->width ?? 0) > $maxWidth;
        $tooTall = $maxHeight !== null && ($item->height ?? 0) > $maxHeight;
        $tooMany = $maxPixels !== null && ($item->width ?? 0) * ($item->height ?? 0) > $maxPixels;

        return $tooHeavy || $tooWide || $tooTall || $tooMany || $this->wrongFormat($item, $mimes);
    }

    /**
     * Determine if the network refuses this file format.
     *
     * Imported media without a type is let through.
     *
     * @param  list<string>|null  $mimes
     */
    private function wrongFormat(Media $item, ?array $mimes): bool
    {
        return $mimes !== null
            && ($item->mime ?? '') !== ''
            && ! in_array($item->mime, $mimes, true);
    }

    /**
     * Keyed by the limits rather than the network, so networks with the same
     * limits share a copy.
     *
     * The pixel limit only enters the key when it changes the result.
     */
    private function derivativePath(Media $item, int $maxBytes, ?int $maxWidth, ?int $maxPixels, ?int $maxHeight): string
    {
        $binding = $maxPixels !== null && ($item->width ?? 0) * ($item->height ?? 0) > $maxPixels
            ? (string) $maxPixels
            : 'any';

        $spec = substr(sha1($maxBytes.':'.($maxWidth ?? 'any').':'.$binding.($maxHeight === null ? '' : ':height:'.$maxHeight)), 0, 10);

        return self::derivativeDirectory($item).'/'.$spec.'.jpg';
    }

    /**
     * Keyed by the uploaded file rather than the row, because each post has its
     * own row for the same file.
     *
     * Delete the folder only once no row points at that upload.
     */
    public static function derivativeDirectory(Media $item): string
    {
        return 'media/derivatives/'.sha1((string) $item->path);
    }
}
