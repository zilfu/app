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
use App\Http\Controllers\Web\ApprovalsPageController;
use App\Http\Controllers\Web\AssistantController;
use App\Http\Controllers\Web\CheckoutCompleteController;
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
use App\Models\OrganizationMember;
use App\Models\Post;
use App\Services\AccountQuota;
use App\Services\PlatformStatus;
use App\Services\Registration;
use App\Support\ApiSettingsProps;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;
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

/** Inbound Platform Webhooks (unauthenticated, signature-verified) */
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

/** Open to signed-in visitors too: the emailed link may land in a browser that still has a session. */
Route::get('/reset-password/{token}', [PasswordResetController::class, 'edit'])->name('password.reset');
Route::post('/reset-password', [PasswordResetController::class, 'update'])->middleware('throttle:6,1,password-update')->name('password.update');

/**
 * A note on every `throttle:<max>,<minutes>,<name>` in this file: the third
 * argument is not decoration. Without it the counter is keyed on the user (or
 * the IP, for a guest) and nothing else, so every route throttled this way
 * shares one count, and six product-tour pings lock the same person out of
 * resending their verification email. The name gives each route its own.
 */

/**
 * The weekly digest's unsubscribe link, for anyone holding it: it is opened
 * from an email, often signed out. The signature is the authorization.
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
    /** No throttle: EmailVerificationCode counts the tries, and says so on the form. */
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
 * The OAuth return trip and page picker, outside the auth group because a
 * client on a connect link reaches them with no Zilfu login. Both resolve
 * their actor from the state or import payload and send a signed-out member
 * flow to log in themselves.
 */
Route::get('/oauth/callback', [OAuthController::class, 'callback'])->middleware('throttle:oauth-callback')->name('oauth.callback');
Route::get('/oauth/import/{token}', [AccountImportController::class, 'show'])->middleware('throttle:oauth-import')->name('oauth.import.show');
Route::post('/oauth/import/{token}', [AccountImportController::class, 'store'])->middleware('throttle:oauth-import')->name('oauth.import.store');

/** Client connect links (public; the token is the credential) */
Route::get('/connect/done', [ConnectLinkController::class, 'done'])->name('connect.done');
Route::get('/connect/{token}', [ConnectLinkController::class, 'show'])->middleware('throttle:connect')->name('connect.show');
Route::get('/connect/{token}/{social}', [ConnectLinkController::class, 'redirect'])->middleware('throttle:connect')->name('connect.redirect');

