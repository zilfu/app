<?php

namespace App\Services\Bluesky;

use App\Support\GraphemeCounter;
use Illuminate\Support\Str;

/**
 * Finds the links, mentions and hashtags in a post.
 *
 * Bluesky shows a text as it is and links nothing by itself, so each of these
 * is sent along with where it starts and ends, in bytes. The patterns are the
 * ones of Bluesky's own app.
 *
 * @see https://github.com/bluesky-social/atproto/blob/main/packages/api/src/rich-text/detection.ts
 */
class RichText
{
    private const LINK = '#(?:^|\s|\()(https?://\S+)#ium';

    private const MENTION = '/(?:^|\s|\()(@([a-zA-Z0-9.-]+))\b/u';

    private const HANDLE = '/^([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/';

    /**
     * A hashtag needs a character that isn't a digit or punctuation, and ends
     * at a space, visible or not.
     */
    private const TAG = '/(?:^|\s)([#＃](?!\x{FE0F})([^\s\x{AD}\x{2060}\x{200A}-\x{200D}\x{20E2}]*[^\d\s\p{P}\x{AD}\x{2060}\x{200A}-\x{200D}\x{20E2}][^\s\x{AD}\x{2060}\x{200A}-\x{200D}\x{20E2}]*))/u';

    private const MAX_TAG_LENGTH = 64;

    public function __construct(private readonly IdentityResolver $identities) {}

    /**
     * @return list<array{index: array{byteStart: int, byteEnd: int}, features: list<array<string, string>>}>
     */
    public function facets(string $text): array
    {
        $facets = [...$this->links($text), ...$this->mentions($text), ...$this->tags($text)];

        usort($facets, fn (array $a, array $b): int => $a['index']['byteStart'] <=> $b['index']['byteStart']);

        return $facets;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function links(string $text): array
    {
        preg_match_all(self::LINK, $text, $matches, PREG_OFFSET_CAPTURE);

        return array_map(function (array $match): array {
            [$url, $start] = $match;

            /**
             * Drop what ends the sentence rather than the URL.
             */
            $url = preg_replace('/[.,;:!?]$/', '', $url);

            if (str_ends_with($url, ')') && ! str_contains($url, '(')) {
                $url = substr($url, 0, -1);
            }

            return $this->facet($start, $url, ['$type' => 'app.bsky.richtext.facet#link', 'uri' => $url]);
        }, $matches[1]);
    }

    /**
     * A username that nobody has stays plain text, and so does one that can't
     * be looked up right now, because the post still reads well without it.
     *
     * @return list<array<string, mixed>>
     */
    private function mentions(string $text): array
    {
        preg_match_all(self::MENTION, $text, $matches, PREG_OFFSET_CAPTURE);

        $facets = [];
        $dids = [];

        foreach ($matches[1] as $index => [$mention, $start]) {
            $handle = Str::lower($matches[2][$index][0]);

            if (preg_match(self::HANDLE, $handle) !== 1) {
                continue;
            }

            $dids[$handle] ??= rescue(fn (): ?string => $this->identities->didOf($handle), report: false) ?? '';

            if ($dids[$handle] !== '') {
                $facets[] = $this->facet($start, $mention, ['$type' => 'app.bsky.richtext.facet#mention', 'did' => $dids[$handle]]);
            }
        }

        return $facets;
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function tags(string $text): array
    {
        preg_match_all(self::TAG, $text, $matches, PREG_OFFSET_CAPTURE);

        $facets = [];

        foreach ($matches[1] as [$tag, $start]) {
            $tag = preg_replace('/\p{P}+$/u', '', $tag);
            $name = mb_substr($tag, 1);

            if ($name !== '' && GraphemeCounter::count($name) <= self::MAX_TAG_LENGTH) {
                $facets[] = $this->facet($start, $tag, ['$type' => 'app.bsky.richtext.facet#tag', 'tag' => $name]);
            }
        }

        return $facets;
    }

    /**
     * @param  array<string, string>  $feature
     * @return array{index: array{byteStart: int, byteEnd: int}, features: list<array<string, string>>}
     */
    private function facet(int $start, string $match, array $feature): array
    {
        return [
            'index' => ['byteStart' => $start, 'byteEnd' => $start + strlen($match)],
            'features' => [$feature],
        ];
    }
}
