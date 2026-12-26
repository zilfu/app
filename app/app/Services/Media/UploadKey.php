<?php

namespace App\Services\Media;

/**
 * The shape of the keys MediaSigner hands out: `uploads/{user}/{ulid}.{ext}`.
 *
 * A prefix check is not enough, because Flysystem resolves `..` and could then
 * reach files outside the user's folder.
 */
final class UploadKey
{
    public static function belongsTo(string $path, int $userId): bool
    {
        // A single segment without dots or slashes in its name, so `..` can't
        // be written.
        return preg_match('#\Auploads/'.$userId.'/[A-Za-z0-9_-]+\.[A-Za-z0-9]+\z#', $path) === 1;
    }
}
