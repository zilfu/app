<?php

namespace App\Services\Media;

use App\Enums\MediaType;
use App\Models\Media;
use Illuminate\Support\Facades\Storage;

/**
 * Measures a stored file by reading only its header.
 */
class MediaMeasurer
{
    public function __construct(private VideoProbe $videoProbe, private ImageProbe $imageProbe) {}

    /**
     * @return array{width: int, height: int, duration?: float|null}|null
     */
    public function probe(string $disk, string $path, MediaType $type): ?array
    {
        $source = new RemoteBytes(Storage::disk($disk), $path);

        return match ($type) {
            MediaType::Video => $this->videoProbe->probe($source),
            MediaType::Image => $this->imageProbe->probe($source),
            MediaType::Document => null,
        };
    }

    /**
     * Fill in a row's missing measurements, and tell whether its size is now
     * known.
     */
    public function measure(Media $media): bool
    {
        $disk = $media->disk ?: config('filesystems.media');

        if ($media->path === null || ! Storage::disk($disk)->exists($media->path)) {
            return false;
        }

        $probed = $this->probe($disk, $media->path, $media->type);

        if ($probed === null) {
            return false;
        }

        $duration = $probed['duration'] ?? null;

        $media->update([
            'width' => $probed['width'],
            'height' => $probed['height'],
            ...($duration !== null
                ? ['metadata' => [...($media->metadata ?? []), 'duration' => $duration]]
                : []),
        ]);

        return true;
    }
}
