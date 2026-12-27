<?php

use App\Enums\BioTheme;
use App\Enums\PostStatus;
use App\Features\AssistantChat;
use App\Http\Controllers\Api\ApiTokenController;
use App\Http\Controllers\Api\SubscriptionController;
use App\Http\Controllers\Auth\CliAuthController;
use App\Http\Controllers\Auth\EmailVerificationController;
use App\Http\Controllers\Auth\GoogleAuthController;
use App\Http\Controllers\Auth\PasswordResetController;
use App\Http\Controllers\Auth\SigninController;
use App\Http\Controllers\Auth\SignoutController;
use App\Http\Controllers\Auth\SignupController;
use App\Http\Controllers\Backoffice\FlagController as BackofficeFlagController;
use App\Http\Controllers\Backoffice\OrganizationController as BackofficeOrganizationController;
use App\Http\Controllers\Backoffice\PlatformController as BackofficePlatformController;
use App\Http\Controllers\Backoffice\PostController as BackofficePostController;
use App\Http\Controllers\Backoffice\SpaceController as BackofficeSpaceController;
use App\Http\Controllers\Backoffice\UserController as BackofficeUserController;
use App\Http\Controllers\Backoffice\WebhookHealthController as BackofficeWebhookHealthController;
use App\Http\Controllers\Bio\BioPageController;
use App\Http\Controllers\InboxController;
use App\Http\Controllers\InvitationController;
use App\Http\Controllers\OAuth\AccountImportController;
use App\Http\Controllers\OAuth\ConnectLinkController;
use App\Http\Controllers\OAuth\OAuthController;
use App\Http\Controllers\Reports\PublicReportController;
use App\Http\Controllers\Web\AnalyticsAvatarController;
use App\Http\Controllers\Web\AnalyticsExportController;
use App\Http\Controllers\Web\AnalyticsPageController;
use App\Http\Controllers\Web\AppRatingController;
use App\Http\Controllers\Web\ApprovalLinkController;
use App\Http\Controllers\Web\ApprovalsPageController;
use App\Http\Controllers\Web\AssistantController;
use App\Http\Controllers\Web\CheckoutCompleteController;
use App\Http\Controllers\Web\ClientApprovalController;
use App\Http\Controllers\Web\ConnectedAssistantController;
use App\Http\Controllers\Web\DashboardController;
use App\Http\Controllers\Web\DevToolsController;
use App\Http\Controllers\Web\LinkPreviewController;
use App\Http\Controllers\Web\MediaUploadSessionController;
use App\Http\Controllers\Web\OrganizationSettingsController;
use App\Http\Controllers\Web\PaywallController;
use App\Http\Controllers\Web\PostReviewController;
use App\Http\Controllers\Web\ProductTourController;
use App\Http\Controllers\Web\ReceiveMediaController;
use App\Http\Controllers\Web\SettingsController;
use App\Http\Controllers\Web\SharedReportController;
use App\Http\Controllers\Web\WeeklyDigestUnsubscribeController;
use App\Http\Controllers\Webhooks\CommentWebhookController;
use App\Http\Resources\AccountResource;
use App\Http\Resources\BioBlockResource;
use App\Http\Resources\BioPageResource;
use App\Http\Resources\PostResource;
use App\Models\BioPage;
use App\Models\OrganizationMember;
use App\Models\Post;
use App\Services\AccountQuota;
use App\Services\PlatformStatus;
use App\Services\Registration;
use App\Support\ApiSettingsProps;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Laravel\Cashier\Http\Controllers\PaymentController;
use Laravel\Cashier\Http\Controllers\WebhookController as CashierWebhookController;
use Laravel\Pennant\Middleware\EnsureFeaturesAreActive;

Route::redirect('/', '/dashboard')->name('home');

Route::get('/status', fn (PlatformStatus $status) => inertia('status', [
    'providers' => $status->providerStatuses(),
]))->name('status');

