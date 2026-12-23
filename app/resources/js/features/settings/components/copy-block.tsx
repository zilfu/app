import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@zilfu/design/input-group";
import { CheckIcon, CopyIcon } from "lucide-react";
import { useState } from "react";

/**
 * A row of code with its own copy button, so the tick lands on the button that
 * was actually pressed rather than every button on the card at once.
 *
 * `onCopy` is for the rows that carry the key: they cannot copy what is on
 * screen, because what is on screen is masked.
 */
export function CopyBlock({
  label,
  value,
  onCopy,
}: {
  label: string;
  value: string;
  onCopy?: () => Promise<boolean>;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const ok = onCopy
      ? await onCopy()
      : await navigator.clipboard.writeText(value).then(
          () => {
            return true;
          },
          () => {
            return false;
          },
        );

    if (ok) {
      setCopied(true);
      setTimeout(() => {
        return setCopied(false);
      }, 2000);
    }
  };

  const button = (
    <InputGroupButton
      size="icon-xs"
      aria-label={copied ? `${label} copied` : `Copy ${label}`}
      onClick={copy}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
    </InputGroupButton>
  );

  // One line reads as a read-only field; a snippet keeps its line breaks in a
  // code block that wears the same field frame, with the copy button in its corner.
  if (!value.includes("\n")) {
    return (
      <InputGroup>
        <InputGroupInput
          readOnly
          value={value}
          aria-label={label}
          className="font-mono text-xs md:text-xs"
        />
        <InputGroupAddon align="inline-end">{button}</InputGroupAddon>
      </InputGroup>
    );
  }

  return (
    <InputGroup className="h-auto items-start bg-muted dark:bg-muted">
      <pre className="min-w-0 flex-1 overflow-x-auto py-2 pl-2.5 font-mono text-xs leading-relaxed">
        <code>{value}</code>
      </pre>
      <InputGroupAddon align="inline-end" className="py-0.5">
        {button}
      </InputGroupAddon>
    </InputGroup>
  );
}
