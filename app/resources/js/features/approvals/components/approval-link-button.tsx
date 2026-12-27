import { Link, router } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { InputGroupButton } from "@zilfu/design/input-group";
import { Popover, PopoverContent, PopoverTrigger } from "@zilfu/design/popover";
import { BanIcon, LinkIcon, RefreshCwIcon } from "lucide-react";
import { useState } from "react";
import { LinkField } from "@/components/link-field";
import type { ApprovalLinkState } from "../types";

/** Creates, copies and turns off the link through which clients approve posts. */
export function ApprovalLinkButton({
  spaceId,
  state,
}: {
  spaceId: number | string;
  state: ApprovalLinkState;
}) {
  const [pending, setPending] = useState(false);
  const { available, can_upgrade, url } = state;
  const endpoint = `/spaces/${spaceId}/approval-link`;

  const options = {
    only: ["approval_link", "flash"],
    preserveScroll: true,
    preserveState: true,
    onStart: () => {
      return setPending(true);
    },
    onFinish: () => {
      return setPending(false);
    },
  };

  const create = () => {
    return router.post(endpoint, {}, options);
  };

  const turnOff = () => {
    return router.delete(endpoint, options);
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">
          <LinkIcon /> Approval link
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-96 max-w-[calc(100vw-2rem)] flex-col gap-3">
        <p className="text-sm text-pretty text-muted-foreground">
          {available
            ? "Clients who open this link can approve the posts that are waiting here, or ask for changes. They don't need an account."
            : can_upgrade
              ? "Let clients approve posts from a link, without an account. Available on paid plans."
              : "Let clients approve posts from a link, without an account. Ask the workspace owner to upgrade to a paid plan."}
        </p>

        {available && url === null && (
          <Button size="sm" className="self-start" disabled={pending} onClick={create}>
            Create link
          </Button>
        )}

        {available && url !== null && (
          <LinkField url={url} label="Approval link">
            <span aria-hidden className="mx-1 h-4 w-px bg-border" />
            <InputGroupButton
              size="icon-xs"
              disabled={pending}
              onClick={create}
              title="Replace link (the current one stops working)"
              aria-label="Replace link"
            >
              <RefreshCwIcon />
            </InputGroupButton>
            <InputGroupButton
              size="icon-xs"
              disabled={pending}
              onClick={turnOff}
              title="Turn off link"
              aria-label="Turn off link"
              className="hover:bg-destructive/10 hover:text-destructive"
            >
              <BanIcon />
            </InputGroupButton>
          </LinkField>
        )}

        {!available && can_upgrade && (
          <Button asChild size="sm" variant="outline" className="self-start">
            <Link href="/settings/subscription">Upgrade</Link>
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}
