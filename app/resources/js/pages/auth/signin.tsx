import { Head, Link, useForm } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { Field, FieldError, FieldGroup, FieldLabel, FieldSeparator } from "@zilfu/design/field";
import { Input } from "@zilfu/design/input";
import { LoaderCircleIcon } from "lucide-react";
import { GoogleButton } from "@/features/auth";
import { AuthLayout } from "@/layouts/auth-layout";
import { useFormSubmission } from "@/shared/hooks/use-form-submission";

export default function SignIn({
  can_sign_up,
  google_sign_in,
}: {
  can_sign_up: boolean;
  google_sign_in: boolean;
}) {
  const form = useForm({ email: "", password: "" });

  const onSubmit = useFormSubmission(() => {
    return form.post("/signin", {
      onFinish: () => {
        return form.reset("password");
      },
    });
  });

  return (
    <>
      <Head title="Sign in — Zilfu">
        <meta
          name="description"
          content="Sign in to Zilfu to schedule, queue, and trigger posts across every channel."
        />
      </Head>

      <AuthLayout
        title="Welcome back"
        subtitle="Sign in to your Zilfu account to pick up where you left off."
        alternate={
          can_sign_up ? { note: "New to Zilfu?", label: "Sign up", href: "/signup" } : undefined
        }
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

            <Field data-invalid={Boolean(form.errors.password)}>
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Link
                  href="/forgot-password"
                  className="rounded-sm text-sm text-muted-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  Forgot password?
                </Link>
              </div>
              <Input
                size="lg"
                id="password"
                type="password"
                name="password"
                autoComplete="current-password"
                required
                aria-invalid={Boolean(form.errors.password)}
                aria-describedby={form.errors.password ? "password-error" : undefined}
                value={form.data.password}
                onChange={(e) => {
                  return form.setData("password", e.target.value);
                }}
              />
              {form.errors.password && (
                <FieldError id="password-error">{form.errors.password}</FieldError>
              )}
            </Field>
          </FieldGroup>

          <Button type="submit" size="lg" className="w-full" disabled={form.processing}>
            {form.processing && <LoaderCircleIcon className="animate-spin" aria-hidden="true" />}
            {form.processing ? "Signing in…" : "Sign in"}
          </Button>

          {google_sign_in && (
            <>
              <FieldSeparator className="my-0 [&_[data-slot=field-separator-content]]:bg-card">
                Or continue with
              </FieldSeparator>

              <GoogleButton label="Continue with Google" />
            </>
          )}
        </form>
      </AuthLayout>
    </>
  );
}
