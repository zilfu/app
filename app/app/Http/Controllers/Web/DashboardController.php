<?php

namespace App\Http\Controllers\Web;

use App\Enums\PostStatus;
use App\Http\Controllers\Controller;
use App\Http\Resources\AccountResource;
use App\Http\Resources\PostResource;
use App\Models\Post;
use App\Models\Space;
use App\Services\Analytics\Reporting\DashboardResults;
use App\Services\Analytics\Reporting\SelectsReportAccount;
use App\Services\Posts\FreeSlots;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The page people land on: how the last month went, what goes out next, and a
 * few things worth trying.
 */
class DashboardController extends Controller
{
    use SelectsReportAccount;

    /** How many tiles "Going out next" has room for. */
    private const TILES = 5;

    public function __invoke(Request $request, DashboardResults $results, FreeSlots $slots): Response
    {
        $space = $request->attributes->get('space');
        Gate::authorize('view', $space);

        $accounts = $this->reportableAccounts($space);
        $account = $this->selectAccount($accounts, $request->query('account_id'));

        return Inertia::render('dashboard', [
            'space' => $space->only('id', 'name', 'timezone'),
            'accounts' => AccountResource::collection($accounts),
            'account_id' => $account?->id,
            'results' => $account === null
                ? null
                : Inertia::defer(fn (): array => $results->for($account, $space->timezone ?? 'UTC')),
            'upcoming' => fn () => PostResource::collection($this->upcoming($space)),
            'free_slots' => fn (): array => Gate::allows('createPosts', $space)
                ? array_column($slots->upcoming($space), 'datetime')
                : [],
            'bio_url' => fn (): ?string => $space->bioPage?->public_url,
            'rating' => $request->user()->appRating(),
            'review_url' => config('app.review_url'),
        ]);
    }

    /**
     * The next posts to go out. One sent to several accounts is a row for each,
     * so the limit counts the posts as they were written, not the rows.
     *
     * @return Collection<int, Post>
     */
    private function upcoming(Space $space): Collection
    {
        $scheduled = Post::query()
            ->whereIn('account_id', $space->accounts()->select('id'))
            ->whereNull('parent_id')
            ->where('status', PostStatus::Scheduled)
            ->where('scheduled_at', '>=', now());

        $clusters = (clone $scheduled)
            ->groupBy('cluster_id')
            ->orderByRaw('min(scheduled_at)')
            ->limit(self::TILES)
            ->pluck('cluster_id');

        return $scheduled
            ->whereIn('cluster_id', $clusters)
            ->with([
                'account',
                'children.media',
                'scheduledComments',
                'media',
                'review.requester',
                'review.decider',
                'review.comments.author',
            ])
            ->orderBy('scheduled_at')
            ->orderBy('id')
            ->get();
    }
}
