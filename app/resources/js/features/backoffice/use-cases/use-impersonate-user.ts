import { router } from "@inertiajs/react";

export function useImpersonateUser(userId: number) {
  const impersonate = () => {
    return router.post(`/backoffice/users/${userId}/impersonate`);
  };

  return { impersonate };
}
