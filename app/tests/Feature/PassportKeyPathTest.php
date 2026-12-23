<?php

use App\Providers\AppServiceProvider;
use Laravel\Passport\Passport;

afterEach(function () {
    Passport::$keyPath = null;
});

it('reads the signing keys from storage unless a folder is set', function () {
    expect(Passport::keyPath('oauth-private.key'))->toBe(storage_path('oauth-private.key'));

    config(['passport.key_path' => '/keys']);
    (new AppServiceProvider(app()))->boot();

    expect(Passport::keyPath('oauth-private.key'))->toBe('/keys/oauth-private.key')
        ->and(config('passport.guard'))->toBe('web');
});
