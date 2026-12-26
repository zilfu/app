import { useState } from "react";
import { useUpdateBioPage } from "./use-update-bio-page";

/** Put the page online, or take it offline. */
export function usePublishBioPage() {
  const { update } = useUpdateBioPage();
  const [isUpdating, setIsUpdating] = useState(false);

  const publish = (is_enabled: boolean) => {
    setIsUpdating(true);
    update(
      { is_enabled },
      {
        onFinish: () => {
          return setIsUpdating(false);
        },
      },
    );
  };

  return { isUpdating, publish };
}