/** Minting and revoking connect links (web-only: the raw URL is shown once, to a person) */
Route::middleware(['auth', 'plan'])->group(function () {
    Route::post('/spaces/{space}/connect-links', [ConnectLinkController::class, 'store'])->whereNumber('space')->middleware('throttle:20,1,connect-links')->name('connect-links.store');
    Route::delete('/spaces/{space}/connect-links/{connectLink}', [ConnectLinkController::class, 'destroy'])->whereNumber(['space', 'connectLink'])->name('connect-links.destroy');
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
 * API key reveal and rotate (web-only).
 *
 * Kept out of shared.php on purpose: that file is also mounted under
 * `auth:sanctum`, and since every token carries `['*']`, a reveal route there
 * would let any bearer token read back the account's key in full. A browser
 * session is the only credential that opens these.
 */
Route::middleware('auth')->group(function () {
    Route::post('/api-tokens/reveal', [ApiTokenController::class, 'reveal'])->name('api-tokens.reveal');
    Route::post('/api-tokens/rotate', [ApiTokenController::class, 'rotate'])->name('api-tokens.rotate');

    /** Web-only too: an assistant must not be able to disconnect the others. */
    Route::delete('/connected-assistants/{client}', [ConnectedAssistantController::class, 'destroy'])->whereUuid('client')->name('connected-assistants.destroy');
});

/**
 * Stripe Checkout's return trip (web-only).
 *
 * Kept out of shared.php for the same reason as the block above: that file is
 * mounted a second time under `auth:sanctum` + `throttle:api`, and a route that
 * answers a browser redirect with another redirect has no business being
 * published on the token API. Stripe sends a customer back here mid-session,
 * carrying a cookie and nothing else.
 */
Route::middleware(['auth', 'billing'])->group(function () {
    Route::get('/subscription/complete', CheckoutCompleteController::class)->name('subscription.complete');
});

/** Composer link previews (web-only; the API has no composer to preview into) */
Route::get('/link-preview', LinkPreviewController::class)
    ->middleware(['auth', 'plan', 'throttle:link-preview'])
    ->name('link-preview');

/** Inbox mutations (web-only; explicit space binding; authorized per-space by editPosts) */
Route::middleware(['auth', 'plan'])->group(function () {
    /** A reply goes out to the network like a post does, so it spends the same budget. */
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

        // Old approval emails used a post id on /posts. Resolve those links
        // server-side so they remain dependable after the review has left the
        // pending tab, and so a review beyond the first page still opens.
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

        // The approval queue now has its own first-class page. Keep bookmarked
        // links to the retired Posts tab useful instead of rendering an
        // unselected tab state, and carry its account filter across.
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

        // One grouped query feeds every tab's badge; respects the account filter so
        // the counts track whichever accounts are in view.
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

        // Sorting is a view preference rather than a filter, so it reorders the
        // list without touching the counts above. "Newest/oldest" follows
        // whichever date the tab is about — published_at once a post is sent,
        // scheduled_at everywhere else — which keeps one pair of labels honest
        // on every tab.
        //
        // The default follows the same split: every tab but Sent lists work that
        // is still ahead and reads forwards, so it opens on what publishes next.
        // Sent is a history and opens on the latest. Mirrored client-side in
        // `features/posts/domain/post-sort.ts`.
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
            // Scroll prop: feed view consumes this through a manual "Load more"
            // control. Table view deliberately pages one screen at a time so its DOM
            // remains bounded; continuously appending rows makes a wide table reflow
            // the page shell. Which view is active is client state and never reaches
            // here, so the table opts out on its own — its pager and every switch
            // between the two list views visit with reset: ['posts'], which drops the
            // accumulated pages so the rows on screen match the `meta` beneath them.
            // The id tiebreaker keeps feed page boundaries stable, and
            // matchOn('data.id') de-dupes if a newly scheduled post shifts the offset
            // window. Still deferred so the first paint streams a skeleton.
            'posts' => Inertia::scroll(function () use ($filteredAccountIds, $statuses, $sortColumn, $sortDirection) {
                // One row per post: paginate posts directly. A multi-account post's
                // rows may land on different pages, which is fine — each post is its
                // own entity in the list.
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
     * Shared reports have no page of their own — they are listed and created
     * from the share panel on /analytics, so these are write endpoints that
     * redirect back to it.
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

    /**
     * The organization and the agency-wide brand it carries. Account-level, not
     * space-level: both apply to every space the user owns, so they sit beside
     * billing rather than inside one client's settings.
     */
    Route::get('/settings/organization', [OrganizationSettingsController::class, 'show'])->middleware('space')->name('settings.organization');
    /**
     * The team, a section of its own beside the organization's. It belongs to
     * the organization rather than to one space — a member reaches every space the
     * organization holds — so it sits beside the brand that is scoped the same
     * way rather than on a page of its own.
     */
    Route::get('/settings/organization/team', [OrganizationSettingsController::class, 'team'])
        ->middleware(['space', 'writer'])
        ->name('settings.organization.team');
    /**
     * The team's own URL until August 2026; the docs and old bookmarks use it.
     *
     * A closure rather than `Route::redirect`, which RedirectsTest reads off the
     * router as one of the landing's retired-URL 301s — every one of those has
     * to be permanent and land on a page a guest can open, and this is neither.
     */
    Route::get('/settings/team', fn () => redirect()->route('settings.organization.team'))
        ->name('settings.team');
    /**
     * `space` on the writes as well as the read: they resolve the organization
     * the same way the form did, so a brand cannot be saved onto a different
     * organization than the one it was edited on.
     */
    Route::put('/settings/organization', [OrganizationSettingsController::class, 'update'])->middleware('space')->name('settings.organization.update');
    Route::post('/settings/organization/logo', [OrganizationSettingsController::class, 'uploadLogo'])->middleware('space')->name('settings.organization.logo.store');
    Route::delete('/settings/organization/logo', [OrganizationSettingsController::class, 'destroyLogo'])->middleware('space')->name('settings.organization.logo.destroy');

    /**
     * Two screens off one payload: MCP and the CLI on one, the REST API and
     * the SDK on the other, both signed with the same key.
     *
     * A pure read: the key is minted when the account is created, and the
     * accounts that predate it were backfilled by migration.
     */
    Route::get('/settings/ai-agents', function (Request $request) {
        return inertia('settings/ai-agents', ApiSettingsProps::for($request->user()));
    })->middleware('space')->name('settings.ai-agents');

    Route::get('/settings/api', function (Request $request) {
        return inertia('settings/api', ApiSettingsProps::for($request->user()));
    })->middleware('space')->name('settings.api');

    /**
     * Where the combined "AI & API" screen used to live, and where every doc
     * page and MCP client walkthrough written before the split still points.
     */
    Route::get('/settings/api-tokens', fn () => redirect()->route('settings.api'))
        ->name('settings.api-tokens');

    Route::get('/settings/subscription', function (Request $request) {
        $space = $request->attributes->get('space');

        /**
         * A user with no plan of their own can still open billing whatever
         * workspace is current, to reach invoices or the billing portal.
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

    /** Webhooks had this page to themselves until December 2026. */
    Route::get('/webhooks', fn () => redirect()->route('settings.webhooks'))->name('webhooks');

    Route::get('/bio', function (Request $request) {
        $space = $request->attributes->get('space');
        Gate::authorize('editPosts', $space);

        $bioPage = $space->bioPage;
        $accounts = $space->accounts()->where('is_active', true)->get();

        return inertia('bio/index', [
            'bioPage' => $bioPage ? (new BioPageResource($bioPage))->resolve() : null,
            'accounts' => AccountResource::collection($accounts),
            'blocks' => $bioPage
                ? BioBlockResource::collection($bioPage->blocks()->get())
                : [],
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
     * The account roster is a section of the settings. This stays as its
     * permanent address because plenty of things outside the app point here —
     * the customer docs, old bookmarks — and a 404 would strand all of them.
     *
     * The flash is reflashed across the hop: an OAuth failure redirects here
     * carrying the reason it failed, and flash data is aged out after one
     * request, so without this the roster would open with nothing to say.
     */
    Route::get('/accounts', function (Request $request) {
        $space = $request->attributes->get('space');
        Gate::authorize('manageAccounts', $space);

        $request->session()->reflash();

        return redirect()->route('settings.accounts');
    })->middleware(['space', 'writer'])->name('accounts.page');

    /** Approvals */
    Route::post('/spaces/{space}/reviews/submit', [PostReviewController::class, 'submit'])->whereNumber('space')->name('reviews.submit');
    Route::post('/spaces/{space}/reviews/{post}/approve', [PostReviewController::class, 'approve'])->whereNumber(['space', 'post'])->middleware('throttle:publish')->name('reviews.approve');
    Route::post('/spaces/{space}/reviews/{post}/request-changes', [PostReviewController::class, 'requestChanges'])->whereNumber(['space', 'post'])->name('reviews.request-changes');
    Route::post('/spaces/{space}/reviews/{post}/withdraw', [PostReviewController::class, 'withdraw'])->whereNumber(['space', 'post'])->name('reviews.withdraw');
    Route::post('/spaces/{space}/reviews/{post}/comments', [PostReviewController::class, 'comment'])->whereNumber(['space', 'post'])->name('reviews.comments.store');
});

Route::middleware(['auth', 'admin'])->prefix('backoffice')->group(function () {
    /**
     * The section's front door, so the account menu has one address to point at
     * and the URL people type by hand lands somewhere. Organizations is the
     * page every other one is reached through, so it is the landing rather than
     * a dashboard nobody would have anything to put on.
     */
    Route::get('/', fn () => redirect()->route('backoffice.users'))->name('backoffice');
    // The organizations list merged into users (one organization per owner); old links land there.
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
    Route::post('/users/{user}/flags/{flag}', [BackofficeFlagController::class, 'updateForUser'])->whereNumber('user')->name('backoffice.users.flags.update');
});

Route::middleware('auth')->post('/backoffice/impersonate/stop', [BackofficeUserController::class, 'stopImpersonate'])->name('backoffice.impersonate.stop');

Route::get('/u/{slug}', [BioPageController::class, 'show'])->name('bio.public');

/**
 * A client's report link. Unauthenticated by design — the token is the
 * credential — and throttled because it is the one route in the app that
 * renders a space's numbers to anyone who can guess a string.
 */
Route::get('/r/{token}', PublicReportController::class)
    ->middleware('throttle:60,1,report')
    ->name('reports.public');

/** Uploads to this server's own disk. The signature is the authorization, as on a bucket. */
Route::put('/media-uploads/{path}', ReceiveMediaController::class)
    ->where('path', 'uploads/[0-9]+/[A-Za-z0-9]+\.[a-z0-9]+')
    ->withoutMiddleware('web')
    ->middleware('signed:relative')
    ->name('media.receive');

/** Media upload links (public; the session id is the credential) */
Route::prefix('uploads/{session}')->name('uploads.')->middleware('throttle:uploads')->group(function () {
    Route::get('/', [MediaUploadSessionController::class, 'show'])->name('show');
    Route::post('/sign', [MediaUploadSessionController::class, 'sign'])->name('sign');
    Route::post('/append', [MediaUploadSessionController::class, 'append'])->name('append');
    Route::post('/remove', [MediaUploadSessionController::class, 'remove'])->name('remove');
    Route::post('/complete', [MediaUploadSessionController::class, 'complete'])->name('complete');
});
