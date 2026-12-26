/**
 * Direct message ceilings. Mirrors StoreInboxReplyRequest::MESSAGE_LIMITS.
 * Instagram counts bytes, so its 1000 is an upper bound in characters and the
 * server has the final say.
 */
export const MESSAGE_LIMITS: Record<string, number> = {
  instagram: 1000,
  facebook: 2000,
};

export function messageLimitForSocial(social: string): number {
  return MESSAGE_LIMITS[social] ?? 1000;
}

/** Whether the platform still accepts a reply, given when the window closes. */
export function replyWindowOpen(
  endsAt: string | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!endsAt) {
    return false;
  }

  return new Date(endsAt).getTime() > now.getTime();
}
