import * as Sentry from "@sentry/react";

/** Add the user's id to error reports, and nothing else about them. */

type AuthProps = { auth?: { user?: { id: number | string } | null } };

let lastUserId: string | null = null;

export function syncSentryIdentity(props: Record<string, unknown>): void {
  const { auth } = props as AuthProps;

  // A response without this prop doesn't mean that the user has signed out.
  if (auth === undefined) {
    return;
  }

  const id = auth.user ? String(auth.user.id) : null;

  if (id === lastUserId) {
    return;
  }

  lastUserId = id;
  Sentry.setUser(id === null ? null : { id });
}
