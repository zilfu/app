import { Field, FieldContent, FieldDescription, FieldError, FieldLabel } from "@zilfu/design/field";
import type { ReactNode } from "react";

/** One box of settings, used by every section so they read as the same kind of thing. */
export function SettingsPanel({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-base font-medium">{title}</h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions}
      </div>
      {/* A container of its own, so what is inside can follow the panel's width:
          beside the settings list a panel is narrow on a wide screen too. */}
      {children && <div className="@container flex flex-col gap-4">{children}</div>}
    </section>
  );
}

/** The rows of a panel, with a line between them. */
export function SettingsRows({ children }: { children: ReactNode }) {
  return <div className="@container/field-group flex flex-col divide-y">{children}</div>;
}

/**
 * One setting: what it is on the left, its control on the right. In a narrow
 * panel the control drops below, except a switch, which always fits beside.
 */
export function SettingsRow({
  label,
  htmlFor,
  description,
  error,
  inline = false,
  children,
}: {
  label: string;
  htmlFor?: string;
  description?: string;
  error?: string;
  /** The control is small enough to stay beside the label at any width. */
  inline?: boolean;
  children: ReactNode;
}) {
  return (
    <Field
      orientation={inline ? "horizontal" : "responsive"}
      data-invalid={error ? true : undefined}
      className="py-4 first:pt-1 last:pb-0"
    >
      <FieldContent>
        <FieldLabel htmlFor={htmlFor}>{label}</FieldLabel>
        {description && <FieldDescription>{description}</FieldDescription>}
        {error && <FieldError>{error}</FieldError>}
      </FieldContent>
      <div className="shrink-0">{children}</div>
    </Field>
  );
}
