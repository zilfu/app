import { Button } from "@zilfu/design/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@zilfu/design/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@zilfu/design/field";
import { useFormSubmission } from "@/shared/hooks/use-form-submission";
import { isAddress } from "../domain/address";
import type { BioPage } from "../types";
import { useChangeBioAddress } from "../use-cases/use-change-bio-address";
import { AddressInput } from "./address-input";

interface Props {
  bioPage: BioPage;
  addressPrefix: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function BioAddressDialog({ open, onOpenChange, ...props }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <AddressForm
          {...props}
          onClose={() => {
            return onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

/** Mounted with the dialog, so it always starts from the current address. */
function AddressForm({
  bioPage,
  addressPrefix,
  onClose,
}: Pick<Props, "bioPage" | "addressPrefix"> & { onClose: () => void }) {
  const { form, submit } = useChangeBioAddress(bioPage);
  const { slug } = form.data;

  const onSubmit = useFormSubmission(() => {
    submit({ onSuccess: onClose });
  });

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>Change address</DialogTitle>
        <DialogDescription>
          The old address stops working right away, so update your profiles too.
        </DialogDescription>
      </DialogHeader>
      <Field data-invalid={form.errors.slug ? true : undefined}>
        <FieldLabel htmlFor="bio-address">Address</FieldLabel>
        <AddressInput
          id="bio-address"
          prefix={addressPrefix}
          value={slug}
          invalid={form.errors.slug !== undefined}
          onChange={(value) => {
            return form.setData("slug", value);
          }}
        />
        <FieldDescription>At least 2 lowercase letters, numbers or hyphens.</FieldDescription>
        <FieldError>{form.errors.slug}</FieldError>
      </Field>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={form.processing || slug === bioPage.slug || !isAddress(slug)}
        >
          Change address
        </Button>
      </DialogFooter>
    </form>
  );
}