Route::prefix(config('cashier.path'))
    ->middleware('billing')
    ->name('cashier.')
    ->group(function () {
        Route::get('payment/{id}', [PaymentController::class, 'show'])->name('payment');
        Route::post('webhook', [CashierWebhookController::class, 'handleWebhook'])->name('webhook');
    });

/**
 * Inbound Platform Webhooks (unauthenticated, signature-verified)
 */
Route::get('/webhooks/{social}', [CommentWebhookController::class, 'verify'])
    ->whereIn('social', ['threads', 'instagram', 'facebook'])->name('webhooks.comments.verify');
Route::post('/webhooks/{social}', [CommentWebhookController::class, 'handle'])
    ->whereIn('social', ['threads', 'instagram', 'facebook'])->name('webhooks.comments.handle');

/** Guest Routes */
Route::middleware('guest')->group(function () {
    Route::get('/signin', fn (Registration $registration) => inertia('auth/signin', [
        'can_sign_up' => $registration->isOpen(),
        'google_sign_in' => GoogleAuthController::isConfigured(),
    ]))->name('login');
    Route::post('/signin', SigninController::class)->middleware('throttle:signin')->name('signin');
    Route::get('/signup', fn (Registration $registration) => $registration->isOpen()
        ? inertia('auth/signup', ['google_sign_in' => GoogleAuthController::isConfigured()])
        : redirect()->route('login')->with('error', Registration::CLOSED_MESSAGE))->name('register');
    Route::post('/signup', SignupController::class)->middleware('throttle:signup')->name('signup');
    Route::get('/auth/google/redirect', [GoogleAuthController::class, 'redirect'])->middleware('throttle:oauth')->name('auth.google.redirect');
    Route::get('/auth/google/callback', [GoogleAuthController::class, 'callback'])->middleware('throttle:oauth')->name('auth.google.callback');
    Route::post('/invitations/{token}/signup', [InvitationController::class, 'signup'])->middleware('throttle:signup')->name('invitations.signup');
    Route::get('/forgot-password', fn () => inertia('auth/forgot-password'))->name('password.request');
    Route::post('/forgot-password', [PasswordResetController::class, 'send'])->middleware('throttle:password-link')->name('password.email');
});

/**
 * Signed-in visitors can open these too, because the link in the email may.
 */
Route::get('/reset-password/{token}', [PasswordResetController::class, 'edit'])->name('password.reset');
Route::post('/reset-password', [PasswordResetController::class, 'update'])->middleware('throttle:6,1,password-update')->name('password.update');

/**
 * The third argument of every `throttle:<max>,<minutes>,<name>` is required,
 * because routes without a name share one counter.
 */

/**
 * The weekly digest's unsubscribe link, which is authorized by its signature.
 */
Route::get('/digest/unsubscribe/{organization}', [WeeklyDigestUnsubscribeController::class, 'show'])->whereNumber('organization')->middleware(['signed', 'throttle:20,1,digest-unsubscribe-show'])->name('digest.unsubscribe');
Route::post('/digest/unsubscribe/{organization}', [WeeklyDigestUnsubscribeController::class, 'store'])->whereNumber('organization')->middleware(['signed', 'throttle:20,1,digest-unsubscribe-store'])->name('digest.unsubscribe.store');

/** Invitation Landing (any visitor) */
Route::get('/invitations/{token}', [InvitationController::class, 'show'])->name('invitations.show');
Route::post('/invitations/{token}/accept', [InvitationController::class, 'accept'])->middleware(['auth', 'throttle:6,1,invitation-accept'])->name('invitations.accept');

