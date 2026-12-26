<?php

namespace App\Services\Media;

/**
 * Random access over an object's bytes, so a probe can read a header without
 * downloading the whole file.
 */
interface ByteSource
{
    /**
     * Read up to $length bytes from $offset, returning fewer at end of file.
     */
    public function read(int $offset, int $length): string;

    public function size(): int;
}
