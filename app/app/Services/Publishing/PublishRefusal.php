<?php

namespace App\Services\Publishing;

use App\Exceptions\PublishRefusedException;
use App\Models\Account;
use App\Services\Concerns\DetectsMetaTokenRevocation;
use Illuminate\Http\Client\RequestException;

class PublishRefusal
{
    use DetectsMetaTokenRevocation;

    /**
     * The statuses that retrying can't change.
     *
     * 400 is left out, because Meta uses it for media it is still processing.
     */
    private const PERMANENT = [401, 403];

    /**
     * Meta's error subcode for an image outside Instagram's accepted aspect
     * ratios.
     */
    private const META_ASPECT_RATIO = 2207009;

    /**
     * Google's reasons that share a 403 with real refusals but clear on their
     * own.
     *
     * @var list<string>
     */
    private const TRANSIENT_REASONS = [
        'rateLimitExceeded',
        'userRateLimitExceeded',
        'backendError',
    ];

    /**
     * Google's reasons for a spent daily quota, which no retry on the same day
     * can change.
     *
     * @var list<string>
     */
    private const QUOTA_REASONS = [
        'quotaExceeded',
        'dailyLimitExceeded',
    ];

    /**
     * Turn a failed publish request into a refusal, or null when it is worth
     * retrying.
     */
    public function from(RequestException $e, Account $account): ?PublishRefusedException
    {
        $status = $e->response->status();
        $problemType = $this->problemType($e);

        if ($account->social === 'x' && $problemType === 'usage-capped') {
            return new PublishRefusedException(
                message: $this->xForbiddenMessage("@{$account->handler}", $problemType),
                status: $status,
                responseBody: $e->response->body(),
                previous: $e,
            );
        }

        /**
         * A 400, but permanent: the same file would fail the same rule again.
         */
        if ($this->metaSubcode($e) === self::META_ASPECT_RATIO) {
            return new PublishRefusedException(
                message: $this->aspectMessage($account),
                status: $status,
                responseBody: $e->response->body(),
                previous: $e,
            );
        }

        /**
         * Meta answers a revoked token with a 400, not a 401.
         */
        if ($this->isTokenRevoked($e)) {
            return new PublishRefusedException(
                message: $this->message(401, $account, $problemType),
                status: $status,
                responseBody: $e->response->body(),
                previous: $e,
            );
        }

        if (! in_array($status, self::PERMANENT, true)) {
            return null;
        }

        // This is TikTok's 24-hour limit for the whole app, not a problem with
        // the account.
        if ($account->social === 'tiktok' && $status === 403
            && $e->response->json('error.code') === 'reached_active_user_cap') {
            return new PublishRefusedException(
                message: "TikTok has reached its daily limit on the number of accounts that can publish through Zilfu, so this post for @{$account->handler} could not go out. Reconnecting will not help. Try scheduling the post again later, or publish it directly in TikTok.",
                status: $status,
                responseBody: $e->response->body(),
                previous: $e,
            );
        }

        $reason = $this->reason($e);

        if (in_array($reason, self::TRANSIENT_REASONS, true)) {
            return null;
        }

        return new PublishRefusedException(
            message: in_array($reason, self::QUOTA_REASONS, true)
                ? $this->quotaMessage($account)
                : $this->message($status, $account, $problemType),
            status: $status,
            responseBody: $e->response->body(),
            previous: $e,
        );
    }

    /**
     * The quota belongs to the app, so don't suggest reconnecting or upgrading.
     */
    private function quotaMessage(Account $account): string
    {
        $platform = $this->platformName($account->social);

        return "{$platform} has reached its daily upload allowance for Zilfu, so this post could not go out. Nothing is wrong with @{$account->handler} — schedule the post again tomorrow.";
    }

    private function aspectMessage(Account $account): string
    {
        $platform = $this->platformName($account->social);
        $bounds = (array) config("media.publish_image.{$account->social}", []);

        if ($bounds === []) {
            return "{$platform} refused this post's image because of its aspect ratio. Crop it to a shape {$platform} accepts, then schedule the post again.";
        }

        return sprintf(
            "%s refused this post's image because of its aspect ratio: it takes between %s:1 and %s:1. Crop it and schedule the post again.",
            $platform,
            rtrim(rtrim(number_format((float) $bounds['min_aspect'], 2), '0'), '.'),
            rtrim(rtrim(number_format((float) $bounds['max_aspect'], 2), '0'), '.'),
        );
    }

    private function metaSubcode(RequestException $e): ?int
    {
        $subcode = $e->response->json('error.error_subcode');

        return is_int($subcode) ? $subcode : null;
    }

    /**
     * Say what happened to the account instead of showing the raw response.
     *
     * A 403 is worded carefully, because it can also be a limit on the app that
     * reconnecting won't fix.
     */
    private function message(int $status, Account $account, ?string $problemType): string
    {
        $platform = $this->platformName($account->social);
        $handle = "@{$account->handler}";

        if ($account->social === 'x' && $status === 403) {
            return $this->xForbiddenMessage($handle, $problemType);
        }

        return match ($status) {
            401 => "{$platform} no longer accepts the connection for {$handle}. Reconnect the account, then schedule this post again.",
            default => "{$platform} refused to publish this post for {$handle}. Reconnect the account to refresh its permissions — if it still refuses, {$platform} has restricted what can be posted from here.",
        };
    }

    /**
     * X accepted the token before answering 403, so reconnecting can't help.
     * The problem type, when sent, tells the causes apart.
     */
    private function xForbiddenMessage(string $handle, ?string $problemType): string
    {
        return match ($problemType) {
            'client-forbidden' => "X accepted the connection for {$handle}, but Zilfu's X app does not have access to publish posts. Reconnecting will not help — check the app's API access in the X Developer Console.",
            'usage-capped' => "X accepted the connection for {$handle}, but the X API usage cap has been reached. Reconnecting will not help — add API credits or raise the spending limit in the X Developer Console, then retry.",
            default => "X accepted the connection for {$handle}, but did not permit Zilfu to publish this post. Reconnecting again will not help — check the project's API credits and app access in the X Developer Console, then check whether X has restricted the account or this post.",
        };
    }

    /**
     * Get the reason from Google's error format, or null for other platforms.
     */
    private function reason(RequestException $e): ?string
    {
        $body = $e->response->json();

        return is_array($body) ? ($body['error']['errors'][0]['reason'] ?? null) : null;
    }

    /**
     * Get the last segment of X's problem URI, which is the same across its
     * domains.
     */
    private function problemType(RequestException $e): ?string
    {
        $body = $e->response->json();
        $type = is_array($body) ? ($body['type'] ?? null) : null;

        if (! is_string($type) || $type === '' || $type === 'about:blank') {
            return null;
        }

        $path = parse_url($type, PHP_URL_PATH);

        return is_string($path) ? basename($path) : null;
    }

    private function platformName(string $social): string
    {
        /** @var array<string, string> $names */
        $names = config('oauth.platform_names', []);

        return $names[$social] ?? ucfirst($social);
    }
}
