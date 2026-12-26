import { usePage } from "@inertiajs/react";
import { PLATFORMS, type Platform } from "./registry";

/**
 * Get the platforms that can be connected.
 *
 * The server decides, in OAuthManager::isEnabled().
 */
export function useConnectableSocials(): Platform[] {
  const { connect_socials } = usePage().props;

  return PLATFORMS.filter((platform) => {
    return connect_socials.includes(platform.id);
  });
}
