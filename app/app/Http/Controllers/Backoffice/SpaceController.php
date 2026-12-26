<?php

namespace App\Http\Controllers\Backoffice;

use App\Http\Controllers\Controller;
use App\Http\Resources\AccountResource;
use App\Jobs\FetchPostAnalytics;
use App\Models\Account;
use App\Models\Post;
use App\Models\Space;
use App\Services\Analytics\AnalyticsManager;
use Illuminate\Http\RedirectResponse;
use Inertia\Response;

class SpaceController extends Controller
{
    public function show(Space $space): Response
    {
        $space->loadCount(['members', 'accounts', 'slots']);
        $space->load([
            'user:id,name,email',
            'accounts',
            'organization:id,name',
        ]);

        return inertia('backoffice/space', [
            'accounts' => AccountResource::collection($space->accounts)->resolve(),
            'space' => [
                'id' => $space->id,
                'name' => $space->name,
                'created_at' => $space->created_at->toISOString(),
                'members_count' => $space->members_count + ($space->user ? 1 : 0),
                'accounts_count' => $space->accounts_count,
                'slots_count' => $space->slots_count,
                'created_posts_count' => $this->postsCount($space, imported: false),
                'imported_posts_count' => $this->postsCount($space, imported: true),
                'owner' => $space->user ? [
                    'id' => $space->user->id,
                    'name' => $space->user->name,
                    'email' => $space->user->email,
                ] : null,
                /** Where this page is reached from, and where its back link returns to. */
                'organization' => $space->organization ? [
                    'id' => $space->organization->id,
                    'name' => $space->organization->name,
                ] : null,
            ],
        ]);
    }

    public function fetchAnalytics(Space $space, AnalyticsManager $manager): RedirectResponse
    {
        $accounts = $space->accounts()
            ->whereNull('disconnected_at')
            ->whereIn('social', $manager->supported())
            ->get();

        $accounts->each(fn (Account $account) => FetchPostAnalytics::dispatch($account));

        return back()->with('success', "Queued analytics fetch for {$accounts->count()} account(s).");
    }

    /**
     * Count the root posts in this space, either written in Zilfu or imported
     * for analytics.
     */
    private function postsCount(Space $space, bool $imported): int
    {
        return Post::query()
            ->whereHas('account', fn ($query) => $query->where('space_id', $space->id))
            ->whereNull('parent_id')
            ->when(
                $imported,
                fn ($query) => $query->whereNotNull('metadata->imported_at'),
                fn ($query) => $query->whereNull('metadata->imported_at'),
            )
            ->count();
    }
}
