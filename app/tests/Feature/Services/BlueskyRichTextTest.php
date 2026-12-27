<?php

use App\Services\Bluesky\RichText;
use Illuminate\Support\Facades\Http;

/**
 * Get each marked part of the text with what it points to.
 *
 * @return list<array{0: string, 1: string}>
 */
function blueskyMarks(string $text): array
{
    return array_map(function (array $facet) use ($text): array {
        ['byteStart' => $start, 'byteEnd' => $end] = $facet['index'];
        $feature = $facet['features'][0];

        return [substr($text, $start, $end - $start), $feature['uri'] ?? $feature['did'] ?? $feature['tag']];
    }, app(RichText::class)->facets($text));
}

beforeEach(function () {
    Http::fake([
        'public.api.bsky.app/xrpc/com.atproto.identity.resolveHandle?handle=acme.example.com' => Http::response(['did' => 'did:plc:acme']),
        'public.api.bsky.app/xrpc/com.atproto.identity.resolveHandle?handle=down.example.com' => Http::response('down', 503),
        'public.api.bsky.app/*' => Http::response(['error' => 'InvalidRequest'], 400),
    ]);
});

it('marks what Bluesky itself would', function (string $text, array $marks) {
    expect(blueskyMarks($text))->toBe($marks);
})->with([
    'nothing' => ['Bread, 100% rye & 2 left', []],
    'a link after emoji and accents' => ['Olá 👨‍👩‍👧 https://example.com/a?b=c#d', [['https://example.com/a?b=c#d', 'https://example.com/a?b=c#d']]],
    'a link that ends a sentence' => ['See https://example.com.', [['https://example.com', 'https://example.com']]],
    'a link in brackets' => ['Menu (https://example.com/menu) is up', [['https://example.com/menu', 'https://example.com/menu']]],
    'a link with brackets' => ['https://example.com/rye_(bread)', [['https://example.com/rye_(bread)', 'https://example.com/rye_(bread)']]],
    'a mention' => ['Thanks @Acme.example.com!', [['@Acme.example.com', 'did:plc:acme']]],
    'a username nobody has' => ['Thanks @nobody.example.com', []],
    'a username that cannot be looked up' => ['Thanks @down.example.com', []],
    'a name that is no username' => ['Thanks @acme', []],
    'an email address' => ['hi@acme.example.com', []],
    'hashtags' => ["#Bread and #café, #día\n#パン!", [['#Bread', 'Bread'], ['#café', 'café'], ['#día', 'día'], ['#パン', 'パン']]],
    'a hashtag that is only a number' => ['We are #1', []],
    'a hashtag with a number' => ['Day #100days', [['#100days', '100days']]],
    'a hashtag inside a word' => ['bread#rye', []],
    'a hashtag that is too long' => ['#'.str_repeat('a', 65), []],
    'all of them, in order' => ['#a1 https://example.com @acme.example.com', [['#a1', 'a1'], ['https://example.com', 'https://example.com'], ['@acme.example.com', 'did:plc:acme']]],
]);
