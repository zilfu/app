import { RadioGroup, RadioGroupItem } from "@zilfu/design/radio-group";
import { useId } from "react";
import { cn } from "@/shared/lib/utils";
import type { OrganizationRoleKey, OrganizationRoleOption } from "../types";

export function roleLabel(
  role: OrganizationRoleKey | null,
  roles: OrganizationRoleOption[],
): string {
  return (
    roles.find((option) => {
      return option.value === role;
    })?.label ?? "Custom"
  );
}

/** Every role with what it can do. */
export function RolePicker({
  role,
  roles,
  onChange,
}: {
  /** Null for older permissions that match no role. */
  role: OrganizationRoleKey | null;
  roles: OrganizationRoleOption[];
  onChange: (role: OrganizationRoleKey) => void;
}) {
  const id = useId();

  return (
    <RadioGroup
      aria-label="Role"
      value={role ?? ""}
      onValueChange={(value) => {
        return onChange(value as OrganizationRoleKey);
      }}
      className="gap-0 divide-y overflow-hidden rounded-xl border"
    >
      {roles.map((option) => {
        return (
          <label
            key={option.value}
            htmlFor={`${id}-${option.value}`}
            className={cn(
              "flex cursor-pointer items-start gap-3 px-3.5 py-3 transition-colors",
              role === option.value ? "bg-primary/5" : "hover:bg-muted/50",
            )}
          >
            <RadioGroupItem
              value={option.value}
              id={`${id}-${option.value}`}
              aria-describedby={`${id}-${option.value}-description`}
              aria-label={option.label}
              className="mt-0.5"
            />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-sm font-medium">{option.label}</span>
              <span
                id={`${id}-${option.value}-description`}
                className="text-[0.8125rem] leading-snug text-muted-foreground"
              >
                {option.description}
              </span>
            </span>
          </label>
        );
      })}
    </RadioGroup>
  );
}
