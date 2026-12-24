import { Head, Link, router, useForm } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { Field, FieldError, FieldLabel } from "@zilfu/design/field";
import { Input } from "@zilfu/design/input";
import { LoaderCircleIcon, MailIcon } from "lucide-react";
import { useState } from "react";
import { AuthLayout } from "@/layouts/auth-layout";
import { useFormSubmission } from "@/shared/hooks/use-form-submission";

const CODE_LENGTH = 6;

interface VerifyEmailProps {
  email: string;
}

/**
 * Where an email signup confirms its address, with the code from the email or
 * the link next to it. Confirming is what starts the free trial, so this is
 * the step between signing up and the app.
 */
export default function VerifyEmail({ email }: VerifyEmailProps) {
  const [sending, setSending] = useState(false);
  const form = useForm({ code: "" });

  const onSubmit = useFormSubmission(() => {
    return form.post("/email/verify");
  });

  const resend = () => {
    router.post(
      "/email/verification-notification",
      {},
      {
        preserveScroll: true,
        onStart: () => {
          return setSending(true);
        },
        onFinish: () => {
          return setSending(false);
        },
      },
    );
  };

  return (
    <>
      <Head title="Confirm your email — Zilfu" />

      <AuthLayout title="Check your email" subtitle="Confirm your email address to start for free.">
        <div className="flex items-start gap-3 rounded-lg border bg-muted/40 p-4 text-sm">
          <MailIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <p>
            We sent a code to <span className="font-medium">{email}</span>. Enter it below, or open
            the link in the email on this device.
          </p>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-5">
          <Field data-invalid={Boolean(form.errors.code)}>
            <FieldLabel htmlFor="code">Code</FieldLabel>
            <Input
              size="lg"
              id="code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              required
              aria-invalid={Boolean(form.errors.code)}
              aria-describedby={form.errors.code ? "code-error" : undefined}
              value={form.data.code}
              onChange={(e) => {
                // Not maxLength: it would cut a code pasted with spaces before they are removed.
                return form.setData(
                  "code",
                  e.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH),
                );
              }}
            />
            {form.errors.code && <FieldError id="code-error">{form.errors.code}</FieldError>}
          </Field>

          <Button type="submit" size="lg" className="w-full" disabled={form.processing}>
            {form.processing && <LoaderCircleIcon className="animate-spin" aria-hidden="true" />}
            {form.processing ? "Confirming…" : "Confirm email"}
          </Button>
        </form>

        <Button size="lg" variant="outline" className="w-full" onClick={resend} disabled={sending}>
          {sending && <LoaderCircleIcon className="animate-spin" aria-hidden="true" />}
          {sending ? "Sending…" : "Send a new code"}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          Wrong address?{" "}
          <Link
            href="/signout"
            method="post"
            as="button"
            className="rounded-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            Sign out
          </Link>
        </p>
      </AuthLayout>
    </>
  );
}
