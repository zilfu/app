import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarImage,
} from "../../src/components/avatar";
import { Specimen, Specimens, Surface } from "../_shared/specimen";

const meta = {
  title: "Data display/Avatar",
  component: Avatar,
  parameters: {
    docs: {
      description: {
        component:
          "A teammate or a connected account, as a photo with initials underneath while it loads or if it fails. Stack several with `AvatarGroup` to show who is on a post or an approval, and end the stack with `AvatarGroupCount`.",
      },
    },
  },
  args: { size: "default" },
  argTypes: {
    size: { control: "inline-radio", options: ["sm", "default", "lg"] },
    asChild: { control: false },
    className: { control: false },
  },
} satisfies Meta<typeof Avatar>;

export default meta;

type Story = StoryObj<typeof meta>;

const team = [
  { name: "Maya Kim", initials: "MK", role: "Owner", email: "maya@northwind.coffee" },
  { name: "Leo Ortiz", initials: "LO", role: "Editor", email: "leo@northwind.coffee" },
  { name: "Ama Mensah", initials: "AM", role: "Approver", email: "ama@northwind.coffee" },
  { name: "Jonas Berg", initials: "JB", role: "Editor", email: "jonas@northwind.coffee" },
  { name: "Priya Shah", initials: "PS", role: "Viewer", email: "priya@northwind.coffee" },
];

/** A soft gradient, inlined so the story has a photo without a network request. */
const photo = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6c48f"/><stop offset="1" stop-color="#c2410c"/></linearGradient></defs><rect width="64" height="64" fill="url(#g)"/><circle cx="32" cy="26" r="11" fill="#fff" fill-opacity=".85"/><path d="M12 60c2-12 10-18 20-18s18 6 20 18z" fill="#fff" fill-opacity=".85"/></svg>`,
)}`;

export const Playground: Story = {
  render: (args) => {
    return (
      <Avatar {...args}>
        <AvatarFallback>MK</AvatarFallback>
      </Avatar>
    );
  },
};

export const Sizes: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Small, 24px">
          <Avatar size="sm">
            <AvatarImage src={photo} alt="Maya Kim" />
            <AvatarFallback>MK</AvatarFallback>
          </Avatar>
          <Avatar size="sm">
            <AvatarFallback>LO</AvatarFallback>
          </Avatar>
        </Specimen>
        <Specimen label="Default, 32px">
          <Avatar>
            <AvatarImage src={photo} alt="Maya Kim" />
            <AvatarFallback>MK</AvatarFallback>
          </Avatar>
          <Avatar>
            <AvatarFallback>LO</AvatarFallback>
          </Avatar>
        </Specimen>
        <Specimen label="Large, 40px">
          <Avatar size="lg">
            <AvatarImage src={photo} alt="Maya Kim" />
            <AvatarFallback>MK</AvatarFallback>
          </Avatar>
          <Avatar size="lg">
            <AvatarFallback>LO</AvatarFallback>
          </Avatar>
        </Specimen>
      </Specimens>
    );
  },
};

export const Fallback: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Photo">
          <Avatar size="lg">
            <AvatarImage src={photo} alt="Maya Kim" />
            <AvatarFallback>MK</AvatarFallback>
          </Avatar>
        </Specimen>
        <Specimen label="Initials">
          <Avatar size="lg">
            <AvatarFallback>LO</AvatarFallback>
          </Avatar>
        </Specimen>
        <Specimen label="Photo failed">
          <Avatar size="lg">
            <AvatarImage src="/missing-avatar.png" alt="Ama Mensah" />
            <AvatarFallback>AM</AvatarFallback>
          </Avatar>
        </Specimen>
      </Specimens>
    );
  },
};

export const Group: Story = {
  render: () => {
    return (
      <Surface className="w-[26rem]">
        <Specimens>
          {(["sm", "default", "lg"] as const).map((size) => {
            return (
              <Specimen
                key={size}
                label={size === "default" ? "Default" : size === "sm" ? "Small" : "Large"}
              >
                <AvatarGroup>
                  {team.slice(0, 3).map((member, index) => {
                    return (
                      <Avatar key={member.initials} size={size}>
                        {index === 0 && <AvatarImage src={photo} alt={member.name} />}
                        <AvatarFallback>{member.initials}</AvatarFallback>
                      </Avatar>
                    );
                  })}
                  <AvatarGroupCount>+2</AvatarGroupCount>
                </AvatarGroup>
              </Specimen>
            );
          })}
        </Specimens>
      </Surface>
    );
  },
};
