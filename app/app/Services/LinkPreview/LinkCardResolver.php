<?php

namespace App\Services\LinkPreview;

use Throwable;

/**
 * Builds the link card for a post's text at publish time.
 */
class LinkCardResolver
{
    public function __construct(private readonly LinkPreviewFetcher $fetcher) {}

    /**
     * Get the card, or null for any failure, so the post still goes out as
     * plain text.
     *
     * @return array{url: string, title: ?string, description: ?string, image: ?string, site_name: ?string}|null
     */
    public function resolve(string $content): ?array
    {
        $url = $this->firstUrl($content);

        if ($url === null) {
            return null;
        }

        try {
            return $this->fetcher->fetch($url);
        } catch (Throwable) {
            return null;
        }
    }

    /**
     * Get the first URL in the text, which is the one platforms preview.
     *
     * Mirrors `firstUrl()` in the composer's link-preview.ts, so both show the
     * same card.
     */
    public function firstUrl(string $content): ?string
    {
        if (preg_match('#https?://[^\s<>"\']+#i', $content, $matches) !== 1) {
            return null;
        }

        /**
         * Drop the punctuation that ends the sentence rather than the URL.
         */
        $url = (string) preg_replace('/[.,;:!?)\]}\'"]+$/', '', $matches[0]);

        return $url !== '' ? $url : null;
    }
}
