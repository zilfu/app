<?php

namespace App\Services\Media;

use App\Enums\MediaType;
use App\Models\Media;
use Illuminate\Support\Arr;
use Illuminate\Validation\ValidationException;

/**
 * The limits an asset is held to.
 *
 * uploadViolation() decides whether a file can be stored at all. The other
 * checks decide whether it can be published, so a file that no network takes
 * can still sit in the library.
 */
class MediaLimits
{
    /**
     * Get the limits as the client uses them.
     *
     * @return array{mimes: list<string>, upload: array{image: int, video: int, document: int}, image: array{max_bytes: int, max_pixels: int}, video: array{max_bytes: int, max_width: int, max_duration: int}, video_overrides: array<string, array<string, int>>, documents: array<string, array{max_bytes: int}>, image_shapes: array<string, array<string, float>>}
     */
    public function toArray(): array
    {
        return [
            'mimes' => array_values((array) config('media.limits.mimes', [])),
            'upload' => [
                'image' => $this->uploadCeiling('image/jpeg'),
                'video' => $this->uploadCeiling('video/mp4'),
                'document' => $this->uploadCeiling('application/pdf'),
            ],
            'image' => [
                'max_bytes' => (int) config('media.limits.image.max_bytes'),
                'max_pixels' => (int) config('media.limits.image.max_pixels'),
            ],
            'video' => [
                'max_bytes' => (int) config('media.limits.video.max_bytes'),
                'max_width' => (int) config('media.limits.video.max_width'),
                'max_duration' => (int) config('media.limits.video.max_duration'),
            ],
            'video_overrides' => array_map(
                fn (array $spec) => array_map(intval(...), $spec),
                (array) config('media.publish_video', []),
            ),
            'documents' => array_map(
                fn (array $spec) => array_map(intval(...), $spec),
                (array) config('media.publish_document', []),
            ),
            'image_shapes' => array_map(
                fn (array $spec) => array_map(floatval(...), $spec),
                (array) config('media.publish_image', []),
            ),
        ];
    }

    /**
     * Get the largest upload we accept for a MIME type.
     */
    public function uploadCeiling(?string $mime): int
    {
        return (int) config('media.limits.upload.'.MediaType::fromMime((string) $mime)->value);
    }

    /**
     * Get why an upload can't be stored, if it can't.
     *
     * Checked when the upload is signed and again once the file has arrived.
     */
    public function uploadViolation(?int $size, ?string $mime): ?string
    {
        $ceiling = $this->uploadCeiling($mime);

        if ($size === null || $size <= $ceiling) {
            return null;
        }

        return sprintf(
            'That file is %s, which is more than we accept; the maximum upload is %s.',
            $this->megabytes($size),
            $this->megabytes($ceiling),
        );
    }

    /**
     * Get why an asset can't be published, if it can't.
     *
     * Pass $social to apply that network's own video limits instead of the
     * defaults, and $inCarousel when the post has other files too. A Story has
     * its own limits, named by Story::limitsKey().
     */
    public function violation(Media $media, ?string $social = null, bool $inCarousel = false): ?string
    {
        $mimes = (array) config('media.limits.mimes', []);

        /**
         * Imported analytics media never passed through us, so it has no type
         * to check.
         */
        if (($media->mime ?? '') !== '' && ! in_array($media->mime, $mimes, true)) {
            return "{$this->label($media)} is a {$media->mime} file, which the platforms do not accept. Use JPEG, PNG, WebP, MP4 or PDF.";
        }

        if ($media->type === MediaType::Document) {
            return $this->documentViolation($media, $social, $inCarousel);
        }

        $isVideo = $media->type === MediaType::Video;
        $limits = $this->publishLimits($media->type, $social);

        if ($media->size !== null && $media->size > $limits['max_bytes']) {
            /**
             * This is our own limit. Images below it are resized for each
             * network.
             */
            return sprintf(
                $isVideo
                    ? '%s is %s; the maximum is %s. Compress it and upload it again.'
                    : '%s is %s, which is more than we can process; the maximum is %s. Resize it before uploading.',
                $this->label($media),
                $this->megabytes($media->size),
                $this->megabytes($limits['max_bytes']),
            );
        }

        return $isVideo
            ? $this->videoViolation($media, $limits, $inCarousel)
            : $this->imageViolation($media, $limits);
    }

    /**
     * @param  iterable<Media>  $media
     *
     * @throws ValidationException
     */
    public function assert(iterable $media, ?string $social = null, bool $inCarousel = false): void
    {
        foreach ($media as $item) {
            $violation = $this->violation($item, $social, $inCarousel);

            if ($violation !== null) {
                throw ValidationException::withMessages(['media' => $violation]);
            }
        }
    }

    /**
     * Get why a network refuses the shape of an image, if it does.
     *
     * Kept apart from violation() because it can be true for only some of a
     * post's networks, so saving a post doesn't check it. Meta only applies
     * this rule to images.
     */
    public function shapeViolation(Media $media, ?string $social = null): ?string
    {
        if ($social === null || $media->type !== MediaType::Image) {
            return null;
        }

        $bounds = (array) config("media.publish_image.{$social}", []);

        if ($bounds === []) {
            return null;
        }

        /**
         * violation() already covers images without dimensions.
         */
        if (($media->width ?? 0) <= 0 || ($media->height ?? 0) <= 0) {
            return null;
        }

        $ratio = $media->width / $media->height;
        $min = (float) $bounds['min_aspect'];
        $max = (float) $bounds['max_aspect'];

        if ($ratio >= $min && $ratio <= $max) {
            return null;
        }

        return sprintf(
            '%s is %d×%dpx (%s:1), which %s does not accept: it takes between %s:1 and %s:1. Crop it and upload it again.',
            $this->label($media),
            $media->width,
            $media->height,
            $this->ratio($ratio),
            $this->platformName($social),
            $this->ratio($min),
            $this->ratio($max),
        );
    }