/** Auth Routes */
Route::middleware('auth')->group(function () {
    Route::post('/signout', SignoutController::class)->name('signout');
    Route::get('/email/verify', [EmailVerificationController::class, 'notice'])->name('verification.notice');
    /**
     * Not throttled, because EmailVerificationCode counts the tries.
     */
    Route::post('/email/verify', [EmailVerificationController::class, 'verifyCode'])->name('verification.code');
    Route::get('/email/verify/{id}/{hash}', [EmailVerificationController::class, 'verify'])->middleware(['signed', 'throttle:6,1,verification-verify'])->name('verification.verify');
    Route::post('/email/verification-notification', [EmailVerificationController::class, 'send'])->middleware('throttle:6,1,verification-send')->name('verification.send');
    Route::get('/paywall', [PaywallController::class, 'show'])->name('paywall');
    Route::post('/paywall/session', [PaywallController::class, 'session'])->middleware(['billing', 'throttle:20,1,paywall-session'])->name('paywall.session');
    Route::post('/paywall/trial', [PaywallController::class, 'trial'])->middleware(['billing', 'throttle:6,1,paywall-trial'])->name('paywall.trial');
    Route::post('/tour/seen', ProductTourController::class)->middleware('throttle:6,1,tour-seen')->name('tour.seen');
    Route::post('/rating', AppRatingController::class)->middleware('throttle:10,1,app-rating')->name('rating.store');
    Route::post('/dev/product-tour/reset', [DevToolsController::class, 'resetProductTour'])->name('dev.product-tour.reset');
    Route::get('/oauth/redirect', [OAuthController::class, 'redirect'])->middleware(['space', 'writer', 'throttle:oauth'])->name('oauth.redirect');
});

/**
 * The OAuth callback and page picker, which clients use without a Zilfu login.
 */
Route::get('/oauth/callback', [OAuthController::class, 'callback'])->middleware('throttle:oauth-callback')->name('oauth.callback');
Route::get('/oauth/import/{token}', [AccountImportController::class, 'show'])->middleware('throttle:oauth-import')->name('oauth.import.show');
Route::post('/oauth/import/{token}', [AccountImportController::class, 'store'])->middleware('throttle:oauth-import')->name('oauth.import.store');

/**
 * Client connect links (public; the token is the credential)
 */
Route::get('/connect/done', [ConnectLinkController::class, 'done'])->name('connect.done');
Route::get('/connect/{token}', [ConnectLinkController::class, 'show'])->middleware('throttle:connect')->name('connect.show');
Route::get('/connect/{token}/{social}', [ConnectLinkController::class, 'redirect'])->middleware('throttle:connect')->name('connect.redirect');

/**
 * Creating and revoking connect links (web only)
 */
Route::middleware(['auth', 'plan'])->group(function () {
    Route::post('/spaces/{space}/connect-links', [ConnectLinkController::class, 'store'])->whereNumber('space')->middleware('throttle:20,1,connect-links')->name('connect-links.store');
    Route::delete('/spaces/{space}/connect-links/{connectLink}', [ConnectLinkController::class, 'destroy'])->whereNumber(['space', 'connectLink'])->name('connect-links.destroy');
});

/**
 * A client's approval page. The token is the credential, so guessing it is
 * throttled.
 */
Route::middleware('throttle:approve')->group(function () {
    Route::get('/approve/{token}', [ClientApprovalController::class, 'show'])->name('approve.show');
    Route::post('/approve/{token}/reviews/{review}/approve', [ClientApprovalController::class, 'approve'])->whereNumber('review')->name('approve.approve');
    Route::post('/approve/{token}/reviews/{review}/request-changes', [ClientApprovalController::class, 'requestChanges'])->whereNumber('review')->name('approve.request-changes');
});

/** CLI Authorization (loopback browser flow) */
Route::middleware('auth')->group(function () {
    Route::get('/cli/authorize', [CliAuthController::class, 'authorize'])->name('cli.authorize');
    Route::post('/cli/authorize', [CliAuthController::class, 'approve'])->name('cli.approve');
});
Route::post('/cli/token', [CliAuthController::class, 'token'])->middleware('throttle:10,1,cli-token')->name('cli.token');

