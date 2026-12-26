<?php

namespace App\Http\Controllers;

use App\Enums\CommentReplyStatus;
use App\Enums\InboxCommentStatus;
use App\Http\Requests\Inbox\StoreInboxReplyRequest;
use App\Http\Resources\AccountResource;
use App\Http\Resources\CommentReplyResource;
use App\Http\Resources\InboxCommentResource;
use App\Jobs\PublishCommentReply;
use App\Models\CommentReply;
use App\Models\InboxComment;
use App\Models\Space;
use App\Services\Comments\CommentManager;
use App\Services\Publishing\PublishManager;
use App\Traits\RespondsToInertia;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Arr;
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
    public function reply(StoreInboxReplyRequest $request, Space $space, InboxComment $inboxComment, PublishManager $manager): CommentReplyResource|RedirectResponse
    {
        Gate::authorize('editPosts', $space);
        $this->assertCommentInSpace($space, $inboxComment);

        abort_if($inboxComment->removed_at !== null, 422, 'This comment was removed and can no longer be replied to.');

        if (! $manager->supportsReply($inboxComment->account->social)) {
            abort(422, "Replying isn't supported on {$inboxComment->account->social} yet.");
        }

        $reply = $inboxComment->replies()->create([
            'status' => \App\Enums\CommentReplyStatus::Draft,
            'account_id' => $inboxComment->account_id,
            'user_id' => $request->user()->id,
            'content' => $request->validated()['content'],
            // Reply to their latest comment, so the platform threads it
            // correctly.
            'reply_to_remote_id' => $this->latestInboundRemoteId($inboxComment),
        ]);

        PublishCommentReply::dispatch($reply);

        return $this->inertiaOr($request, fn () => redirect()->back(), fn () => new CommentReplyResource($reply));
    }

    /**
     * Send a failed reply again.
     */
    public function retry(Request $request, Space $space, CommentReply $reply, PublishManager $manager): CommentReplyResource|RedirectResponse
    {
        Gate::authorize('editPosts', $space);
        $this->assertReplyInSpace($space, $reply);

        abort_unless($reply->status === CommentReplyStatus::Error, 422, "This reply isn't in a failed state.");

        $inbox = $reply->inboxComment;

        // Fail now with a clear message, instead of in the job.
        abort_if($inbox === null, 422, 'The comment this reply targets no longer exists.');
        abort_if($inbox->removed_at !== null, 422, 'This comment was removed and can no longer be replied to.');

        if (! $manager->supportsReply($reply->account->social)) {
            abort(422, "Replying isn't supported on {$reply->account->social} yet.");
        }

        // Of several simultaneous retries only one can update the row, so only
        // one job is queued.
        $flipped = CommentReply::query()
            ->whereKey($reply->getKey())
            ->where('status', CommentReplyStatus::Error)
            ->update(['status' => CommentReplyStatus::Draft]);

        abort_if($flipped === 0, 422, "This reply isn't in a failed state.");

        // Clear the old error and reply to the latest comment, because the
        // previous one may have been removed.
        $reply->update([
            'status' => CommentReplyStatus::Draft,
            'reply_to_remote_id' => $this->latestInboundRemoteId($inbox),
            'metadata' => Arr::except($reply->metadata ?? [], ['error', 'failed_at']),
        ]);

        // Dispatched last, so the job doesn't start before the reply is saved.
        // The user is watching, so a second failure needs no email.
        PublishCommentReply::dispatch($reply, notifyOnFailure: false);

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

    /**
     * Get the remote id of the latest inbound comment that still exists, or of
     * the selected one.
     */
    private function latestInboundRemoteId(InboxComment $inboxComment): string
    {
        $latest = InboxComment::query()
            ->where('account_id', $inboxComment->account_id)
            ->where('thread_root_remote_id', $inboxComment->thread_root_remote_id)
            ->where('is_owned_by_me', false)
            ->whereNull('removed_at')
            ->orderByDesc('remote_created_at')
            ->orderByDesc('id')
            ->first();

        return ($latest ?? $inboxComment)->remote_comment_id;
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
