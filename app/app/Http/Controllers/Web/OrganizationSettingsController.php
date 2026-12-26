<?php

namespace App\Http\Controllers\Web;

use App\Enums\OrganizationRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Organizations\UpdateOrganizationRequest;
use App\Http\Resources\OrganizationInvitationResource;
use App\Http\Resources\OrganizationMemberResource;
use App\Models\Organization;
use App\Services\LogoUploader;
use App\Services\TeamMemberQuota;
use App\Support\Branding;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

/**
 * The organization's settings: its name, timezone, brand and team, which apply
 * to every space it holds.
 */
class OrganizationSettingsController extends Controller
{
    public function show(Request $request): Response|RedirectResponse
    {
        $organization = $this->organizationFor($request);

        /**
         * Someone who can't edit the organization may still be on its team, so
         * send them to a section they can use.
         */
        if (! Gate::allows('update', $organization)) {
            return Gate::allows('manageTeam', $organization)
                ? redirect()->route('settings.organization.team')
                : redirect()->route('posts');
        }

        /**
         * Don't add an `organization` prop here, because it would replace the
         * shared one the sidebar reads.
         */
        return Inertia::render('settings/organization', [
            'branding' => $this->payload($organization),
            'timezone' => $organization->timezone,
            'weekly_digest_enabled' => $organization->weekly_digest_enabled,
        ]);
    }

    /**
     * Show the team of the current space's organization, to its owner and
     * managers.
     */
    public function team(Request $request, TeamMemberQuota $teamQuota): Response
    {
        $organization = $this->organizationFor($request);

        Gate::authorize('viewMembers', $organization);

        $canManageTeam = Gate::allows('manageTeam', $organization);

        return Inertia::render('settings/team', [
            'spaces' => $organization->spaces()->orderBy('name')->get(['id', 'name']),
            'is_owner' => $organization->isOwnedBy($request->user()),
            'can_manage_team' => $canManageTeam,
            'can_invite_members' => $canManageTeam && $teamQuota->canInviteMembers($organization),
            'roles' => OrganizationRole::options(),
            'default_role' => OrganizationRole::default()->value,
            'owner' => $organization->user->only('id', 'name', 'email'),
            'members' => OrganizationMemberResource::collection(
                $organization->allMembers()->orderBy('users.name')->get()
            ),
            'invitations' => OrganizationInvitationResource::collection(
                $canManageTeam
                    ? $organization->invitations()->whereNull('accepted_at')->latest()->get()
                    : collect()
            ),
        ]);
    }

    /**
     * Get the current space's organization, or the user's own when they have no
     * space.
     */
    private function organizationFor(Request $request): Organization
    {
        return $request->attributes->get('space')?->organization
            ?? $request->user()->currentOrganization();
    }

    /**
     * Save the organization and its brand, which are stored apart but edited in
     * one form.
     */
    public function update(UpdateOrganizationRequest $request): RedirectResponse
    {
        $organization = $this->organizationFor($request);

        Gate::authorize('update', $organization);

        $organization->name = $request->validated('name');
        if ($request->has('timezone')) {
            $organization->timezone = $request->validated('timezone');
        }
        if ($request->has('weekly_digest_enabled')) {
            $organization->weekly_digest_enabled = $request->boolean('weekly_digest_enabled');
        }
        $organization->branding = array_merge($organization->branding ?? [], $request->branding());
        $organization->save();

        return redirect()->back()->with('success', 'Organization updated.');
    }

    public function uploadLogo(Request $request, LogoUploader $uploader): RedirectResponse
    {
        $request->validate([
            'file' => ['required', 'image', 'mimes:png,jpg,jpeg,webp,gif', 'max:5120'],
        ]);

        $organization = $this->organizationFor($request);

        Gate::authorize('update', $organization);

        $previous = $organization->branding['logo'] ?? null;

        $organization->branding = array_merge($organization->branding ?? [], [
            'logo' => $uploader->store($request->file('file')),
        ]);
        $organization->save();

        $uploader->delete(is_string($previous) ? $previous : null);

        return redirect()->back()->with('success', 'Logo updated.');
    }

    public function destroyLogo(Request $request, LogoUploader $uploader): RedirectResponse
    {
        $organization = $this->organizationFor($request);

        Gate::authorize('update', $organization);

        $previous = $organization->branding['logo'] ?? null;

        $branding = $organization->branding ?? [];
        unset($branding['logo']);

        $organization->branding = $branding;
        $organization->save();

        $uploader->delete(is_string($previous) ? $previous : null);

        return redirect()->back()->with('success', 'Logo removed.');
    }

    /**
     * Get the stored brand, without the defaults that Branding::for() adds, or
     * saving the form would store those too.
     *
     * @return array{name: string, logo_url: string|null, accent: string|null, footer: string|null, hide_zilfu: bool}
     */
    private function payload(Organization $organization): array
    {
        $branding = $organization->branding ?? [];

        return [
            'name' => $organization->name,
            'logo_url' => Branding::urlFor($branding['logo'] ?? null),
            'accent' => $branding['accent'] ?? null,
            'footer' => $branding['footer'] ?? null,
            'hide_zilfu' => (bool) ($branding['hide_zilfu'] ?? false),
        ];
    }
}
