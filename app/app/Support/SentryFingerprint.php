<?php

namespace App\Support;

use Illuminate\Http\Client\RequestException;
use Sentry\Event;
use Sentry\EventHint;

/**
 * Removes credentials from Sentry events before they are grouped.
 */
class SentryFingerprint
{
    /**
     * The query parameters that hold a credential.
     *
     * Only `key=value` matches, so the `"code": 10` in a response is kept.
     */
    private const SECRET_PARAMS = [
        'access_token',
        'input_token',
        'fb_exchange_token',
        'refresh_token',
        'client_secret',
        'code',
    ];

    public static function beforeSend(Event $event, ?EventHint $hint): Event
    {
        self::redact($event);

        return self::fingerprint($event, $hint);
    }

    /**
     * Transactions skip before_send, but carry the URL too.
     */
    public static function beforeSendTransaction(Event $event, ?EventHint $hint): Event
    {
        self::redact($event);

        return $event;
    }

    /**
     * Remove credentials from every text on the event.
     *
     * Breadcrumbs can't be changed, and the SDK already filters their URLs.
     */
    private static function redact(Event $event): void
    {
        $exceptions = $event->getExceptions();

        foreach ($exceptions as $exception) {
            $exception->setValue(self::scrub($exception->getValue()));
        }

        $event->setExceptions($exceptions);

        /**
         * Some links hold their credential in the path, so clean the URL too.
         */
        $request = $event->getRequest();

        if (isset($request['url']) && is_string($request['url'])) {
            $request['url'] = self::scrub($request['url']);
            $event->setRequest($request);
        }

        $message = $event->getMessage();

        if ($message === null) {
            return;
        }

        $formatted = $event->getMessageFormatted();

        $event->setMessage(
            self::scrub($message),
            array_map(fn ($param) => is_string($param) ? self::scrub($param) : $param, $event->getMessageParams()),
            $formatted === null ? null : self::scrub($formatted),
        );
    }

    /**
     * Only the value is removed, so the message still shows which call failed.
     */
    private static function scrub(string $value): string
    {
        $pattern = '/\b('.implode('|', self::SECRET_PARAMS).')=[^&\s"\'<>]*/i';
        $value = (string) preg_replace($pattern, '$1=[redacted]', $value);

        // A password reset link holds its token in the path and the address in
        // the query.
        $value = (string) preg_replace('#/reset-password/[^\s"\'<>]+#', '/reset-password/[token]', $value);

        // These tokens are in the path, not the query.
        return (string) preg_replace('#/(connect|approve|oauth/import)/(?!done\b)[^/?\s"\'<>]+#', '/$1/[token]', $value);
    }

    private static function fingerprint(Event $event, ?EventHint $hint): Event
    {
        $exception = $hint?->exception;

        if (! $exception instanceof RequestException) {
            return $event;
        }

        $response = $exception->response;
        $parts = ['{{ default }}', 'http-'.$response->status()];

        $code = $response->json('error.code')      // Meta Graph, TikTok user endpoints
            ?? $response->json('code')             // LinkedIn string codes
            ?? $response->json('serviceErrorCode') // LinkedIn numeric codes
            ?? $response->json('error');           // TikTok/OAuth token endpoints

        if (is_scalar($code)) {
            $parts[] = (string) $code;
        }

        $event->setFingerprint($parts);

        return $event;
    }
}