/** Shared Routes */
Route::middleware(['auth', 'plan'])->group(function () {
    require __DIR__.'/shared.php';
});

/**
 * Showing and rotating the API key (web only).
 *
 * In shared.php, any API token could read the key.
 */
Route::middleware('auth')->group(function () {
    Route::post('/api-tokens/reveal', [ApiTokenController::class, 'reveal'])->name('api-tokens.reveal');
    Route::post('/api-tokens/rotate', [ApiTokenController::class, 'rotate'])->name('api-tokens.rotate');

    /**
     * Web only, so an assistant can't disconnect the others.
     */
    Route::delete('/connected-assistants/{client}', [ConnectedAssistantController::class, 'destroy'])->whereUuid('client')->name('connected-assistants.destroy');
});

/**
 * Where Stripe Checkout returns the browser (web only).
 */
Route::middleware(['auth', 'billing'])->group(function () {
    Route::get('/subscription/complete', CheckoutCompleteController::class)->name('subscription.complete');
});

/**
 * Composer link previews (web only)
 */
Route::get('/link-preview', LinkPreviewController::class)
    ->middleware(['auth', 'plan', 'throttle:link-preview'])
    ->name('link-preview');

/**
 * Inbox changes (web only)
 */
Route::middleware(['auth', 'plan'])->group(function () {
    /**
     * A reply is published too, so it shares that limit.
     */
    Route::post('/spaces/{space}/inbox/{inboxComment}/reply', [InboxController::class, 'reply'])->whereNumber(['space', 'inboxComment'])->middleware('throttle:publish')->name('inbox.reply');
    Route::post('/spaces/{space}/inbox/replies/{reply}/retry', [InboxController::class, 'retry'])
        ->whereNumber(['space', 'reply'])
        ->middleware('throttle:publish')
        ->name('inbox.reply.retry');
    Route::patch('/spaces/{space}/inbox/bulk', [InboxController::class, 'bulkUpdate'])->whereNumber('space')->name('inbox.bulk');
    Route::patch('/spaces/{space}/inbox/{inboxComment}', [InboxController::class, 'update'])->whereNumber(['space', 'inboxComment'])->name('inbox.update');
});

