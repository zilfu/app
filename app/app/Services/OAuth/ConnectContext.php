<?php

namespace App\Services\OAuth;

use App\Models\Account;
use App\Models\ConnectLink;
use App\Models\Space;
use App\Models\User;
use Illuminate\Http\RedirectResponse;

/**
 * Who a connection is made for: a signed-in member, or a client using a
 * ConnectLink without a Zilfu login.
 *
 * It decides who authorizes the connection and where the person lands
 * afterwards.
 */
final class ConnectContext
{
    private function __construct(
        public readonly Space $space,
        public readonly ?User $member,
        public readonly ?ConnectLink $link,
    ) {}

    public static function member(Space $space, User $user): self
    {
        return new self($space, $user, null);
    }

    public static function link(ConnectLink $link): self
    {
        return new self($link->space, null, $link);
    }

    public function isGuest(): bool
    {
        return $this->link !== null;
    }

    /**
     * @param  string|array{title: string, description: string}  $message
     */
    public function fail(string|array $message): RedirectResponse
    {
        return $this->isGuest()
            ? $this->landing()->with('connect_error', $message)
            : $this->landing()->with('oauth_error', $message);
    }

    /**
     * @param  list<Account>  $accounts  what was written, so a client can be shown exactly what they shared
     */
    public function succeed(string $message, ?string $redirectTo = null, array $accounts = []): RedirectResponse
    {
        if ($this->isGuest()) {
            return $this->landing()
                ->with('connect_success', $message)
                ->with('connect_accounts', array_map(fn (Account $account): int => $account->id, $accounts));
        }

        return redirect($redirectTo ?: route('settings.accounts'))->with('oauth_success', $message);
    }

    /**
     * Get where the person returns to: a member to their accounts, a client to
     * their link page.
     */
    public function landing(): RedirectResponse
    {
        return $this->isGuest()
            ? redirect()->to($this->link->url())
            : redirect()->route('settings.accounts');
    }
}
