import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@zilfu/design/input-group";
import { CheckIcon, CopyIcon } from "lucide-react";
import { useState } from "react";

/** Copy to the clipboard. Returns whether the browser allowed it. */
async function copyLink(url: string): Promise<boolean> {
  // Missing on plain http.
  if (!navigator.clipboard?.writeText) {
    return false;
  }

  return navigator.clipboard.writeText(url).then(
    () => {
      return true;
    },
    () => {
      return false;
    },
  );
}

/** A read-only link with a copy button. `children` adds more buttons. */
export function LinkField({
  url,
  label,
  children,
}: {
  url: string;
  label: string;
  children?: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (await copyLink(url)) {
      setCopied(true);
      setTimeout(() => {
        return setCopied(false);
      }, 2000);
    }
  };

  return (
    <InputGroup className="min-w-0">
      <InputGroupInput
        readOnly
        value={url}
        aria-label={label}
        onFocus={(e) => {
          return e.currentTarget.select();
        }}
        className="truncate font-mono text-xs text-muted-foreground"
      />
      <InputGroupAddon align="inline-end" className="gap-0.5">
        <InputGroupButton variant="secondary" size="xs" onClick={copy}>
          {copied ? <CheckIcon /> : <CopyIcon />}
          {copied ? "Copied" : "Copy"}
        </InputGroupButton>
        {children}
      </InputGroupAddon>
    </InputGroup>
  );
}
