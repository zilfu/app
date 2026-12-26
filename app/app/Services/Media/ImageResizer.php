<?php

namespace App\Services\Media;

use Illuminate\Support\Facades\Log;
use Intervention\Image\Laravel\Facades\Image;

/**
 * Makes a copy of an image that fits a network's limits. The original is never
 * changed.
 */
class ImageResizer
{
    /**
     * Later attempts scale the image down instead of lowering this, because
     * blur reads worse than size.
     */
    private const QUALITY = 85;

    private const MAX_ATTEMPTS = 4;

    /**
     * Fit an image inside the given weight, dimensions and pixel count.
     *
     * Returns null when the image already fits, or when it can't be made to
     * fit, so the caller publishes the original. Use $force to get a JPEG copy
     * even when nothing needs shrinking.
     *
     * @return array{contents: string, width: int, height: int}|null
     */
    public function fit(string $contents, int $maxBytes, ?int $maxWidth = null, ?int $maxPixels = null, bool $force = false, ?int $maxHeight = null): ?array
    {
        /**
         * Encoding drops the EXIF rotation, so apply it to the pixels before
         * measuring the width.
         */
        $image = Image::read($contents)->orient();

        $tooHeavy = strlen($contents) > $maxBytes;
        $tooWide = $maxWidth !== null && $image->width() > $maxWidth;
        $tooTall = $maxHeight !== null && $image->height() > $maxHeight;
        $tooMany = $maxPixels !== null && $image->width() * $image->height() > $maxPixels;

        if (! $force && ! $tooHeavy && ! $tooWide && ! $tooTall && ! $tooMany) {
            return null;
        }

        if ($tooWide || $tooTall || $tooMany) {
            $image->scaleDown(width: $this->widthFitting($image->width(), $image->height(), $maxWidth, $maxPixels), height: $maxHeight);
        }

        $encoded = $image->toJpeg(quality: self::QUALITY);

        for ($attempt = 1; strlen($encoded) > $maxBytes && $attempt < self::MAX_ATTEMPTS; $attempt++) {
            /**
             * Weight falls roughly with pixel count, so scale by the square
             * root, with a small margin.
             */
            $ratio = sqrt($maxBytes / strlen($encoded)) * 0.95;

            $image->scaleDown(width: max(1, (int) floor($image->width() * $ratio)));
            $encoded = $image->toJpeg(quality: self::QUALITY);
        }

        if (strlen($encoded) > $maxBytes) {
            /**
             * A copy that is still too heavy would be cached and refused on
             * every retry, so drop it and publish the original.
             */
            Log::warning('Image resize: could not fit the image under the limit, publishing the original', [
                'max_bytes' => $maxBytes,
                'max_width' => $maxWidth,
                'max_height' => $maxHeight,
                'max_pixels' => $maxPixels,
                'source_bytes' => strlen($contents),
                'encoded_bytes' => strlen($encoded),
                'width' => $image->width(),
                'height' => $image->height(),
            ]);

            return null;
        }

        return [
            'contents' => $encoded->toString(),
            'width' => $image->width(),
            'height' => $image->height(),
        ];
    }

    /**
     * Get the width that satisfies both the dimension and pixel limits.
     *
     * The small margin keeps a rounded-up height from exceeding the pixel
     * limit.
     */
    private function widthFitting(int $width, int $height, ?int $maxWidth, ?int $maxPixels): int
    {
        $target = $maxWidth === null ? $width : min($width, $maxWidth);

        if ($maxPixels !== null && $width * $height > $maxPixels) {
            $target = min($target, (int) floor($width * sqrt($maxPixels / ($width * $height)) * 0.999));
        }

        return max(1, $target);
    }
}
