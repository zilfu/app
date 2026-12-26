<?php

use App\Http\Controllers\Api\HealthController;
use App\Http\Controllers\Landing\PricingController;
use App\Http\Middleware\RecordUserActivity;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class)->name('api.health');
Route::get('/pricing', PricingController::class)->name('api.pricing');

/**
 * The shared routes for API clients.
 *
 * These must not use the `web` group, because its CSRF check would refuse every
 * write.
 */
Route::middleware(['auth:sanctum', 'throttle:api', RecordUserActivity::class, 'plan'])->name('api.')->group(function () {
    require __DIR__.'/shared.php';
});
