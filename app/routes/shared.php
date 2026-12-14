<?php

use App\Http\Controllers\Api\AccountController;
use App\Http\Controllers\Api\AnalyticsController;
use App\Http\Controllers\Api\ApiTokenController;
use App\Http\Controllers\Api\BioBlockController;
use App\Http\Controllers\Api\BioPageEditorController;
use App\Http\Controllers\Api\MediaController;
use App\Http\Controllers\Api\OrganizationInvitationController;
use App\Http\Controllers\Api\OrganizationMemberController;
use App\Http\Controllers\Api\PostController;
use App\Http\Controllers\Api\QueueController;
use App\Http\Controllers\Api\ScheduledCommentController;
use App\Http\Controllers\Api\SessionController;
use App\Http\Controllers\Api\SlotController;
use App\Http\Controllers\Api\SpaceController;
use App\Http\Controllers\Api\SubscriptionController;
use App\Http\Controllers\Api\WebhookController;
use Illuminate\Support\Facades\Route;

Route::get('/spaces', [SpaceController::class, 'index'])->name('spaces.index');
Route::get('/spaces/{space}', [SpaceController::class, 'show'])->whereNumber('space')->name('spaces.show');
Route::post('/spaces', [SpaceController::class, 'store'])->name('spaces.store');
Route::put('/spaces/{space}', [SpaceController::class, 'update'])->whereNumber('space')->name('spaces.update');
Route::delete('/spaces/{space}', [SpaceController::class, 'destroy'])->whereNumber('space')->name('spaces.destroy');

Route::middleware('writer')->group(function () {
    Route::get('/spaces/{space}/slots', [SlotController::class, 'index'])->whereNumber('space')->name('slots.index');
    Route::post('/spaces/{space}/slots', [SlotController::class, 'store'])->whereNumber('space')->name('slots.store');
    Route::delete('/spaces/{space}/slots/{slot}', [SlotController::class, 'destroy'])->whereNumber(['space', 'slot'])->name('slots.destroy');

    Route::get('/spaces/{space}/queue', QueueController::class)->whereNumber('space')->name('queue.index');

    Route::get('/spaces/{space}/accounts', [AccountController::class, 'index'])->whereNumber('space')->name('accounts.index');
    Route::get('/spaces/{space}/accounts/{account}/boards', [AccountController::class, 'boards'])->whereNumber(['space', 'account'])->name('accounts.boards');
    Route::patch('/spaces/{space}/accounts/{account}', [AccountController::class, 'update'])->whereNumber(['space', 'account'])->name('accounts.update');
    Route::delete('/spaces/{space}/accounts/{account}', [AccountController::class, 'destroy'])->whereNumber(['space', 'account'])->name('accounts.destroy');

    Route::get('/spaces/{space}/media', [MediaController::class, 'index'])->whereNumber('space')->name('media.index');
    Route::post('/spaces/{space}/media', [MediaController::class, 'store'])->whereNumber('space')->name('media.store');
    Route::delete('/spaces/{space}/media/{media}', [MediaController::class, 'destroy'])->whereNumber(['space', 'media'])->name('media.destroy');
});

Route::get('/spaces/{space}/posts', [PostController::class, 'index'])->whereNumber('space')->name('posts.index');
Route::post('/spaces/{space}/posts', [PostController::class, 'store'])->whereNumber('space')->middleware('throttle:publish')->name('posts.store');
Route::get('/spaces/{space}/posts/{post}', [PostController::class, 'show'])->whereNumber(['space', 'post'])->name('posts.show');
Route::put('/spaces/{space}/posts/{post}', [PostController::class, 'update'])->whereNumber(['space', 'post'])->middleware('throttle:publish')->name('posts.update');
Route::delete('/spaces/{space}/posts/{post}', [PostController::class, 'destroy'])->whereNumber(['space', 'post'])->name('posts.destroy');
Route::post('/spaces/{space}/posts/{post}/retry', [PostController::class, 'retry'])->whereNumber(['space', 'post'])->middleware('throttle:publish')->name('posts.retry');

/**
 * Analytics is a read surface: read-only members can view it, so these stay
 * outside the `writer` group alongside posts.index.
 */
Route::get('/spaces/{space}/analytics', [AnalyticsController::class, 'index'])->whereNumber('space')->name('analytics.index');
Route::get('/spaces/{space}/accounts/{account}/analytics', [AnalyticsController::class, 'show'])->whereNumber(['space', 'account'])->name('analytics.show');
Route::get('/spaces/{space}/accounts/{account}/analytics/posts', [AnalyticsController::class, 'posts'])->whereNumber(['space', 'account'])->name('analytics.posts');

Route::post('/spaces/{space}/posts/{post}/comment', [ScheduledCommentController::class, 'store'])->whereNumber(['space', 'post'])->middleware('throttle:publish')->name('posts.comment.store');
Route::put('/spaces/{space}/comments/{scheduledComment}', [ScheduledCommentController::class, 'update'])->whereNumber(['space', 'scheduledComment'])->name('comments.update');
Route::delete('/spaces/{space}/comments/{scheduledComment}', [ScheduledCommentController::class, 'destroy'])->whereNumber(['space', 'scheduledComment'])->name('comments.destroy');

Route::post('/media/sign', [MediaController::class, 'sign'])->name('media.sign');

