import { router, useForm, usePage } from "@inertiajs/react";
import { Button } from "@zilfu/design/button";
import { Input } from "@zilfu/design/input";
import { SettingsPage, SettingsPanel, SettingsRow, SettingsRows } from "@/features/settings";
import { settingsLayout } from "@/layouts/settings-layout";
import { useConfirmation } from "@/shared/hooks/use-confirmation";
import { useFormSubmission } from "@/shared/hooks/use-form-submission";
import { useSpace } from "@/shared/hooks/use-space";
import type { Space } from "@/shared/types";

interface Props {
  space: Pick<Space, "id" | "name">;
  can_delete_space: boolean;
}

function SpaceSettings({ space, can_delete_space }: Props) {
  const { errors } = usePage().props;
  const { confirm } = useConfirmation();
  const { spaces, setSpace } = useSpace();
  const spaceForm = useForm({ name: space.name });

  const onUpdateSpace = useFormSubmission(() => {
    spaceForm.put(`/spaces/${space.id}`);
  });

  const onDeleteSpace = async () => {
    if (
      await confirm({
        message: `Delete "${space.name}"?`,
        description: "The workspace is deleted along with its accounts, posts and schedule.",
        confirmLabel: "Delete",
        destructive: true,
      })
    ) {
      const remaining = spaces.filter((s) => {
        return s.id !== space.id;
      });

      if (remaining.length > 0) {
        setSpace(remaining[0].id, { reload: false });
      }

      router.delete(`/spaces/${space.id}`);
    }
  };

  return (
    <SettingsPage
      section="general"
      title="General"
      description="The name of this workspace, and deleting it."
    >
      <form onSubmit={onUpdateSpace} className="flex flex-col gap-6">
        <SettingsPanel title="Workspace">
          <SettingsRows>
            <SettingsRow
              label="Name"
              htmlFor="space-name"
              description="Shown in the sidebar and to everyone in it."
              error={spaceForm.errors.name}
            >
              <Input
                id="space-name"
                type="text"
                placeholder="e.g. My Brand"
                className="@md/field-group:w-65"
                value={spaceForm.data.name}
                onChange={(e) => {
                  return spaceForm.setData("name", e.target.value);
                }}
              />
            </SettingsRow>
          </SettingsRows>
        </SettingsPanel>
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={spaceForm.processing}>
            Save changes
          </Button>
          {spaceForm.isDirty && (
            <span className="text-xs text-muted-foreground">Unsaved changes</span>
          )}
        </div>
      </form>

      {can_delete_space && (
        <SettingsPanel
          title="Delete workspace"
          description="Deletes it for good, with its accounts, posts and schedule."
          actions={
            <Button type="button" variant="destructive" onClick={onDeleteSpace}>
              Delete workspace
            </Button>
          }
        >
          {errors.space && <p className="text-sm text-destructive">{errors.space}</p>}
        </SettingsPanel>
      )}
    </SettingsPage>
  );
}

SpaceSettings.layout = settingsLayout;

export default SpaceSettings;
