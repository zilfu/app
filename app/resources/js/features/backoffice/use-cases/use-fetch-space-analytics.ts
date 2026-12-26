import { router } from "@inertiajs/react";

export function useFetchSpaceAnalytics(spaceId: number) {
  const fetchAnalytics = () => {
    return router.post(`/backoffice/spaces/${spaceId}/fetch-analytics`, undefined, {
      preserveScroll: true,
    });
  };

  return { fetchAnalytics };
}
