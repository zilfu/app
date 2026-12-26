import { AccountAvatar, type AccountAvatarSize } from "@/components/account-avatar";
import type { InboxComment } from "../types";

/** The commenter's avatar, with the badge of the account's network. */
export function CommentAvatar({
  comment,
  size = "md",
}: {
  comment: InboxComment;
  size?: AccountAvatarSize;
}) {
  return (
    <AccountAvatar
      social={comment.account?.social}
      src={comment.author_avatar}
      name={comment.author_username}
      size={size}
    />
  );
}
