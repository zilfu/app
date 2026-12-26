import { type Platform, platformNetwork } from "@/shared/platforms/registry";
import { useSocials } from "@/shared/platforms/use-socials";

/** Get the platform's record. */
export function useSocial(social?: string): Platform | undefined {
  const { socials } = useSocials();

  return social
    ? socials.find((s) => {
        return s.id === social;
      })
    : undefined;
}

/** Get the name of the network, such as "Facebook" and not "Facebook Page". */
export function useSocialNetwork(social?: string): string | undefined {
  const platform = useSocial(social);

  return platform ? platformNetwork(platform) : undefined;
}
