import { Field, FieldContent, FieldDescription, FieldError, FieldLabel } from "@zilfu/design/field";
import type { ReactNode } from "react";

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
      {/* A container, because the panel is narrower than the window. */}
      {children && <div className="@container flex flex-col gap-4">{children}</div>}
    </section>
  );
}

export function SettingsRows({ children }: { children: ReactNode }) {
  return <div className="@container/field-group flex flex-col divide-y">{children}</div>;
}

/** A setting, with its control on the right, or below it in a narrow panel. */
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
  /** Whether the control always stays on the right. */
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
