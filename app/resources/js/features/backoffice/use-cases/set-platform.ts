import { router } from "@inertiajs/react";

/** Turn a social platform on or off for everyone. */
export function setPlatform(id: string, enabled: boolean) {
  return router.post(`/backoffice/platforms/${id}`, { enabled }, { preserveScroll: true });
}
