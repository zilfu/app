import { useEffect, useRef, useState } from "react";
import type { Account } from "@/shared/types";
import { socialBlock, socialLinks } from "../domain/blocks";
import { displayUrl } from "../domain/urls";
import type { BioBlock } from "../types";
import { useSaveSocialLinks } from "./use-save-social-links";
import type { SocialLink } from "./use-save-social-links";

/** A link with a stable id, for dragging. */
export type SocialIcon = SocialLink & { id: number };

/** Whether an icon leads to the profile of a connected account. */
export function isIconOf(icon: SocialLink, account: Account): boolean {
  return (
    icon.account_id === account.id || displayUrl(icon.url) === displayUrl(account.profile_url ?? "")
  );
}

/** The social icons of the page, which save with each change. */
export function useSocialIcons(blocks: BioBlock[]) {
  const { save } = useSaveSocialLinks();
  const nextId = useRef(0);

  // An icon keeps its id, so that it also keeps the focus after a save.
  const withIds = (links: SocialLink[], current: SocialIcon[] = []): SocialIcon[] => {
    const left = [...current];

    return links.map((link) => {
      const index = left.findIndex((icon) => {
        return icon.platform === link.platform && icon.url === link.url;
      });

      const [known] = index === -1 ? [] : left.splice(index, 1);

      return { ...link, id: known?.id ?? nextId.current++ };
    });
  };

  const [icons, setIcons] = useState<SocialIcon[]>(() => {
    return withIds(socialLinks(blocks));
  });

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIcons((current) => {
      return withIds(socialLinks(blocks), current);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocks]);

  const change = (updated: SocialIcon[]) => {
    setIcons(updated);
    setError(null);

    const links = updated.map(({ platform, url, account_id }) => {
      return { platform, url, account_id };
    });

    save(socialBlock(blocks), links, {
      onError: (errors) => {
        setError(Object.values(errors)[0] ?? "Could not save social links.");
        setIcons(withIds(socialLinks(blocks)));
      },
    });
  };

  const add = (link: SocialLink) => {
    return change([...icons, { ...link, id: nextId.current++ }]);
  };

  const hasIcon = (account: Account) => {
    return icons.some((icon) => {
      return isIconOf(icon, account);
    });
  };

  /** Add the icon of a connected account, or take it off. */
  const toggleAccount = (account: Account) => {
    if (!hasIcon(account)) {
      return add({
        platform: account.social,
        url: account.profile_url ?? "",
        account_id: account.id,
      });
    }

    return change(
      icons.filter((icon) => {
        return !isIconOf(icon, account);
      }),
    );
  };

  return { icons, error, change, add, hasIcon, toggleAccount };
}