Route::middleware(['auth', 'plan'])->group(function () {
    Route::get('/access-suspended', function (Request $request) {
        if ($request->user()->accessibleSpaces()->exists()) {
            return redirect()->route('dashboard');
        }

        $organizations = OrganizationMember::query()
            ->where('user_id', $request->user()->id)
            ->whereNotNull('quota_suspended_at')
            ->with('organization:id,name')
            ->get()
            ->map(fn (OrganizationMember $membership): array => [
                'id' => $membership->organization_id,
                'name' => $membership->organization->name,
            ])
            ->values();

        return inertia('access-suspended', ['organizations' => $organizations]);
    })->name('access.suspended');

    Route::get('/dashboard', DashboardController::class)->middleware('space')->name('dashboard');

    Route::get('/approvals', ApprovalsPageController::class)->middleware('space')->name('approvals.index');
    Route::get('/approvals/{review}', ApprovalsPageController::class)->whereNumber('review')->middleware('space')->name('approvals.show');

    Route::get('/posts', function (Request $request) {
        $space = $request->attributes->get('space');
        Gate::authorize('view', $space);

        // Old approval emails link to /posts with a post id.
        if ($request->query('review')) {
            $review = \App\Models\PostReview::query()
                ->where('space_id', $space->id)
                ->where('post_id', $request->integer('review'))
                ->first();

            if ($review !== null) {
                return redirect()->route('approvals.show', $review);
            }

            return redirect()->route('approvals.index');
        }

        // The Approvals tab moved to its own page, so redirect the old links
        // and keep their filter.
        if ($request->query('tab') === 'approvals') {
            $accountIds = (array) $request->query('account_ids', []);

            return redirect()->route('approvals.index', $accountIds === [] ? [] : [
                'account_ids' => $accountIds,
            ]);
        }

        $accountIds = $space->accounts()->pluck('id');

        $tabStatuses = [
            'errors' => [PostStatus::Error->value],
            'queue' => [PostStatus::Scheduled->value, PostStatus::Processing->value],
            'drafts' => [PostStatus::Draft->value],
            'sent' => [PostStatus::Published->value],
        ];

        $tab = $request->query('tab', 'queue');
        if (! array_key_exists($tab, $tabStatuses)) {
            $tab = 'queue';
        }
        $statuses = $tabStatuses[$tab];

        $selectedAccountIds = collect((array) $request->query('account_ids', []))
            ->reject(fn ($value) => $value === '' || $value === null)
            ->values();

        $filteredAccountIds = $selectedAccountIds->isNotEmpty()
            ? $accountIds->intersect($selectedAccountIds)->values()
            : $accountIds;

        // Count every tab in one query, for the selected accounts.
        $byStatus = Post::query()
            ->whereIn('account_id', $filteredAccountIds)
            ->whereNull('parent_id')
            ->groupBy('status')
            ->selectRaw('status, count(*) as aggregate')
            ->pluck('aggregate', 'status')
            ->mapWithKeys(fn ($aggregate, $status) => [(int) $status => (int) $aggregate]);

        $counts = collect($tabStatuses)
            ->map(fn ($statusValues) => collect($statusValues)->sum(fn ($s) => $byStatus->get($s, 0)))
            ->all();

        // Sort Sent by its latest posts, and the other tabs by what publishes
        // next.
        //
        // Mirrored in `features/posts/domain/post-sort.ts`.
        $defaultSort = $tab === 'sent' ? 'newest' : 'oldest';
        $sort = $request->query('sort', $defaultSort);
        if (! in_array($sort, ['newest', 'oldest', 'created', 'updated'], true)) {
            $sort = $defaultSort;
        }

        $sortColumn = match ($sort) {
            'created' => 'created_at',
            'updated' => 'updated_at',
            default => $tab === 'sent' ? 'published_at' : 'scheduled_at',
        };

        $sortDirection = $sort === 'oldest' ? 'asc' : 'desc';

        return inertia('posts', [
            'space' => $space->only('id', 'name', 'timezone'),
            'accounts' => AccountResource::collection($space->accounts),
            'filters' => [
                'tab' => $tab,
                'statuses' => array_map(fn ($status) => (string) $status, $statuses),
                'account_ids' => $selectedAccountIds->map(fn ($id) => (string) $id)->all(),
                'sort' => $sort,
            ],
            'counts' => $counts,
            // The feed loads more posts on request, while the table shows one
            // page at a time and resets this prop.
            //
            // The id keeps the pages stable, and matchOn('data.id') removes
            // duplicates when a new post shifts them.
            'posts' => Inertia::scroll(function () use ($filteredAccountIds, $statuses, $sortColumn, $sortDirection) {
                // One row per post, so a post for several accounts can span two
                // pages.
                $posts = Post::query()
                    ->whereIn('account_id', $filteredAccountIds)
                    ->whereNull('parent_id')
                    ->whereIn('status', $statuses)
                    ->with([
                        'account',
                        'children.media',
                        'scheduledComments',
                        'media',
                        'review.requester',
                        'review.decider',
                        'review.comments',
                        'review.comments.author',
                    ])
                    ->orderBy($sortColumn, $sortDirection)
                    ->orderBy('cluster_id')
                    ->orderBy('account_id')
                    ->orderBy('id')
                    ->paginate(15)
                    ->withQueryString();

                return PostResource::collection($posts);
            })->defer()->matchOn('data.id'),
        ]);
    })->middleware('space')->name('posts');

    Route::get('/inbox/{inboxComment?}', [InboxController::class, 'index'])
        ->whereNumber('inboxComment')
        ->middleware(['space'])
        ->name('inbox');

    Route::get('/analytics', AnalyticsPageController::class)->middleware('space')->name('analytics');

    Route::middleware(EnsureFeaturesAreActive::using(AssistantChat::class))->group(function () {
        Route::get('/assistant', [AssistantController::class, 'show'])->middleware('space')->name('assistant');
        Route::post('/assistant/messages', [AssistantController::class, 'store'])
            ->middleware(['space', 'throttle:assistant'])
            ->name('assistant.messages');
    });

    Route::get('/analytics/accounts/{account}/avatar', AnalyticsAvatarController::class)
        ->whereNumber('account')
        ->middleware('space')
        ->name('analytics.avatar');

    Route::get('/analytics/export', AnalyticsExportController::class)->middleware('space')->name('analytics.export');

    /**
     * Shared reports are listed on the analytics page, so these only redirect
     * back.
     */
    Route::post('/reports', [SharedReportController::class, 'store'])->middleware('space')->name('reports.store');
    Route::put('/reports/{sharedReport}', [SharedReportController::class, 'update'])->whereNumber('sharedReport')->name('reports.update');
    Route::post('/reports/{sharedReport}/rotate', [SharedReportController::class, 'rotate'])->whereNumber('sharedReport')->name('reports.rotate');
    Route::delete('/reports/{sharedReport}', [SharedReportController::class, 'destroy'])->whereNumber('sharedReport')->name('reports.destroy');

    Route::get('/settings', [SettingsController::class, 'index'])->middleware('space')->name('settings.index');
    Route::get('/settings/accounts', [SettingsController::class, 'accounts'])->middleware('space')->name('settings.accounts');
    Route::get('/settings/posting-times', [SettingsController::class, 'postingTimes'])->middleware('space')->name('settings.posting-times');
    Route::get('/settings/webhooks', [SettingsController::class, 'webhooks'])->middleware('space')->name('settings.webhooks');

    Route::get('/settings/space', function (Request $request) {
        $space = $request->attributes->get('space');

        if (! Gate::allows('manageSettings', $space)) {
            return redirect()->route('posts');
        }

        return inertia('settings/space', [
            'space' => $space->only('id', 'name'),
            'can_delete_space' => Gate::allows('delete', $space),
        ]);
    })->middleware('space')->name('settings.space');

    Route::get('/settings/organization', [OrganizationSettingsController::class, 'show'])->middleware('space')->name('settings.organization');
    Route::get('/settings/organization/team', [OrganizationSettingsController::class, 'team'])
        ->middleware(['space', 'writer'])
        ->name('settings.organization.team');
    /**
     * The team page's old address, which the docs still use.
     *
     * Not a Route::redirect(), because RedirectsTest expects those to be
     * permanent and public.
     */
    Route::get('/settings/team', fn () => redirect()->route('settings.organization.team'))
        ->name('settings.team');
    /**
     * `space` ensures that the brand is saved on the organization it was edited
     * for.
     */
    Route::put('/settings/organization', [OrganizationSettingsController::class, 'update'])->middleware('space')->name('settings.organization.update');
    Route::post('/settings/organization/logo', [OrganizationSettingsController::class, 'uploadLogo'])->middleware('space')->name('settings.organization.logo.store');
    Route::delete('/settings/organization/logo', [OrganizationSettingsController::class, 'destroyLogo'])->middleware('space')->name('settings.organization.logo.destroy');

    /**
     * Two pages with the same props, because they share one API key.
     */
    Route::get('/settings/ai-agents', function (Request $request) {
        return inertia('settings/ai-agents', ApiSettingsProps::for($request->user()));
    })->middleware('space')->name('settings.ai-agents');

    Route::get('/settings/api', function (Request $request) {
        return inertia('settings/api', ApiSettingsProps::for($request->user()));
    })->middleware('space')->name('settings.api');

    /**
     * The old address of both pages, which older docs still use.
     */
    Route::get('/settings/api-tokens', fn () => redirect()->route('settings.api'))
        ->name('settings.api-tokens');

    Route::get('/settings/subscription', function (Request $request) {
        $space = $request->attributes->get('space');

        /**
         * A user without a plan can always open billing, for their invoices.
         */
        if ($space && ! $space->isOwnedBy($request->user()) && app(AccountQuota::class)->hasPlanAccess($request->user())) {
            return redirect()->route('posts');
        }

        return inertia('settings/subscription', [
            'subscription' => app(SubscriptionController::class)->payload(
                $request->user(),
                app(AccountQuota::class),
                app(\App\Services\PostQuota::class),
            ),
        ]);
    })->middleware(['billing', 'space'])->name('settings.subscription');

    /**
     * The old address of this page.
     */
    Route::get('/webhooks', fn () => redirect()->route('settings.webhooks'))->name('webhooks');

    Route::get('/bio', function (Request $request) {
        $space = $request->attributes->get('space');
        Gate::authorize('editPosts', $space);

        $bioPage = $space->bioPage;
        $accounts = $space->accounts()->where('is_active', true)->get();

        return inertia('bio/index', [
            'bioPage' => $bioPage ? (new BioPageResource($bioPage))->resolve() : null,
            'addressPrefix' => Str::after(BioPage::urlFor(''), '://'),
            'accounts' => AccountResource::collection($accounts),
            'blocks' => BioBlockResource::collection($bioPage?->blocks()->get() ?? []),
            'themes' => collect(BioTheme::cases())->map(fn (BioTheme $t) => [
                'value' => $t->value,
                'label' => $t->label(),
                'description' => $t->description(),
                'settings' => $t->settings(),
            ]),
            'fonts' => collect(config('bio.fonts'))->map(fn (array $font, string $key) => [
                'value' => $key,
                'label' => $font['label'],
                'family' => $font['family'],
                'bunny' => $font['bunny'],
            ])->values(),
        ]);
    })->middleware(['space', 'writer'])->name('bio');

    /**
     * The old address of the accounts, which the docs still use.
     *
     * The flash is kept, because it may explain a failed connection.
     */
    Route::get('/accounts', function (Request $request) {
        $space = $request->attributes->get('space');
        Gate::authorize('manageAccounts', $space);

        $request->session()->reflash();

        return redirect()->route('settings.accounts');
    })->middleware(['space', 'writer'])->name('accounts.page');

    /** Approvals */
    Route::post('/spaces/{space}/approval-link', [ApprovalLinkController::class, 'store'])->whereNumber('space')->middleware('throttle:20,1,approval-link')->name('approval-link.store');
    Route::delete('/spaces/{space}/approval-link', [ApprovalLinkController::class, 'destroy'])->whereNumber('space')->name('approval-link.destroy');
    Route::post('/spaces/{space}/reviews/submit', [PostReviewController::class, 'submit'])->whereNumber('space')->name('reviews.submit');
    Route::post('/spaces/{space}/reviews/{post}/approve', [PostReviewController::class, 'approve'])->whereNumber(['space', 'post'])->middleware('throttle:publish')->name('reviews.approve');
    Route::post('/spaces/{space}/reviews/{post}/request-changes', [PostReviewController::class, 'requestChanges'])->whereNumber(['space', 'post'])->name('reviews.request-changes');
    Route::post('/spaces/{space}/reviews/{post}/withdraw', [PostReviewController::class, 'withdraw'])->whereNumber(['space', 'post'])->name('reviews.withdraw');
    Route::post('/spaces/{space}/reviews/{post}/comments', [PostReviewController::class, 'comment'])->whereNumber(['space', 'post'])->name('reviews.comments.store');
});