/**
 * Minting and revoking live here; revealing and rotating deliberately do not.
 *
 * This file is mounted twice — once behind the session for Inertia, once behind
 * `auth:sanctum` for token clients — and every token is minted with `['*']`.
 * A reveal route on the token mount would therefore let any bearer token trade
 * itself for the account's key in full, and any leaked narrow token would
 * escalate to the credential `destroy()` refuses to delete. Both routes are
 * web-only, in web.php, where a browser session is the only way in.
 */
Route::post('/api-tokens', [ApiTokenController::class, 'store'])->name('api-tokens.store');
Route::delete('/api-tokens/{token}', [ApiTokenController::class, 'destroy'])->name('api-tokens.destroy');

Route::get('/session', SessionController::class)->name('session.show');

Route::middleware('writer')->group(function () {
    Route::get('/spaces/{space}/webhooks', [WebhookController::class, 'index'])->whereNumber('space')->name('webhooks.index');
    Route::post('/spaces/{space}/webhooks', [WebhookController::class, 'store'])->whereNumber('space')->name('webhooks.store');
    Route::put('/spaces/{space}/webhooks/{webhook}', [WebhookController::class, 'update'])->whereNumber(['space', 'webhook'])->name('webhooks.update');
    Route::post('/spaces/{space}/webhooks/{webhook}/rotate', [WebhookController::class, 'rotate'])->whereNumber(['space', 'webhook'])->name('webhooks.rotate');
    Route::delete('/spaces/{space}/webhooks/{webhook}', [WebhookController::class, 'destroy'])->whereNumber(['space', 'webhook'])->name('webhooks.destroy');

    Route::get('/spaces/{space}/bio', [BioPageEditorController::class, 'show'])->whereNumber('space')->name('bio.show');
    Route::post('/spaces/{space}/bio', [BioPageEditorController::class, 'store'])->whereNumber('space')->name('bio.store');
    Route::put('/spaces/{space}/bio', [BioPageEditorController::class, 'update'])->whereNumber('space')->name('bio.update');
    Route::post('/spaces/{space}/bio/avatar', [BioPageEditorController::class, 'uploadAvatar'])->whereNumber('space')->name('bio.avatar');
    Route::post('/spaces/{space}/bio/image', [BioPageEditorController::class, 'uploadImage'])->whereNumber('space')->name('bio.image');

    Route::get('/spaces/{space}/bio/blocks', [BioBlockController::class, 'index'])->whereNumber('space')->name('bio.blocks.index');
    Route::post('/spaces/{space}/bio/blocks', [BioBlockController::class, 'store'])->whereNumber('space')->name('bio.blocks.store');
    Route::put('/spaces/{space}/bio/blocks/{block}', [BioBlockController::class, 'update'])->whereNumber(['space', 'block'])->name('bio.blocks.update');
    Route::delete('/spaces/{space}/bio/blocks/{block}', [BioBlockController::class, 'destroy'])->whereNumber(['space', 'block'])->name('bio.blocks.destroy');
    Route::post('/spaces/{space}/bio/blocks/reorder', [BioBlockController::class, 'reorder'])->whereNumber('space')->name('bio.blocks.reorder');

});

/**
 * The team is organization-wide: one membership reaches every space the
 * organization holds.
 *
 * There is deliberately no space-scoped alias. `/spaces/{space}/members` and
 * `/spaces/{space}/invitations` existed until August 2026 and were removed
 * rather than left pointing here: a client calling them believes it is granting
 * or revoking one space, and it would now be doing so for every space the
 * organization holds. A 404 says that; a silent widening does not.
 */
Route::get('/organizations/{organization}/members', [OrganizationMemberController::class, 'index'])->whereNumber('organization')->name('organizations.members.index');
Route::post('/organizations/{organization}/members/leave', [OrganizationMemberController::class, 'leave'])->whereNumber('organization')->name('organizations.members.leave');
Route::patch('/organizations/{organization}/members/{user}', [OrganizationMemberController::class, 'update'])->whereNumber(['organization', 'user'])->name('organizations.members.update');
Route::delete('/organizations/{organization}/members/{user}', [OrganizationMemberController::class, 'destroy'])->whereNumber(['organization', 'user'])->name('organizations.members.destroy');

Route::get('/organizations/{organization}/invitations', [OrganizationInvitationController::class, 'index'])->whereNumber('organization')->name('organizations.invitations.index');
Route::post('/organizations/{organization}/invitations', [OrganizationInvitationController::class, 'store'])->whereNumber('organization')->middleware('throttle:invite')->name('organizations.invitations.store');
Route::delete('/organizations/{organization}/invitations/{invitation}', [OrganizationInvitationController::class, 'destroy'])->whereNumber(['organization', 'invitation'])->name('organizations.invitations.destroy');
Route::post('/organizations/{organization}/invitations/{invitation}/resend', [OrganizationInvitationController::class, 'resend'])->whereNumber(['organization', 'invitation'])->middleware('throttle:invite-resend')->name('organizations.invitations.resend');

Route::get('/subscription', [SubscriptionController::class, 'show'])->name('subscription.show');
Route::post('/subscription/checkout', [SubscriptionController::class, 'checkout'])->middleware('billing')->name('subscription.checkout');
Route::post('/subscription/swap', [SubscriptionController::class, 'swap'])->middleware('billing')->name('subscription.swap');
Route::post('/subscription/portal', [SubscriptionController::class, 'portal'])->middleware('billing')->name('subscription.portal');
Route::post('/subscription/cancel', [SubscriptionController::class, 'cancel'])->middleware('billing')->name('subscription.cancel');
Route::post('/subscription/resume', [SubscriptionController::class, 'resume'])->middleware('billing')->name('subscription.resume');
