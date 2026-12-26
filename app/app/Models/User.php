<?php

namespace App\Models;

use App\Enums\OrganizationRole;
use App\Enums\Plan;
use App\Enums\PostStatus;
use App\Mail\Account\ResetPassword;
use App\Mail\Account\VerifyEmailAddress;
use App\Models\Concerns\HasPrimaryApiToken;
use App\Models\Concerns\NormalizesEmail;
use App\Services\EmailVerificationCode;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Laravel\Cashier\Billable;
use Laravel\Cashier\Cashier;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use Billable, HasApiTokens, HasFactory, HasPrimaryApiToken, NormalizesEmail, Notifiable;

    /** Days without use, posting or a queue before a user counts as inactive. */
    public const INACTIVE_DAYS = 90;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'google_id',
        'onboarded_at',
        'email_verified_at',
    ];

    // Never set through mass assignment.
    protected $attributes = [
        'is_admin' => false,
    ];

    /**
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
        // Every page receives this model, so keep internal state out of it.
        // HandleInertiaRequests shares what the frontend needs.
        'metadata',
    ];

    protected static function booted(): void
    {
        /**
         * The row is gone when the job runs, so it carries the email.
         * DeleteUser queues this itself for bulk deletes, which fire no events.
         */
        static::deleted(function (User $user) {
            if (config('services.resend.segment_id')) {
                DB::afterCommit(fn () => \App\Jobs\RemoveFromMailingList::dispatch($user->email));
            }
        });

        static::created(function (User $user) {
            /**
             * Create the API key with the account, so that viewing it never has
             * to.
             */
            $user->ensurePrimaryApiToken();

            // Read the invitation before the sign-up uses it.
            $invitation = OrganizationInvitation::query()
                ->pending()
                ->where('email', $user->email)
                ->with(['organization:id,name', 'inviter:id,name,email'])
                ->first();

            // Queued only once the account is saved.
            if (config('services.resend.segment_id')) {
                DB::afterCommit(fn () => \App\Jobs\SubscribeToMailingList::dispatch($user, invited: $invitation !== null));
            }

            $adminEmails = config('mail.admin_emails', []);

            if (empty($adminEmails)) {
                return;
            }

            $method = $user->google_id ? 'google' : 'email';

            $notification = new \App\Mail\Internal\NewUserSignup(
                $user,
                $method,
                invitedToOrganization: $invitation?->organization?->name,
                invitedBy: $invitation !== null
                    ? ($invitation->inviter?->name ?: $invitation->inviter?->email)
                    : null,
            );

            DB::afterCommit(fn () => Mail::to($adminEmails)->send($notification));
        });
    }

    public function organizations(): HasMany
    {
        return $this->hasMany(Organization::class);
    }

    /**
     * Get the user's organization, creating it on first use.
     */
    public function currentOrganization(): Organization
    {
        return $this->organizations()->firstOrCreate([], ['name' => Organization::DEFAULT_NAME]);
    }

    public function roleFor(Organization $organization): ?OrganizationRole
    {
        return $organization->roleFor($this);
    }

    public function spaces(): HasMany
    {
        return $this->hasMany(Space::class);
    }

    /**
     * The spaces reached through a membership of their organization.
     */
    public function memberSpaces(): BelongsToMany
    {
        return $this->belongsToMany(
            Space::class,
            'organization_members',
            'user_id',
            'organization_id',
            'id',
            'organization_id'
        )
            ->using(OrganizationMember::class)
            ->withPivot('joined_at', 'free_plan_grandfathered_at', 'quota_suspended_at')
            ->wherePivotNull('quota_suspended_at')
            ->withTimestamps();
    }

    /**
     * Every space this user can reach, as the policies see it.
     *
     * @return Builder<Space>
     *
     * @see Space::scopeAccessibleBy
     */
    public function accessibleSpaces(): Builder
    {
        return Space::query()->accessibleBy($this);
    }

    public function posts(): HasMany
    {
        return $this->hasMany(Post::class);
    }

    public function accounts(): HasManyThrough
    {
        return $this->hasManyThrough(Account::class, Space::class);
    }

    public function media(): HasMany
    {
        return $this->hasMany(Media::class);
    }

    public function isAdmin(): bool
    {
        return (bool) $this->is_admin;
    }

    /**
     * Determine if this user has no plan limits. Always true on a self-hosted
     * server.
     */
    public function hasGiftedPlan(): bool
    {
        return config('app.self_hosted') || $this->is_gifted;
    }

    public function onPaidPlan(): bool
    {
        return $this->subscribed('default');
    }

    /**
     * Get the plans the backoffice lists can filter by, including `gifted`,
     * which isn't a plan.
     *
     * @return array<int, array{key: string, label: string}>
     */
    public static function planFilterOptions(): array
    {
        return [
            ...array_map(fn (array $plan) => ['key' => $plan['key'], 'label' => $plan['label']], Plan::catalog()),
            ['key' => Plan::None->value, 'label' => Plan::None->label()],
            ['key' => 'gifted', 'label' => 'Gifted'],
        ];
    }

    /**
     * Limit the query to users on a plan, read like
     * AccountQuota::currentPlan(). Gifted users only match `gifted`.
     */
    public function scopeOnPlan(Builder $query, string $plan): void
    {
        $query->where('is_gifted', $plan === 'gifted');

        if ($plan === 'gifted') {
            return;
        }

        $unpaid = in_array($plan, [Plan::Free->value, Plan::None->value], true);

        $prices = $unpaid
            ? array_values(array_filter(array_map(fn (Plan $plan) => $plan->priceId(), Plan::cases())))
            : array_filter([Plan::from($plan)->priceId()]);

        $paidSubscription = fn (Builder $subscription) => self::validDefaultSubscription()($subscription)
            ->whereIn('stripe_price', $prices);

        if ($unpaid) {
            $query->whereDoesntHave('subscriptions', $paidSubscription)
                ->when(
                    $plan === Plan::Free->value,
                    fn (Builder $query) => $query->whereNotNull('legacy_free_plan_at'),
                    fn (Builder $query) => $query->whereNull('legacy_free_plan_at'),
                );
        } else {
            $query->whereHas('subscriptions', $paidSubscription);
        }
    }

    /**
     * Limit a query to the latest subscription that is still valid, as
     * onPaidPlan() does.
     */
    private static function validDefaultSubscription(): Closure
    {
        return fn (Builder $subscription) => $subscription
            ->where('id', Cashier::$subscriptionModel::query()
                ->select('id')
                ->whereColumn('user_id', 'users.id')
                ->where('type', 'default')
                ->latest()
                ->limit(1))
            ->where(fn (Builder $valid) => $valid->active()
                ->orWhere(fn (Builder $trial) => $trial->onTrial())
                ->orWhere(fn (Builder $grace) => $grace->onGracePeriod()));
    }

    /**
     * Limit the query to users with a plan of their own, read like
     * AccountQuota::hasPlanAccess().
     */
    public function scopeWithPlanAccess(Builder $query): void
    {
        $query->where(fn (Builder $own) => $own
            ->where('is_gifted', true)
            ->orWhereNotNull('legacy_free_plan_at')
            ->orWhereHas('subscriptions', self::validDefaultSubscription()));
    }

    /**
     * Limit the query by where a user's access comes from, read like
     * AccountQuota::mayUseApp().
     *
     * `own` has a plan, `organization` uses someone else's, and `none` is
     * locked out.
     */
    public function scopeWithAccessFrom(Builder $query, string $source): void
    {
        $reachesOwnerWithPlan = OrganizationMember::query()
            ->select('user_id')
            ->whereNull('quota_suspended_at')
            ->whereIn('organization_id', Organization::query()
                ->select('id')
                ->whereIn('user_id', self::query()->select('id')->withPlanAccess()));

        match ($source) {
            'own' => $query->withPlanAccess(),
            'organization' => $query
                ->whereNot(fn (Builder $own) => $own->withPlanAccess())
                ->whereIn('users.id', $reachesOwnerWithPlan),
            'none' => $query
                ->whereNot(fn (Builder $own) => $own->withPlanAccess())
                ->whereNotIn('users.id', $reachesOwnerWithPlan),
        };
    }

    /**
     * Limit the query by role: `owner` has at least one member, `member`
     * belongs to someone else's organization, and `solo` is neither.
     *
     * A user can be both owner and member. Suspended members count.
     */
    public function scopeWithOrganizationRole(Builder $query, string $role): void
    {
        $ownsTeam = fn ($sub) => $sub->selectRaw('1')
            ->from('organizations')
            ->join('organization_members', 'organization_members.organization_id', '=', 'organizations.id')
            ->whereColumn('organizations.user_id', 'users.id');

        $isMember = fn ($sub) => $sub->selectRaw('1')
            ->from('organization_members')
            ->whereColumn('organization_members.user_id', 'users.id');

        match ($role) {
            'owner' => $query->whereExists($ownsTeam),
            'member' => $query->whereExists($isMember),
            'solo' => $query->whereNotExists($ownsTeam)->whereNotExists($isMember),
        };
    }

    /**
     * Limit the query to users who haven't used the app or written a post for
     * INACTIVE_DAYS and have nothing scheduled.
     *
     * Never matches anyone who must not be deleted: admins, gifted users,
     * owners and members of a team, and anyone Stripe may still bill.
     */
    public function scopeInactive(Builder $query): void
    {
        $cutoff = now()->subDays(self::INACTIVE_DAYS);

        $query->where('is_admin', false)
            ->where('is_gifted', false)
            ->where('created_at', '<', $cutoff)
            ->where(fn (Builder $activity) => $activity
                ->whereNull('last_activity_at')
                ->orWhere('last_activity_at', '<', $cutoff))
            ->withOrganizationRole('solo')
            ->whereDoesntHave('subscriptions', fn (Builder $subscription) => $subscription
                ->where('stripe_status', '!=', 'incomplete_expired')
                ->where(fn (Builder $live) => $live
                    ->whereNull('ends_at')
                    ->orWhere('ends_at', '>', now())))
            ->whereDoesntHave('posts', fn (Builder $post) => $post->whereIn('status', [
                PostStatus::Scheduled,
                PostStatus::Processing,
                PostStatus::PendingApproval,
            ]))
            ->whereDoesntHave('posts', fn (Builder $post) => $post
                ->where('created_at', '>=', $cutoff)
                ->whereNull('metadata->imported_at'));
    }

    /**
     * Determine if this account still holds the retired Free plan.
     *
     * Its first subscription ends that for good.
     */
    public function hasLegacyFreePlan(): bool
    {
        return $this->legacy_free_plan_at !== null;
    }

    /**
     * Uses forceFill() because the column isn't fillable.
     */
    public function forfeitLegacyFreePlan(): void
    {
        if (! $this->hasLegacyFreePlan()) {
            return;
        }

        $this->forceFill(['legacy_free_plan_at' => null])->save();
    }

    /**
     * Determine if this account ever started a trial. Nothing clears this, so
     * nobody gets a second one.
     */
    public function hasUsedTrial(): bool
    {
        return $this->trial_started_at !== null;
    }

    /**
     * Determine if this user still has to see the product tour.
     */
    public function needsProductTour(): bool
    {
        return $this->onboarded_at !== null && ($this->metadata['tour_seen_at'] ?? null) === null;
    }

    /**
     * Mark the tour as seen, keeping the first time it was.
     */
    public function markProductTourSeen(): void
    {
        if (! $this->needsProductTour()) {
            return;
        }

        $this->metadata = array_merge($this->metadata ?? [], [
            'tour_seen_at' => now()->toISOString(),
        ]);

        $this->save();
    }

    /**
     * Show the tour again. Only used by the dev tools.
     */
    public function resetProductTour(): void
    {
        $this->metadata = Arr::except($this->metadata ?? [], 'tour_seen_at');

        $this->save();
    }

    /**
     * Get the stars this person last gave Zilfu, one to five.
     */
    public function appRating(): ?int
    {
        return $this->metadata['app_rating'] ?? null;
    }

    public function rateApp(int $stars): void
    {
        $this->metadata = array_merge($this->metadata ?? [], ['app_rating' => $stars]);

        $this->save();
    }

    /**
     * Laravel calls this for the verification email, so send our own.
     */
    public function sendEmailVerificationNotification(): void
    {
        Mail::to($this)->send(new VerifyEmailAddress($this, app(EmailVerificationCode::class)->issue($this)));
    }

    /** @param  string  $token */
    public function sendPasswordResetNotification(#[\SensitiveParameter] $token): void
    {
        Mail::to($this)->send(new ResetPassword($this, $token));
    }

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'onboarded_at' => 'datetime',
            'last_activity_at' => 'datetime',
            'password' => 'hashed',
            'is_admin' => 'boolean',
            'is_gifted' => 'boolean',
            'metadata' => 'array',
            'connect_nudge_sent_at' => 'datetime',
            'first_post_nudge_sent_at' => 'datetime',
            'trial_started_at' => 'datetime',
            'legacy_free_plan_at' => 'datetime',
        ];
    }
}
