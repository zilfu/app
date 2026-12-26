<?php

namespace App\Services\Media;

class VideoProbe
{
    /**
     * The moov atom is normally a few KB, so anything larger is treated as
     * malformed.
     */
    private const MAX_MOOV_BYTES = 16 * 1024 * 1024;

    private const CONTAINER_BOXES = ['moov', 'trak'];

    /**
     * Read the dimensions and duration of an MP4 or MOV file, or null when it
     * can't be parsed.
     *
     * @return array{width: int, height: int, duration: float|null}|null
     */
    public function probe(ByteSource $source): ?array
    {
        $moov = $this->findMoov($source);

        if ($moov === null) {
            return null;
        }

        $dimensions = $this->dimensionsFromMoov($moov);

        if ($dimensions === null) {
            return null;
        }

        return [...$dimensions, 'duration' => $this->durationFromMoov($moov)];
    }

    /**
     * Find the moov atom by stepping over the other boxes, without reading
     * them.
     */
    private function findMoov(ByteSource $source): ?string
    {
        $offset = 0;
        $size = $source->size();

        while ($offset + 8 <= $size) {
            $header = $source->read($offset, 16);

            if (strlen($header) < 8) {
                return null;
            }

            $boxSize = unpack('N', $header)[1];
            $type = substr($header, 4, 4);
            $headerLength = 8;

            if ($boxSize === 1) {
                if (strlen($header) < 16) {
                    return null;
                }

                $boxSize = (int) unpack('J', substr($header, 8, 8))[1];
                $headerLength = 16;
            }

            /**
             * A zero length means the box runs to the end of the file.
             */
            if ($boxSize === 0) {
                $boxSize = $size - $offset;
            }

            if ($boxSize < $headerLength) {
                return null;
            }

            if ($type === 'moov') {
                $body = $boxSize - $headerLength;

                return $body <= self::MAX_MOOV_BYTES
                    ? $source->read($offset + $headerLength, $body)
                    : null;
            }

            $offset += $boxSize;
        }

        return null;
    }

    /**
     * @return array{width: int, height: int}|null
     */
    private function dimensionsFromMoov(string $moov): ?array
    {
        $widest = null;

        foreach ($this->trackHeaders($moov) as $tkhd) {
            if (strlen($tkhd) < 8) {
                continue;
            }

            $width = unpack('N', substr($tkhd, -8, 4))[1] >> 16;
            $height = unpack('N', substr($tkhd, -4))[1] >> 16;

            if ($width > 0 && $height > 0 && ($widest === null || $width > $widest['width'])) {
                $widest = ['width' => $width, 'height' => $height];
            }
        }

        return $widest;
    }

    /**
     * Read the duration from the movie header.
     *
     * Fragmented exports store an all-ones value instead, which means the
     * duration is unknown.
     */
    private function durationFromMoov(string $moov): ?float
    {
        foreach ($this->boxes($moov) as [$type, $payload]) {
            if ($type !== 'mvhd') {
                continue;
            }

            $version = strlen($payload) > 0 ? ord($payload[0]) : 0;
            [$offset, $format] = $version === 1 ? [20, 'J'] : [12, 'N'];
            $durationLength = $version === 1 ? 8 : 4;

            if (strlen($payload) < $offset + 4 + $durationLength) {
                return null;
            }

            $timescale = unpack('N', substr($payload, $offset, 4))[1];
            $encoded = substr($payload, $offset + 4, $durationLength);

            if ($encoded === str_repeat("\xFF", $durationLength)) {
                return null;
            }

            $duration = (int) unpack($format, $encoded)[1];

            return $timescale > 0 ? $duration / $timescale : null;
        }

        return null;
    }

    /**
     * @return iterable<string>
     */
    private function trackHeaders(string $buffer, string $parent = 'moov'): iterable
    {
        foreach ($this->boxes($buffer) as [$type, $payload]) {
            if ($type === 'tkhd' && $parent === 'trak') {
                yield $payload;
            }

            if (in_array($type, self::CONTAINER_BOXES, true)) {
                yield from $this->trackHeaders($payload, $type);
            }
        }
    }

    /**
     * @return iterable<array{0: string, 1: string}>
     */
    private function boxes(string $buffer): iterable
    {
        $offset = 0;
        $length = strlen($buffer);

        while ($offset + 8 <= $length) {
            $size = unpack('N', substr($buffer, $offset, 4))[1];
            $type = substr($buffer, $offset + 4, 4);
            $headerLength = 8;

            if ($size === 1 && $offset + 16 <= $length) {
                $size = (int) unpack('J', substr($buffer, $offset + 8, 8))[1];
                $headerLength = 16;
            }

            if ($size < $headerLength || $offset + $size > $length) {
                return;
            }

            yield [$type, substr($buffer, $offset + $headerLength, $size - $headerLength)];

            $offset += $size;
        }
    }
}