Route::middleware(['auth', 'admin'])->prefix('backoffice')->group(function () {
    Route::get('/', fn () => redirect()->route('backoffice.users'))->name('backoffice');
    // The old address of the organizations, which are now part of the users.
    Route::get('/organizations', fn () => redirect()->route('backoffice.users'))->name('backoffice.organizations');
    Route::get('/organizations/{organization}', [BackofficeOrganizationController::class, 'show'])->whereNumber('organization')->name('backoffice.organizations.show');
    Route::get('/users', [BackofficeUserController::class, 'index'])->name('backoffice.users');
    Route::get('/users/{user}', [BackofficeUserController::class, 'show'])->whereNumber('user')->name('backoffice.users.show');
    Route::get('/spaces/{space}', [BackofficeSpaceController::class, 'show'])->whereNumber('space')->name('backoffice.spaces.show');
    Route::get('/posts', [BackofficePostController::class, 'index'])->name('backoffice.posts');
    Route::post('/users/{user}/impersonate', [BackofficeUserController::class, 'impersonate'])->whereNumber('user')->name('backoffice.impersonate');
    Route::post('/spaces/{space}/fetch-analytics', [BackofficeSpaceController::class, 'fetchAnalytics'])->whereNumber('space')->name('backoffice.spaces.fetch-analytics');
    Route::post('/users/{user}/gift', [BackofficeUserController::class, 'gift'])->whereNumber('user')->middleware('billing')->name('backoffice.users.gift');
    Route::delete('/users', [BackofficeUserController::class, 'destroyMany'])->name('backoffice.users.destroy-many');
    Route::delete('/users/{user}', [BackofficeUserController::class, 'destroy'])->whereNumber('user')->name('backoffice.users.destroy');
    Route::get('/webhooks', [BackofficeWebhookHealthController::class, 'index'])->name('backoffice.webhooks');
    Route::get('/flags', [BackofficeFlagController::class, 'index'])->name('backoffice.flags');
    Route::post('/flags/{flag}', [BackofficeFlagController::class, 'update'])->name('backoffice.flags.update');
    Route::get('/platforms', [BackofficePlatformController::class, 'index'])->name('backoffice.platforms');
    Route::post('/platforms/{platform}', [BackofficePlatformController::class, 'update'])->name('backoffice.platforms.update');
    Route::post('/users/{user}/flags/{flag}', [BackofficeFlagController::class, 'updateForUser'])->whereNumber('user')->name('backoffice.users.flags.update');
});

