<?php

namespace App\Services\Media;

use Illuminate\Filesystem\FilesystemAdapter;
use Throwable;

/**
 * Reads a stored file through HTTP range requests, or through a stream on disks
 * without an S3 client.
 *
 * Reads are buffered, so nearby header fields cost one request.
 */
class RemoteBytes implements ByteSource
{
    private const CHUNK_BYTES = 65536;

    private string $buffer = '';

    private int $bufferOffset = 0;

    private ?int $size = null;

    public function __construct(private FilesystemAdapter $disk, private string $path) {}

    public function read(int $offset, int $length): string
    {
        if ($length <= 0 || $offset < 0 || $offset >= $this->size()) {
            return '';
        }

        $length = min($length, $this->size() - $offset);

        if (! $this->buffered($offset, $length)) {
            $this->buffer = $this->fetch($offset, max($length, self::CHUNK_BYTES));
            $this->bufferOffset = $offset;
        }

        return substr($this->buffer, $offset - $this->bufferOffset, $length);
    }

    public function size(): int
    {
        return $this->size ??= (int) $this->disk->size($this->path);
    }

    private function buffered(int $offset, int $length): bool
    {
        return $offset >= $this->bufferOffset
            && $offset + $length <= $this->bufferOffset + strlen($this->buffer);
    }

    private function fetch(int $offset, int $length): string
    {
        $end = min($offset + $length, $this->size()) - 1;

        if ($end < $offset) {
            return '';
        }

        if (method_exists($this->disk, 'getClient')) {
            try {
                $result = $this->disk->getClient()->getObject([
                    'Bucket' => config('filesystems.disks.s3.bucket'),
                    'Key' => $this->disk->path($this->path),
                    'Range' => "bytes={$offset}-{$end}",
                ]);

                return (string) $result['Body'];
            } catch (Throwable) {
                // The stream below works on any disk.
            }
        }

        return $this->fetchFromStream($offset, $length);
    }

    private function fetchFromStream(int $offset, int $length): string
    {
        $stream = $this->disk->readStream($this->path);

        if ($stream === null) {
            return '';
        }

        try {
            if ($offset > 0 && fseek($stream, $offset) !== 0) {
                $this->discard($stream, $offset);
            }

            return (string) stream_get_contents($stream, $length);
        } finally {
            fclose($stream);
        }
    }

    /**
     * @param  resource  $stream
     */
    private function discard($stream, int $bytes): void
    {
        while ($bytes > 0 && ! feof($stream)) {
            $chunk = fread($stream, min($bytes, self::CHUNK_BYTES));

            if ($chunk === false || $chunk === '') {
                return;
            }

            $bytes -= strlen($chunk);
        }
    }
}
