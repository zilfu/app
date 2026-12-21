import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect } from "react";
import { toast } from "sonner";
import { Button } from "../../src/components/button";
import { Toaster } from "../../src/components/sonner";
import { Specimen, Specimens } from "../_shared/specimen";

const meta = {
  title: "Feedback/Toast",
  component: Toaster,
  parameters: {
    docs: {
      description: {
        component:
          "A short confirmation that appears in the corner and dismisses itself. Use it after an action, such as publishing or deleting a post. For problems the user must fix before moving on, use an alert on the page.",
      },
      story: { inline: false, height: "420px" },
    },
  },
  args: { position: "bottom-right" },
  argTypes: {
    position: {
      control: "select",
      options: [
        "top-left",
        "top-center",
        "top-right",
        "bottom-left",
        "bottom-center",
        "bottom-right",
      ],
    },
    className: { control: false },
    icons: { control: false },
    toastOptions: { control: false },
    style: { control: false },
  },
} satisfies Meta<typeof Toaster>;

export default meta;

type Story = StoryObj<typeof meta>;

function publish() {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, 2000);
  });
}

export const Types: Story = {
  render: (args) => {
    return (
      <>
        <Specimens>
          <Specimen label="Default">
            <Button
              variant="outline"
              onClick={() => {
                return toast("Post moved to Monday, 9:00 AM");
              }}
            >
              Move post
            </Button>
          </Specimen>
          <Specimen label="Success">
            <Button
              variant="outline"
              onClick={() => {
                return toast.success("Post published to Instagram");
              }}
            >
              Publish post
            </Button>
          </Specimen>
          <Specimen label="Error">
            <Button
              variant="outline"
              onClick={() => {
                return toast.error("Could not publish to LinkedIn");
              }}
            >
              Publish to LinkedIn
            </Button>
          </Specimen>
          <Specimen label="With description">
            <Button
              variant="outline"
              onClick={() => {
                return toast.success("Sent for approval", {
                  description: "Maya will review it before Friday.",
                });
              }}
            >
              Request approval
            </Button>
          </Specimen>
          <Specimen label="With action">
            <Button
              variant="outline"
              onClick={() => {
                return toast("Post deleted", {
                  action: {
                    label: "Undo",
                    onClick: () => {
                      return toast("Post restored");
                    },
                  },
                });
              }}
            >
              Delete post
            </Button>
          </Specimen>
          <Specimen label="Promise">
            <Button
              variant="outline"
              onClick={() => {
                return toast.promise(publish(), {
                  loading: "Publishing to 3 channels…",
                  success: "Published to Instagram, LinkedIn and X",
                  error: "Could not publish",
                });
              }}
            >
              Publish everywhere
            </Button>
          </Specimen>
        </Specimens>
        <Toaster {...args} />
      </>
    );
  },
};

function OpenToasts(props: React.ComponentProps<typeof Toaster>) {
  useEffect(() => {
    toast.success("Post published to Instagram", { duration: Infinity });
    toast("Post deleted", {
      duration: Infinity,
      action: { label: "Undo", onClick: () => {} },
    });
    toast.error("Could not publish to LinkedIn", {
      duration: Infinity,
      description: "The connection expired. Reconnect it to retry.",
    });

    return () => {
      toast.dismiss();
    };
  }, []);

  return <Toaster expand {...props} />;
}

export const Open: Story = {
  render: (args) => {
    return <OpenToasts {...args} />;
  },
};
