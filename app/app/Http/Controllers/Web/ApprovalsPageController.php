<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Resources\AccountResource;
use App\Http\Resources\PostReviewResource;
use App\Models\ApprovalLink;
use App\Models\PostReview;
use App\Models\Space;
use App\Models\User;
use App\Services\AccountQuota;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Response;

class ApprovalsPageController extends Controller
{
    public function __invoke(Request $request, ?PostReview $review = null): Response
    {
        /** @var Space $space */
        $space = $request->attributes->get('space');
        $user = $request->user();

        abort_unless($user !== null, 403);
        Gate::authorize('view', $space);
        abort_if($review !== null && $review->space_id !== $space->id, 404);

        $tab = $review === null
            ? $request->query('tab', 'waiting')
            : match ($review->decision) {
                PostReview::DECISION_APPROVED => 'approved',
                PostReview::DECISION_CHANGES_REQUESTED => 'changes_requested',
                default => 'waiting',
            };

        if (! in_array($tab, ['waiting', 'changes_requested', 'approved'], true)) {
            $tab = 'waiting';
        }

        $accountIds = $space->accounts()->pluck('id');
        $selectedAccountIds = collect((array) $request->query('account_ids', []))
            ->reject(fn ($value) => $value === '' || $value === null)
            ->map(fn ($value) => (string) $value)
            ->values();

        $filteredAccountIds = $selectedAccountIds->isNotEmpty()
            ? $accountIds->intersect($selectedAccountIds)->values()
            : $accountIds;

        $base = PostReview::query()
            ->where('space_id', $space->id)
            ->whereHas('post', fn (Builder $query) => $query->whereIn('account_id', $filteredAccountIds));

        $counts = [
            'waiting' => (clone $base)->whereNull('decision')->count(),
            'changes_requested' => (clone $base)->where('decision', PostReview::DECISION_CHANGES_REQUESTED)->count(),
            'approved' => (clone $base)->where('decision', PostReview::DECISION_APPROVED)->count(),
        ];

        $relations = [
            'requester',
            'decider',
            'rounds.requester',
            'rounds.decider',
            'comments',
            'comments.author',
            'post.account',
            'post.children.media',
            'post.scheduledComments',
            'post.media',
        ];

        $reviewsQuery = (clone $base)
            ->with($relations)
            ->when(
                $tab === 'waiting',
                fn (Builder $query) => $query->whereNull('decision')->oldest('requested_at'),
                fn (Builder $query) => $query->where('decision', $tab)->latest('decided_at'),
            )
            ->orderBy('id');

        $reviews = $reviewsQuery->paginate(20)->withQueryString();

        if ($review !== null) {
            $review->load($relations);
        }

        return inertia('approvals', [
            'space' => $space->only('id', 'name', 'timezone'),
            'accounts' => AccountResource::collection($space->accounts),
            'filters' => [
                'tab' => $tab,
                'account_ids' => $selectedAccountIds->all(),
            ],
            'counts' => $counts,
            'approval_link' => $this->approvalLink($space, $user),
            'reviews' => PostReviewResource::collection($reviews),
            // Resolve the complete response, so nested resources have the same
            // shape as in the paginated list.
            'selected' => $review
                ? PostReviewResource::make($review)->response($request)->getData(true)['data']
                : null,
        ]);
    }

    /**
     * Get the link for clients, or null for someone who can't manage it.
     *
     * @return array{available: bool, can_upgrade: bool, url: string|null}|null
     */
    private function approvalLink(Space $space, User $user): ?array
    {
        if (! $space->canManageSettingsBy($user)) {
            return null;
        }

        return [
            'available' => app(AccountQuota::class)->allowsConnectLinks($space->user),
            // The plan belongs to the owner, so only they can upgrade.
            'can_upgrade' => $space->isOwnedBy($user),
            'url' => ApprovalLink::activeFor($space)?->url(),
        ];
    }
}
