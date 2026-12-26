<?php

namespace App\Support;

/**
 * Draws the shared report's daily chart as plain SVG, without React.
 *
 * A day without posts is a gap in the line, never a zero.
 */
final class ReportChart
{
    public const WIDTH = 720;

    public const HEIGHT = 200;

    private const PADDING_X = 8;

    private const PADDING_Y = 12;

    /**
     * The most lines the chart can show and stay readable. The rest are named
     * in `omitted`.
     */
    private const MAX_LINES = 4;

    private const COLORS = ['#0ea5e9', '#f59e0b', '#10b981', '#e11d48'];

    /**
     * @param  array{metrics: list<string>, points: list<array{date: string, posts: int, values: array<string, int|null>|null}>}  $series
     * @param  array<string, string>  $labels
     * @return array{width: int, height: int, max: int, lines: list<array{key: string, label: string, color: string, total: int, segments: list<string>}>, omitted: list<string>, first_date: string|null, last_date: string|null, empty: bool}
     */
    public static function build(array $series, array $labels, string $accent): array
    {
        $points = $series['points'] ?? [];
        $keys = $series['metrics'] ?? [];

        $drawable = array_values(array_filter(
            $keys,
            fn (string $key): bool => self::total($points, $key) !== null,
        ));

        $plotted = array_slice($drawable, 0, self::MAX_LINES);
        $omitted = array_map(
            fn (string $key): string => $labels[$key] ?? $key,
            array_slice($drawable, self::MAX_LINES),
        );

        $max = 0;

        foreach ($plotted as $key) {
            foreach ($points as $point) {
                $value = $point['values'][$key] ?? null;

                if (is_int($value) || is_float($value)) {
                    $max = max($max, (int) $value);
                }
            }
        }

        $colors = [$accent, ...self::COLORS];
        $lines = [];

        foreach ($plotted as $index => $key) {
            $lines[] = [
                'key' => $key,
                'label' => $labels[$key] ?? $key,
                'color' => $colors[$index % count($colors)],
                'total' => (int) (self::total($points, $key) ?? 0),
                'segments' => self::segments($points, $key, $max),
            ];
        }

        return [
            'width' => self::WIDTH,
            'height' => self::HEIGHT,
            'max' => $max,
            'lines' => $lines,
            'omitted' => $omitted,
            'first_date' => $points[0]['date'] ?? null,
            'last_date' => $points === [] ? null : end($points)['date'],
            'empty' => $lines === [] || $max === 0,
        ];
    }

    /**
     * Get a metric's sum, or null when it was never collected.
     */
    private static function total(array $points, string $key): ?int
    {
        $total = null;

        foreach ($points as $point) {
            $value = $point['values'][$key] ?? null;

            if (is_int($value) || is_float($value)) {
                $total = ($total ?? 0) + (int) $value;
            }
        }

        return $total;
    }

    /**
     * Get one path per unbroken run of days, so gaps stay visible.
     *
     * @param  list<array{date: string, posts: int, values: array<string, int|null>|null}>  $points
     * @return list<string>
     */
    private static function segments(array $points, string $key, int $max): array
    {
        $count = count($points);

        if ($count === 0 || $max === 0) {
            return [];
        }

        $innerWidth = self::WIDTH - self::PADDING_X * 2;
        $innerHeight = self::HEIGHT - self::PADDING_Y * 2;
        $step = $count > 1 ? $innerWidth / ($count - 1) : 0;

        $segments = [];
        $current = [];

        foreach ($points as $index => $point) {
            $value = $point['values'][$key] ?? null;

            if (! is_int($value) && ! is_float($value)) {
                if (count($current) > 1) {
                    $segments[] = self::path($current);
                }

                $current = [];

                continue;
            }

            $current[] = [
                round(self::PADDING_X + $step * $index, 2),
                round(self::PADDING_Y + $innerHeight - ($value / $max) * $innerHeight, 2),
            ];
        }

        if (count($current) > 1) {
            $segments[] = self::path($current);
        }

        return $segments;
    }

    /**
     * @param  list<array{0: float, 1: float}>  $coordinates
     */
    private static function path(array $coordinates): string
    {
        $commands = [];

        foreach ($coordinates as $index => [$x, $y]) {
            $commands[] = sprintf('%s%s %s', $index === 0 ? 'M' : 'L', $x, $y);
        }

        return implode(' ', $commands);
    }
}
