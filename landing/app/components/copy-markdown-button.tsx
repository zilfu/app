import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { buttonClass } from "~/components/ui/button";

/** Copies a docs page as Markdown, ready to paste into an AI assistant. */
export function CopyMarkdownButton({ href }: { href: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    // A promise, because Safari blocks the clipboard after an await.
    const text = fetch(href).then(async (response) => {
      if (!response.ok) {
        throw new Error(`Could not load ${href}`);
      }

      return new Blob([await response.text()], { type: "text/plain" });
    });

    try {
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": text })]);
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
      }, 1800);
    } catch {
      // The browser blocked the clipboard, or the page couldn't be loaded.
    }
  }

  const Icon = copied ? Check : Copy;

  return (
    <button type="button" className={buttonClass("sky", "sm")} onClick={copy}>
      <Icon aria-hidden />
      <span aria-live="polite">{copied ? "Copied" : "Copy as Markdown"}</span>
    </button>
  );
}