    /**
     * Get the limits for publishing this type of asset.
     *
     * @return array{max_bytes: int, max_pixels: int}|array{max_bytes: int, max_width: int, max_duration: int, max_carousel_duration?: int}
     */
    private function publishLimits(MediaType $type, ?string $social = null): array
    {
        $kind = $type === MediaType::Video ? 'video' : 'image';

        $limits = (array) config("media.limits.{$kind}", []);

        /**
         * Images need no per-network limits, because they are resized on the
         * way out.
         */
        if ($kind === 'video' && $social !== null) {
            $limits = [...$limits, ...(array) config("media.publish_video.{$social}", [])];
        }

        return array_map(intval(...), $limits);
    }

    /**
     * A document is a post of its own, and few networks take one.
     */
    private function documentViolation(Media $media, ?string $social, bool $inCarousel): ?string
    {
        /** @var array<string, array{max_bytes: int}> $networks */
        $networks = (array) config('media.publish_document', []);

        if ($social !== null && ! isset($networks[$social])) {
            return sprintf(
                '%s is a PDF, which only %s can publish. Remove the file, or take the other networks off this post.',
                $this->label($media),
                Arr::join(array_map($this->platformName(...), array_keys($networks)), ', ', ' and '),
            );
        }

        if ($inCarousel) {
            return "{$this->label($media)} is a PDF, which must be the only file in a post. Remove the other files.";
        }

        $maximum = $networks[$social]['max_bytes'] ?? null;

        if ($maximum === null || $media->size === null || $media->size <= $maximum) {
            return null;
        }

        return sprintf(
            '%s is %s; the maximum is %s. Compress it and upload it again.',
            $this->label($media),
            $this->megabytes($media->size),
            $this->megabytes($maximum),
        );
    }

    /**
     * Images are judged on total pixels, because GD's memory use depends on
     * them rather than on the file size.
     *
     * @param  array{max_pixels: int}  $limits
     */
    private function imageViolation(Media $media, array $limits): ?string
    {
        /**
         * Imported analytics media was never measured.
         */
        if ($media->width === null || $media->height === null) {
            return null;
        }

        /**
         * Every format we accept states its size, so this isn't a valid image.
         */
        if ($media->width <= 0 || $media->height <= 0) {
            return "{$this->label($media)} could not be read as an image. Re-export it as JPEG, PNG or WebP and upload it again.";
        }

        $pixels = $media->width * $media->height;

        if ($pixels <= $limits['max_pixels']) {
            return null;
        }

        return sprintf(
            '%s is %d×%dpx (%s), which is more than we can process; the maximum is %s. Resize it before uploading.',
            $this->label($media),
            $media->width,
            $media->height,
            $this->megapixels($pixels),
            $this->megapixels($limits['max_pixels']),
        );
    }

    /**
     * @param  array{max_width: int, max_duration: int, max_carousel_duration?: int}  $limits
     */
    private function videoViolation(Media $media, array $limits, bool $inCarousel): ?string
    {
        $duration = $media->metadata['duration'] ?? null;
        $carouselMaximum = $inCarousel ? ($limits['max_carousel_duration'] ?? null) : null;
        $maximum = $carouselMaximum ?? $limits['max_duration'];

        if (is_numeric($duration) && (float) $duration > $maximum) {
            return sprintf(
                '%s runs %s; the maximum%s is %s. Trim it and upload it again.',
                $this->label($media),
                VideoDuration::format((float) $duration),
                $carouselMaximum === null ? '' : ' in a carousel',
                VideoDuration::format($maximum),
            );
        }

        /**
         * The probe doesn't cover every container, so let through a video we
         * couldn't measure.
         */
        if (($media->width ?? 0) <= 0 || ($media->height ?? 0) <= 0) {
            return null;
        }

        return $this->tooWide($media, $limits);
    }

    /**
     * Videos can't be resized, so a frame that is too wide is refused.
     *
     * Height is unlimited, because no network caps it.
     *
     * @param  array{max_width: int}  $limits
     */
    private function tooWide(Media $media, array $limits): ?string
    {
        if ($media->width <= $limits['max_width']) {
            return null;
        }

        return sprintf(
            '%s is %dpx wide; the maximum is %dpx. Export it narrower and upload it again.',
            $this->label($media),
            $media->width,
            $limits['max_width'],
        );
    }

    private function label(Media $media): string
    {
        return $media->name ?: match ($media->type) {
            MediaType::Video => 'This video',
            MediaType::Document => 'This file',
            default => 'This image',
        };
    }

    private function megabytes(int $bytes): string
    {
        return rtrim(rtrim(number_format($bytes / 1024 / 1024, 1), '0'), '.').'MB';
    }

    private function megapixels(int $pixels): string
    {
        return rtrim(rtrim(number_format($pixels / 1_000_000, 1), '0'), '.').'MP';
    }

    private function ratio(float $ratio): string
    {
        return rtrim(rtrim(number_format($ratio, 2), '0'), '.');
    }

    private function platformName(string $social): string
    {
        /** @var array<string, string> $names */
        $names = config('oauth.platform_names', []);

        return $names[$social] ?? ucfirst($social);
    }
}
