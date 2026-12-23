import { Head, useForm } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@zilfu/design/field";
import { Input } from "@zilfu/design/input";
import { LoaderCircleIcon } from "lucide-react";
import { AuthLayout } from "@/layouts/auth-layout";
import { useFormSubmission } from "@/shared/hooks/use-form-submission";

interface ResetPasswordProps {
  token: string;
  email: string;
}

/** Where the emailed link lands. */
export default function ResetPassword({ token, email }: ResetPasswordProps) {
  const form = useForm({ token, email, password: "" });

  const onSubmit = useFormSubmission(() => {
    return form.post("/reset-password", {
      onFinish: () => {
        return form.reset("password");
      },
    });
  });

  return (
    <>
      <Head title="Choose a new password — Zilfu" />

      <AuthLayout
        title="Choose a new password"
        subtitle="You'll be signed out on every device, then sign in with the new one."
      >
        <form onSubmit={onSubmit} className="flex flex-col gap-6">
          <FieldGroup className="gap-5">
            {/* Shown for the reader and for password managers; the link decides the address. */}
            <Field data-invalid={Boolean(form.errors.email)}>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                size="lg"
                id="email"
                type="email"
                name="email"
                autoComplete="username"
                readOnly
                aria-invalid={Boolean(form.errors.email)}
                aria-describedby={form.errors.email ? "email-error" : undefined}
                value={form.data.email}
              />
              {form.errors.email && <FieldError id="email-error">{form.errors.email}</FieldError>}
            </Field>

            <Field data-invalid={Boolean(form.errors.password)}>
              <FieldLabel htmlFor="password">New password</FieldLabel>
              <Input
                size="lg"
                id="password"
                type="password"
                name="password"
                autoComplete="new-password"
                required
                minLength={8}
                aria-invalid={Boolean(form.errors.password)}
                aria-describedby={
                  form.errors.password ? "password-hint password-error" : "password-hint"
                }
                value={form.data.password}
                onChange={(e) => {
                  return form.setData("password", e.target.value);
                }}
              />
              <FieldDescription id="password-hint">Use at least 8 characters.</FieldDescription>
              {form.errors.password && (
                <FieldError id="password-error">{form.errors.password}</FieldError>
              )}
            </Field>
          </FieldGroup>

          <Button type="submit" size="lg" className="w-full" disabled={form.processing}>
            {form.processing && <LoaderCircleIcon className="animate-spin" aria-hidden="true" />}
            {form.processing ? "Saving…" : "Save the new password"}
          </Button>
        </form>
      </AuthLayout>
    </>
  );
}
