<?php

namespace App\Http\Controllers\Web;

use App\Enums\PostStatus;
use App\Http\Controllers\Controller;
use App\Http\Controllers\OAuth\ConnectLinkController;
use App\Http\Requests\Reviews\ClientDecisionRequest;
use App\Http\Resources\ClientReviewResource;
use App\Models\ApprovalLink;
use App\Models\PostReview;
use App\Services\Posts\GuestReviewer;
use App\Services\Posts\PostReviewService;
use App\Support\Branding;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\HttpException;

/**
 * Lets a client approve a space's posts from a link, without a Zilfu login.
 */
class ClientApprovalController extends Controller
{
    /**
     * Fills in the name the client typed the last time.
     */
    private const NAME_SESSION_KEY = 'approval_client_name';

    public function __construct(private PostReviewService $reviews) {}

    /**
     * Show the posts that wait for approval. An unknown token looks the same as
     * a link that was turned off.
     */
    public function show(Request $request, string $token): Response
    {
        $link = ApprovalLink::findUsable($token);

        $reviews = $link === null ? null : PostReview::query()
            ->where('space_id', $link->space_id)
            ->whereNull('decision')
            ->whereHas('post', fn ($query) => $query->where('status', PostStatus::PendingApproval))
            ->with(['comments', 'post.account', 'post.children.media', 'post.media', 'post.scheduledComments'])
            // The ones that go out first come first, after those without a time.
            ->orderByRaw('scheduled_at is not null')
            ->orderBy('scheduled_at')
            ->orderBy('id')
            ->get();

        return ConnectLinkController::protect(Inertia::render('approve/show', [
            'token' => $link === null ? null : $token,
            'organization_name' => $link?->space->organization?->name,
            'organization_logo' => $link === null ? null : Branding::for($link->space)->logoUrl(),
            'space_name' => $link?->space->name,
            'client_name' => $request->session()->get(self::NAME_SESSION_KEY),
            'reviews' => $reviews === null ? [] : ClientReviewResource::collection($reviews)->resolve($request),
        ]), $request);
    }

    public function approve(ClientDecisionRequest $request, string $token, PostReview $review): RedirectResponse
    {
        return $this->decide($request, $token, $review, function (GuestReviewer $client) use ($review): void {
            $this->reviews->approve($review, $client);
        });
    }

    public function requestChanges(ClientDecisionRequest $request, string $token, PostReview $review): RedirectResponse
    {
        return $this->decide($request, $token, $review, function (GuestReviewer $client) use ($request, $review): void {
            $this->reviews->requestChanges($review, $client, $request->validated('comment'));
        });
    }

    /**
     * @param  callable(GuestReviewer): void  $decide
     */
    private function decide(ClientDecisionRequest $request, string $token, PostReview $review, callable $decide): RedirectResponse
    {
        $link = ApprovalLink::findUsable($token);

        // The page then says that the link no longer works.
        if ($link === null) {
            return redirect()->route('approve.show', $token);
        }

        abort_unless($review->space_id === $link->space_id, 404);

        /**
         * The writer may have taken the post back, changed it and sent it again
         * while the client was reading.
         */
        if ($request->validated('version') !== ClientReviewResource::version($review)) {
            return $this->outdated($token);
        }

        $name = $request->validated('name');
        $request->session()->put(self::NAME_SESSION_KEY, $name);

        try {
            $decide(new GuestReviewer($name));
        } catch (HttpException $e) {
            if ($e->getStatusCode() !== 409) {
                throw $e;
            }

            return $this->outdated($token);
        }

        return redirect()->route('approve.show', $token);
    }

    private function outdated(string $token): RedirectResponse
    {
        return redirect()->route('approve.show', $token)
            ->withErrors(['decision' => 'This post changed while you were looking at it. Please check the list again.']);
    }
}
