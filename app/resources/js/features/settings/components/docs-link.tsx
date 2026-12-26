import type { ReactNode } from "react";

/** A link to the docs, in a new tab. */
export function DocsLink({ path, children }: { path: string; children: ReactNode }) {
  return (
    <a
      href={`https://zilfu.app/docs/${path}`}
      target="_blank"
      rel="noreferrer"
      className="font-medium text-foreground underline underline-offset-4"
    >
      {children}
    </a>
  );
}
