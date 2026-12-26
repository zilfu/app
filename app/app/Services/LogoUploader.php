<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Intervention\Image\Laravel\Facades\Image;

/**
 * Stores a brand logo as PNG, because ImageOptimizer's JPEG would lose the
 * transparency.
 *
 * The logo keeps its aspect ratio and is never scaled up.
 */
class LogoUploader
{
    private const MAX_EDGE = 512;

    public function store(UploadedFile $file): string
    {
        $image = Image::read($file->get())->scaleDown(self::MAX_EDGE, self::MAX_EDGE);

        $path = 'logos/'.Str::uuid()->toString().'.png';

        Storage::disk(config('filesystems.media'))->put($path, $image->toPng()->toString());

        return $path;
    }

    /**
     * Best effort: the brand must use its new logo even when the old file can't
     * be deleted.
     */
    public function delete(?string $path): void
    {
        if ($path === null) {
            return;
        }

        rescue(fn () => Storage::disk(config('filesystems.media'))->delete($path), report: false);
    }
}
