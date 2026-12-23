import { Button } from "@zilfu/design/button";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@zilfu/design/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@zilfu/design/dialog";
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from "@zilfu/design/field";
import { Switch } from "@zilfu/design/switch";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import type { Telemetry } from "./telemetry";
import type { ConsentState } from "./types";

export function useConsent(telemetry: Telemetry) {
  return useSyncExternalStore(
    telemetry.subscribe,
    telemetry.getSnapshot,
    telemetry.getServerSnapshot,
  );
}

const CATEGORIES = [
  {
    key: "analytics",
    label: "Analytics",
    description: "Helps us improve Zilfu with usage analytics from PostHog, hosted in the EU.",
  },
  {
    key: "marketing",
    label: "Marketing",
    description: "Measures visits and sign-ups from our Meta ads with the Meta Pixel.",
  },
] as const;

/** Marketing is only offered, and only saved, where a pixel is configured. */
function choiceForAll(telemetry: Telemetry, allowed: boolean): ConsentState {
  return telemetry.asksForMarketing
    ? { analytics: allowed, marketing: allowed }
    : { analytics: allowed };
}

function ConsentSettings({ telemetry, privacyUrl }: { telemetry: Telemetry; privacyUrl: string }) {
  const snapshot = useConsent(telemetry);

  const [choices, setChoices] = useState<ConsentState>(
    snapshot.consent ?? choiceForAll(telemetry, false),
  );

  const categories = CATEGORIES.filter(({ key }) => {
    return key !== "marketing" || telemetry.asksForMarketing;
  });

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader className="pr-6">
        <DialogTitle>Cookie &amp; Privacy Settings</DialogTitle>
        <DialogDescription>
          Choose which cookies Zilfu can use. You can change your preferences at any time from
          Cookie settings.
        </DialogDescription>
      </DialogHeader>
      <FieldGroup className="gap-3">
        <Field orientation="horizontal" className="rounded-lg border p-4">
          <FieldContent>
            <FieldLabel htmlFor="consent-necessary">Strictly necessary</FieldLabel>
            <FieldDescription id="consent-necessary-description">
              Always on for authentication, security, and remembering your workspace.
            </FieldDescription>
          </FieldContent>
          <Switch
            id="consent-necessary"
            aria-describedby="consent-necessary-description"
            checked
            disabled
            className="mt-0.5"
          />
        </Field>
        {categories.map(({ key, label, description }) => {
          return (
            <Field key={key} orientation="horizontal" className="rounded-lg border p-4">
              <FieldContent>
                <FieldLabel htmlFor={`consent-${key}`}>{label}</FieldLabel>
                <FieldDescription id={`consent-${key}-description`}>{description}</FieldDescription>
              </FieldContent>
              <Switch
                id={`consent-${key}`}
                aria-describedby={`consent-${key}-description`}
                checked={choices[key] ?? false}
                onCheckedChange={(checked) => {
                  setChoices((current) => {
                    return { ...current, [key]: checked };
                  });
                }}
                className="mt-0.5"
              />
            </Field>
          );
        })}
      </FieldGroup>
      <p className="text-sm text-muted-foreground">
        See our{" "}
        <a href={privacyUrl} className="underline underline-offset-4 hover:text-foreground">
          Privacy Policy
        </a>{" "}
        for details on our vendors and how we handle your data.
      </p>
      <DialogFooter className="sm:justify-between">
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              telemetry.setConsent(choiceForAll(telemetry, false));
            }}
          >
            Reject all
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              telemetry.setConsent(choiceForAll(telemetry, true));
            }}
          >
            Accept all
          </Button>
        </div>
        <Button
          type="button"
          onClick={() => {
            telemetry.setConsent(choices);
          }}
        >
          Save preferences
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

/** Render once at each application's root; both surfaces use the app's shared UI and theme. */
export function ConsentManager({
  telemetry,
  privacyUrl,
}: {
  telemetry: Telemetry;
  privacyUrl: string;
}) {
  const snapshot = useConsent(telemetry);

  useEffect(() => {
    telemetry.start();

    return telemetry.stop;
  }, [telemetry]);

  if (!snapshot.ready) {
    return null;
  }

  return (
    <Dialog
      open={snapshot.settingsOpen}
      onOpenChange={(open) => {
        if (open) {
          telemetry.openSettings();
        } else {
          telemetry.closeSettings();
        }
      }}
    >
      {!snapshot.consent &&
        createPortal(
          <Card
            className="fixed inset-x-4 bottom-4 z-40 gap-4 shadow-lg sm:right-auto sm:w-96"
            role="region"
            aria-label="Cookie consent"
            hidden={snapshot.settingsOpen}
          >
            <CardHeader>
              <CardTitle>Your privacy choices</CardTitle>
              <CardDescription className="leading-relaxed">
                {telemetry.asksForMarketing
                  ? "We use cookies to keep Zilfu working, understand usage, and measure our ads."
                  : "We use cookies to keep Zilfu working and understand usage."}{" "}
                Choose what to allow. See our{" "}
                <a href={privacyUrl} className="underline underline-offset-4 hover:text-foreground">
                  Privacy Policy
                </a>
                .
              </CardDescription>
            </CardHeader>
            <CardFooter className="flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  telemetry.setConsent(choiceForAll(telemetry, false));
                }}
              >
                Reject
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  telemetry.setConsent(choiceForAll(telemetry, true));
                }}
              >
                Accept
              </Button>
              <DialogTrigger asChild>
                <Button type="button" variant="ghost" size="sm" className="ml-auto">
                  Customize
                </Button>
              </DialogTrigger>
            </CardFooter>
          </Card>,
          document.body,
        )}
      {snapshot.settingsOpen && <ConsentSettings telemetry={telemetry} privacyUrl={privacyUrl} />}
    </Dialog>
  );
}
