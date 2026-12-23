import type { Meta, StoryObj } from "@storybook/react-vite";
import { UserPlusIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "../../src/components/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../src/components/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "../../src/components/field";
import { Input } from "../../src/components/input";
import { Select } from "../../src/components/select";

const meta = {
  title: "Overlays/Dialog",
  component: Dialog,
  parameters: {
    docs: {
      description: {
        component:
          "A modal window for a short, focused task, usually a small form. Use a `Sheet` when the task needs more room or should keep the page in view, and an `Alert dialog` when all you need is a yes or no.",
      },
    },
  },
  argTypes: {
    open: { control: false },
    defaultOpen: { control: false },
    onOpenChange: { control: false },
    children: { control: false },
  },
} satisfies Meta<typeof Dialog>;

export default meta;

type Story = StoryObj<typeof meta>;

const roles = [
  { value: "editor", label: "Editor" },
  { value: "approver", label: "Approver" },
  { value: "admin", label: "Admin" },
];

function InviteForm() {
  const [role, setRole] = useState("editor");

  return (
    <>
      <DialogHeader>
        <DialogTitle>Invite a teammate</DialogTitle>
        <DialogDescription>
          They get an email with a link to join the Northwind workspace.
        </DialogDescription>
      </DialogHeader>
      <FieldGroup className="gap-5">
        <Field>
          <FieldLabel htmlFor="invite-email">Email</FieldLabel>
          <Input id="invite-email" type="email" placeholder="maya@northwind.co" />
        </Field>
        <Field>
          <FieldLabel htmlFor="invite-role">Role</FieldLabel>
          <Select id="invite-role" value={role} onValueChange={setRole} options={roles} />
          <FieldDescription>
            Editors draft and schedule. Approvers sign off before posts go live.
          </FieldDescription>
        </Field>
      </FieldGroup>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">Cancel</Button>
        </DialogClose>
        <Button>Send invite</Button>
      </DialogFooter>
    </>
  );
}

export const Default: Story = {
  parameters: { docs: { story: { inline: false, height: "520px" } } },
  render: () => {
    return (
      <Dialog defaultOpen>
        <DialogTrigger asChild>
          <Button variant="outline">
            <UserPlusIcon data-icon="inline-start" />
            Invite a teammate
          </Button>
        </DialogTrigger>
        <DialogContent
          // Showcase only: keep focus off the first field so the story loads clean.
          onOpenAutoFocus={(event) => {
            return event.preventDefault();
          }}
        >
          <InviteForm />
        </DialogContent>
      </Dialog>
    );
  },
};
export const WithTrigger: Story = {
  name: "With trigger",
  parameters: {
    docs: {
      description: {
        story:
          "Closed until the trigger is pressed. Escape, the close button or a click outside dismiss it, and focus returns to the trigger.",
      },
    },
  },
  render: () => {
    return (
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline">
            <UserPlusIcon data-icon="inline-start" />
            Invite a teammate
          </Button>
        </DialogTrigger>
        <DialogContent>
          <InviteForm />
        </DialogContent>
      </Dialog>
    );
  },
};
