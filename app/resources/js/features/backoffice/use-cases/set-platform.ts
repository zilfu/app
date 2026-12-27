import { router } from "@inertiajs/react";

/** Turn a social platform on or off, for a user or for everyone. */
export function setPlatform(id: string, enabled: boolean, userId?: number) {
  const url =
    userId === undefined
      ? `/backoffice/platforms/${id}`
      : `/backoffice/users/${userId}/platforms/${id}`;

  return router.post(url, { enabled }, { preserveScroll: true });
}
