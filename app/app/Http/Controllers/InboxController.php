<?php

namespace App\Http\Controllers;

use App\Enums\InboxCommentStatus;
use App\Http\Requests\Inbox\StoreInboxReplyRequest;
use App\Http\Resources\AccountResource;
use App\Http\Resources\CommentReplyResource;
use App\Http\Resources\InboxCommentResource;
use App\Models\CommentReply;
use App\Models\InboxComment;
use App\Models\Space;
use App\Services\Comments\CommentManager;
use App\Services\Comments\CommentReplier;
use App\Traits\RespondsToInertia;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class InboxController extends Controller
{
    use RespondsToInertia;

    /**
     * The statuses each tab lists.
     *
     * A link to a comment opens the first tab that lists it, so 'unanswered'
     * must come before 'open'.
     */
    private const TABS = [
        'unanswered' => [InboxCommentStatus::Open],
        'open' => [InboxCommentStatus::Open, InboxCommentStatus::Replied],
        'archived' => [InboxCommentStatus::Archived],
    ];

    public function index(Request $request, CommentManager $comments, ?InboxComment $inboxComment = null): InertiaResponse|RedirectResponse
    {
        $space = $request->attributes->get('space');
        Gate::authorize('editPosts', $space);

        if ($inboxComment !== null) {
            $resolved = $this->resolveDeepLink($request, $space, $inboxComment);

            if ($resolved instanceof RedirectResponse) {
                return $resolved;
            }

            $inboxComment = $resolved;
        }

        $accountIds = $space->accounts()->pluck('id');

        $tab = $request->query('tab');
        if (! is_string($tab) || ! array_key_exists($tab, self::TABS)) {
            // A link to a comment opens the tab that lists it.
            $tab = ($inboxComment
                ? collect(self::TABS)->search(fn (array $statuses) => in_array($inboxComment->status, $statuses, true))
                : false) ?: 'unanswered';
        }
        $statuses = self::TABS[$tab];

        $selectedAccountIds = collect((array) $request->query('account_ids', []))
            ->reject(fn ($value) => $value === '' || $value === null)
            ->values();

        $filteredAccountIds = $selectedAccountIds->isNotEmpty()
            ? $accountIds->intersect($selectedAccountIds)->values()
            : $accountIds;

        $byStatus = InboxComment::query()
            ->whereIn('account_id', $filteredAccountIds)
            ->conversationLeads()
            ->groupBy('status')
            ->selectRaw('status, count(*) as aggregate')
            ->pluck('aggregate', 'status')
            ->mapWithKeys(fn ($aggregate, $status) => [(int) $status => (int) $aggregate]);

        $counts = collect(self::TABS)
            ->map(fn (array $statuses) => collect($statuses)->sum(fn (InboxCommentStatus $status) => $byStatus->get($status->value, 0)))
            ->all();

        return inertia('inbox', [
            'space' => $space->only('id', 'name', 'timezone'),
            'accounts' => AccountResource::collection($space->accounts),
            'supported' => $comments->supported(),
            'has_capable_account' => $space->accounts()->whereIn('social', $comments->supported())->exists(),
            'filters' => [
                'tab' => $tab,
                'account_ids' => $selectedAccountIds->map(fn ($id) => (string) $id)->all(),
            ],
            'counts' => $counts,
            'selected' => $inboxComment
                ? InboxCommentResource::make($inboxComment->load(['account', 'post.media', 'threadComments.replies.user']))->resolve()
                : null,
            'comments' => Inertia::defer(function () use ($filteredAccountIds, $statuses) {
                // One row per conversation, newest activity first. Paginated,
                // so archiving a row keeps the reader's place.
                $comments = InboxComment::query()
                    ->whereIn('account_id', $filteredAccountIds)
                    ->conversationLeads()
                    ->whereIn('status', $statuses)
                    ->with(['account', 'threadComments.replies.user'])
                    ->orderByRaw('COALESCE(latest_activity_at, remote_created_at) DESC')
                    ->orderByDesc('id')
                    ->paginate(20)
                    // Keep the filters on the pagination links.
                    ->withQueryString();

                $resource = InboxCommentResource::collection($comments);
                // The rows only show a preview, and `selected` holds the open
                // conversation.
                $resource->collection->each->withoutThread();

                return $resource;
            }),
        ]);
    }

    /**
     * Open a linked comment in its own space, at the start of its conversation.
     */
    private function resolveDeepLink(Request $request, Space $space, InboxComment $inboxComment): InboxComment|RedirectResponse
    {
        $commentSpace = $inboxComment->account->space;

        abort_unless(Gate::allows('view', $commentSpace), 404);

        if ($commentSpace->id !== $space->id) {
            // Queued, because ResolveCurrentSpace sets its own cookie later and
            // would override one on this redirect.
            Cookie::queue(cookie('space_id', (string) $commentSpace->id, 525600, '/', null, false, false));

            return redirect()->route('inbox', ['inboxComment' => $inboxComment->id, ...$request->query()]);
        }

        $lead = $inboxComment->conversationLead();

        if ($lead === null) {
            return redirect()->route('inbox', $request->query());
        }

        if ($lead->isNot($inboxComment)) {
            return redirect()->route('inbox', ['inboxComment' => $lead->id, ...$request->query()]);
        }

        return $inboxComment;
    }

    /**
     * Queue a reply to an inbound comment.
     */
    public function reply(StoreInboxReplyRequest $request, Space $space, InboxComment $inboxComment, CommentReplier $replier): CommentReplyResource|RedirectResponse
    {
        Gate::authorize('editPosts', $space);
        $this->assertCommentInSpace($space, $inboxComment);

        $reply = $replier->send($inboxComment, $request->user(), $request->validated()['content']);

        return $this->inertiaOr($request, fn () => redirect()->back(), fn () => new CommentReplyResource($reply));
    }

    /**
     * Send a failed reply again.
     */
    public function retry(Request $request, Space $space, CommentReply $reply, CommentReplier $replier): CommentReplyResource|RedirectResponse
    {
        Gate::authorize('editPosts', $space);
        $this->assertReplyInSpace($space, $reply);

        $replier->retry($reply);

        return $this->inertiaOr($request, fn () => redirect()->back(), fn () => new CommentReplyResource($reply));
    }

    /**
     * Archive or reopen a comment. This changes nothing on the platform.
     */
    public function update(Request $request, Space $space, InboxComment $inboxComment): Response|RedirectResponse
    {
        Gate::authorize('editPosts', $space);
        $this->assertCommentInSpace($space, $inboxComment);

        $validated = $request->validate([
            'status' => ['required', Rule::enum(InboxCommentStatus::class)],
        ]);

        $status = InboxCommentStatus::from((int) $validated['status']);

        abort_unless(in_array($status, [InboxCommentStatus::Open, InboxCommentStatus::Archived], true), 422);

        $inboxComment->update(['status' => $status]);

        return $this->inertiaOr($request, fn () => redirect()->back(), fn () => response()->noContent());
    }

    public function bulkUpdate(Request $request, Space $space): Response|RedirectResponse
    {
        Gate::authorize('editPosts', $space);

        $validated = $request->validate([
            'ids' => ['required', 'array'],
            'ids.*' => ['integer'],
            'status' => ['required', Rule::enum(InboxCommentStatus::class)],
        ]);

        $status = InboxCommentStatus::from((int) $validated['status']);

        abort_unless(in_array($status, [InboxCommentStatus::Open, InboxCommentStatus::Archived], true), 422);

        InboxComment::query()
            ->whereIn('id', $validated['ids'])
            ->whereHas('account', fn ($q) => $q->where('space_id', $space->id))
            ->update(['status' => $status]);

        return $this->inertiaOr($request, fn () => redirect()->back(), fn () => response()->noContent());
    }

    private function assertCommentInSpace(Space $space, InboxComment $inboxComment): void
    {
        abort_unless($space->accounts()->whereKey($inboxComment->account_id)->exists(), 404);
    }

    private function assertReplyInSpace(Space $space, CommentReply $reply): void
    {
        abort_unless($space->accounts()->whereKey($reply->account_id)->exists(), 404);
    }
}
