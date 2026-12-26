<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use League\OAuth2\Server\Exception\OAuthServerException;
use Sentry\Laravel\Integration;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->web(append: [
            \App\Http\Middleware\RedirectSettingsPanelLinks::class,
            \App\Http\Middleware\HandleInertiaRequests::class,
            \App\Http\Middleware\RecordUserActivity::class,
            \App\Http\Middleware\ForgetRefusedAdAttribution::class,
        ]);

        $middleware->replace(
            \Illuminate\Http\Middleware\ValidatePostSize::class,
            \App\Http\Middleware\ValidatePostSize::class,
        );

        $middleware->statefulApi();

        $middleware->encryptCookies(except: ['space_id', \App\Support\CookieConsent::name(), '_fbp', '_fbc']);

        // The digest's unsubscribe is posted by mail clients (RFC 8058), which
        // carry no session; its signed URL stands in for the token.
        $middleware->validateCsrfTokens(except: ['stripe/webhook', 'webhooks/*', 'cli/token', 'digest/unsubscribe/*']);

        $middleware->alias([
            'space' => \App\Http\Middleware\ResolveCurrentSpace::class,
            'admin' => \App\Http\Middleware\EnsureAdmin::class,
            'writer' => \App\Http\Middleware\EnsureWriter::class,
            'plan' => \App\Http\Middleware\EnsurePlanAccess::class,
            'billing' => \App\Http\Middleware\EnsureBillingEnabled::class,
        ]);

        $middleware->redirectGuestsTo('/signin');
        $middleware->redirectUsersTo('/dashboard');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        Integration::handles($exceptions);

        // Passport reports every bearer token it rejects before answering 401.
        // A client stuck on a bad token retries all day, so only failures on
        // our side (5xx) are worth an error report.
        $exceptions->dontReportWhen(function (Throwable $e): bool {
            return $e instanceof OAuthServerException && $e->getHttpStatusCode() < 500;
        });
    })->create();
