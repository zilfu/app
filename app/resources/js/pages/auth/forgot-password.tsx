import { Head, useForm } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@zilfu/design/field";
import { Input } from "@zilfu/design/input";
import { LoaderCircleIcon } from "lucide-react";
import { AuthLayout } from "@/layouts/auth-layout";
import { useFormSubmission } from "@/shared/hooks/use-form-submission";

export default function ForgotPassword() {
  const form = useForm({ email: "" });

  const onSubmit = useFormSubmission(() => {
    return form.post("/forgot-password");
  });

  return (
    <>
      <Head title="Forgot your password? — Zilfu" />

      <AuthLayout
        title="Forgot your password?"
        subtitle="Enter your email address and we'll send you a link to choose a new one."
        alternate={{ note: "Remembered it?", label: "Sign in", href: "/signin" }}
      >
        <form onSubmit={onSubmit} className="flex flex-col gap-6">
          <FieldGroup className="gap-5">
            <Field data-invalid={Boolean(form.errors.email)}>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input
                size="lg"
                id="email"
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
                aria-invalid={Boolean(form.errors.email)}
                aria-describedby={form.errors.email ? "email-error" : undefined}
                value={form.data.email}
                onChange={(e) => {
                  return form.setData("email", e.target.value);
                }}
              />
              {form.errors.email && <FieldError id="email-error">{form.errors.email}</FieldError>}
            </Field>
          </FieldGroup>

          <Button type="submit" size="lg" className="w-full" disabled={form.processing}>
            {form.processing && <LoaderCircleIcon className="animate-spin" aria-hidden="true" />}
            {form.processing ? "Sending…" : "Send the link"}
          </Button>
        </form>
      </AuthLayout>
    </>
  );
}