Route::middleware('auth')->post('/backoffice/impersonate/stop', [BackofficeUserController::class, 'stopImpersonate'])->name('backoffice.impersonate.stop');

Route::get('/u/{slug}', [BioPageController::class, 'show'])->name('bio.public');

/**
 * A client's report. The token is the credential, so guessing it is throttled.
 */
Route::get('/r/{token}', PublicReportController::class)
    ->middleware('throttle:60,1,report')
    ->name('reports.public');

/**
 * Uploads to this server's own disk, authorized by their signature.
 */
Route::put('/media-uploads/{path}', ReceiveMediaController::class)
    ->where('path', 'uploads/[0-9]+/[A-Za-z0-9]+\.[a-z0-9]+')
    ->withoutMiddleware('web')
    ->middleware('signed:relative')
    ->name('media.receive');

/**
 * Media upload links (public; the session id is the credential)
 */
Route::prefix('uploads/{session}')->name('uploads.')->middleware('throttle:uploads')->group(function () {
    Route::get('/', [MediaUploadSessionController::class, 'show'])->name('show');
    Route::post('/sign', [MediaUploadSessionController::class, 'sign'])->name('sign');
    Route::post('/append', [MediaUploadSessionController::class, 'append'])->name('append');
    Route::post('/remove', [MediaUploadSessionController::class, 'remove'])->name('remove');
    Route::post('/complete', [MediaUploadSessionController::class, 'complete'])->name('complete');
});
