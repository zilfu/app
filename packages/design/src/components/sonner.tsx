import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

/**
 * Sonner styled as a level-2 surface: a white popover with the shared
 * hairline, `rounded-xl` and `shadow-lg`. Sonner injects its own CSS with
 * attribute selectors, so the overrides below are marked important.
 */
const Toaster = ({ theme = "light", ...props }: ToasterProps) => {
  return (
    <Sonner
      theme={theme}
      className="toaster group font-sans!"
      icons={{
        success: <CircleCheckIcon className="size-4 text-primary" />,
        info: <InfoIcon className="size-4 text-muted-foreground" />,
        warning: <TriangleAlertIcon className="size-4 text-destructive" />,
        error: <OctagonXIcon className="size-4 text-destructive" />,
        loading: <Loader2Icon className="size-4 animate-spin text-muted-foreground" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "color-mix(in oklab, var(--foreground) 10%, transparent)",
          "--border-radius": "calc(var(--radius) * 1.4)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast gap-2.5! px-4! py-3.5! text-sm! shadow-lg! items-start!",
          icon: "mt-0.5!",
          content: "self-center!",
          title: "font-medium! leading-5!",
          description: "text-muted-foreground! leading-5!",
          actionButton:
            "h-7! self-center! rounded-md! bg-primary! px-2.5! text-xs! font-medium! text-primary-foreground!",
          cancelButton:
            "h-7! self-center! rounded-md! bg-muted! px-2.5! text-xs! font-medium! text-foreground!",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
