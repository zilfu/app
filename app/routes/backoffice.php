<?php

use App\Http\Controllers\Backoffice\FlagController;
use App\Http\Controllers\Backoffice\OrganizationController;
use App\Http\Controllers\Backoffice\PlatformController;
use App\Http\Controllers\Backoffice\PostController;
use App\Http\Controllers\Backoffice\SpaceController;
use App\Http\Controllers\Backoffice\UserController;
use App\Http\Controllers\Backoffice\WebhookHealthController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'admin'])->prefix('backoffice')->group(function () {
    Route::get('/', fn () => redirect()->route('backoffice.users'))->name('backoffice');
    // The old address of the organizations, which are now part of the users.
    Route::get('/organizations', fn () => redirect()->route('backoffice.users'))->name('backoffice.organizations');
    Route::get('/organizations/{organization}', [OrganizationController::class, 'show'])->whereNumber('organization')->name('backoffice.organizations.show');
    Route::get('/users', [UserController::class, 'index'])->name('backoffice.users');
    Route::get('/users/{user}', [UserController::class, 'show'])->whereNumber('user')->name('backoffice.users.show');
    Route::get('/spaces/{space}', [SpaceController::class, 'show'])->whereNumber('space')->name('backoffice.spaces.show');
    Route::get('/posts', [PostController::class, 'index'])->name('backoffice.posts');
    Route::post('/users/{user}/impersonate', [UserController::class, 'impersonate'])->whereNumber('user')->name('backoffice.impersonate');
    Route::post('/spaces/{space}/fetch-analytics', [SpaceController::class, 'fetchAnalytics'])->whereNumber('space')->name('backoffice.spaces.fetch-analytics');
    Route::post('/users/{user}/gift', [UserController::class, 'gift'])->whereNumber('user')->middleware('billing')->name('backoffice.users.gift');
    Route::delete('/users', [UserController::class, 'destroyMany'])->name('backoffice.users.destroy-many');
    Route::delete('/users/{user}', [UserController::class, 'destroy'])->whereNumber('user')->name('backoffice.users.destroy');
    Route::get('/webhooks', [WebhookHealthController::class, 'index'])->name('backoffice.webhooks');
    Route::get('/flags', [FlagController::class, 'index'])->name('backoffice.flags');
    Route::post('/flags/{flag}', [FlagController::class, 'update'])->name('backoffice.flags.update');
    Route::get('/platforms', [PlatformController::class, 'index'])->name('backoffice.platforms');
    Route::post('/platforms/{platform}', [PlatformController::class, 'update'])->name('backoffice.platforms.update');
    Route::post('/users/{user}/flags/{flag}', [FlagController::class, 'updateForUser'])->whereNumber('user')->name('backoffice.users.flags.update');
    Route::post('/users/{user}/platforms/{platform}', [PlatformController::class, 'updateForUser'])->whereNumber('user')->name('backoffice.users.platforms.update');
});

Route::middleware('auth')->post('/backoffice/impersonate/stop', [UserController::class, 'stopImpersonate'])->name('backoffice.impersonate.stop');
