<?php

namespace App\Enums;

enum MediaType: string
{
    case Image = 'image';
    case Video = 'video';
    case Document = 'document';

    public static function fromMime(string $mime): self
    {
        return match (true) {
            str_starts_with($mime, 'video/') => self::Video,
            $mime === 'application/pdf' => self::Document,
            default => self::Image,
        };
    }
}
