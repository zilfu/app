<?php

namespace App\Services\Publishing\Drivers;

use App\Contracts\PublishDriver;
use App\Enums\MediaType;
use App\Exceptions\PostUnpublishableException;
use App\Models\Account;
use App\Rules\GoogleBusinessPostShape;
use App\Services\Publishing\Drivers\Concerns\WithoutReplies;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Sleep;
use Throwable;

/**
 * Publishes an update to a Google Business Profile, with one image and a button.
 *
 * Events and offers are other kinds of posts, which Zilfu doesn't create.
 */
class GoogleBusinessPublishDriver implements PublishDriver
{
    use WithoutReplies;

    private const API_URL = 'https://mybusiness.googleapis.com/v4';

    /**
     * How long Google gets to answer, in seconds, while it may be fetching the
     * image. Giving up early would make the retry post it twice.
     */
    private const TIMEOUT = 120;

    /**
     * How often to ask whether Google accepted the post, and the seconds in
     * between.
     */
    private const REVIEW_CHECKS = 10;

    private const REVIEW_INTERVAL = 3;

    public function publish(Account $account, array $payload, ?string $replyToId = null): array
    {
        $metadata = $payload['metadata'] ?? [];
        $media = $payload['media'];

        /**
         * This backs up the checks made when saving, for posts edited into an
         * impossible state.
         */
        $problems = GoogleBusinessPostShape::problems(
            $metadata,
            $media->map(fn ($item): string => $item->type->value)->all(),
            $replyToId !== null,
        );

        if ($problems !== []) {
            throw new PostUnpublishableException(reset($problems));
        }

        $session = json_decode((string) $account->session, true);
        $token = $session['access_token'] ?? null;
        $owner = $session['account'] ?? null;

        if (blank($token) || blank($owner)) {
            throw new PostUnpublishableException('This Google Business Profile has no usable connection. Reconnect it and try again.');
        }

        $image = $media->firstWhere('type', MediaType::Image);
        $button = $metadata['call_to_action'] ?? null;

        $body = [
            'topicType' => 'STANDARD',
            'summary' => $payload['content'],
        ];

        if ($image !== null) {
            $body['media'] = [['mediaFormat' => 'PHOTO', 'sourceUrl' => $image->url]];
        }

        if (filled($button)) {
            $body['callToAction'] = $button === 'CALL'
                ? ['actionType' => $button]
                : ['actionType' => $button, 'url' => $metadata['link']];
        }

        try {
            $post = Http::withToken($token)
                ->timeout(self::TIMEOUT)
                ->post(self::API_URL."/{$owner}/{$account->sid}/localPosts", $body)
                ->throw()
                ->json();
        } catch (RequestException $e) {
            throw $this->refusal($e) ?? $e;
        }

        $post = $this->afterReview($token, $post);

        if (($post['state'] ?? null) === 'REJECTED') {
            throw new PostUnpublishableException("Google rejected this post because it breaks its content policy. Change the text or the image, then schedule it again. Google's rules: https://support.google.com/business/answer/7213077");
        }

        return [
            'id' => $post['name'],
            'permalink' => $post['searchUrl'] ?? null,
        ];
    }

    /**
     * Wait a moment for Google's review, which usually decides at once.
     *
     * The post exists by now, so nothing here may throw: a retry would create it
     * again. One still in review counts as published.
     *
     * @param  array<string, mixed>  $post
     * @return array<string, mixed>
     */
    private function afterReview(string $token, array $post): array
    {
        for ($check = 0; $check < self::REVIEW_CHECKS && ($post['state'] ?? null) === 'PROCESSING'; $check++) {
            Sleep::for(self::REVIEW_INTERVAL)->seconds();

            try {
                $post = Http::withToken($token)
                    ->timeout(10)
                    ->get(self::API_URL."/{$post['name']}")
                    ->throw()
                    ->json();
            } catch (Throwable) {
                break;
            }
        }

        return $post;
    }

    /**
     * Get why Google can't publish this post, or null when that isn't about the
     * post itself.
     */
    private function refusal(RequestException $e): ?PostUnpublishableException
    {
        if ($e->response->status() === 404) {
            return new PostUnpublishableException('Google cannot find this Business Profile, or the connected Google account no longer manages it. Reconnect it, then schedule this post again.');
        }

        if ($e->response->status() !== 400) {
            return null;
        }

        /**
         * The general message is only "Request contains an invalid argument",
         * and the details name the cause.
         */
        $reasons = collect($e->response->json('error.details'))
            ->flatMap(fn ($detail): array => $detail['errorDetails'] ?? [])
            ->pluck('message')
            ->filter()
            ->unique();

        $reason = $reasons->isEmpty() ? $e->response->json('error.message') : $reasons->implode(' ');

        return new PostUnpublishableException('Google refused this post'.(filled($reason) ? ": {$reason}" : '.'));
    }
}
