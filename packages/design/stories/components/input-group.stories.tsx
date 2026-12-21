import type { Meta, StoryObj } from "@storybook/react-vite";
import { AtSignIcon, CopyIcon, SearchIcon } from "lucide-react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from "../../src/components/input-group";
import { Specimen, Specimens } from "../_shared/specimen";

const meta = {
  title: "Forms/Input group",
  component: InputGroup,
  parameters: {
    docs: {
      description: {
        component:
          "A field with something attached: a search icon, a fixed prefix, a counter or a button. Compose it from `InputGroupAddon` and `InputGroupInput` or `InputGroupTextarea`; use a plain `Input` when nothing needs to sit inside.",
      },
    },
  },
  argTypes: {
    className: { control: false },
  },
  decorators: [
    (Story) => {
      return (
        <div className="w-[32rem]">
          <Story />
        </div>
      );
    },
  ],
} satisfies Meta<typeof InputGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Variants: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Leading icon">
          <InputGroup>
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput aria-label="Search posts" placeholder="Search posts" />
          </InputGroup>
        </Specimen>
        <Specimen label="Icon prefix">
          <InputGroup>
            <InputGroupAddon>
              <AtSignIcon />
            </InputGroupAddon>
            <InputGroupInput aria-label="Instagram handle" placeholder="northwind.coffee" />
          </InputGroup>
        </Specimen>
        <Specimen label="Text prefix">
          <InputGroup>
            <InputGroupAddon>
              <InputGroupText>zilfu.com/</InputGroupText>
            </InputGroupAddon>
            <InputGroupInput aria-label="Workspace URL" defaultValue="northwind" />
          </InputGroup>
        </Specimen>
        <Specimen label="Trailing text">
          <InputGroup>
            <InputGroupInput aria-label="Posts per week" type="number" defaultValue={5} />
            <InputGroupAddon align="inline-end">
              <InputGroupText>posts a week</InputGroupText>
            </InputGroupAddon>
          </InputGroup>
        </Specimen>
        <Specimen label="Trailing button">
          <InputGroup>
            <InputGroupInput aria-label="Approval link" defaultValue="zilfu.com/a/k2f9x" readOnly />
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" aria-label="Copy link">
                <CopyIcon />
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </Specimen>
        <Specimen label="Textarea">
          <InputGroup>
            <InputGroupTextarea aria-label="Caption" placeholder="Write a caption" />
            <InputGroupAddon align="block-end">
              <InputGroupText className="ml-auto tabular-nums">0 / 2,200</InputGroupText>
            </InputGroupAddon>
          </InputGroup>
        </Specimen>
      </Specimens>
    );
  },
};

export const Sizes: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Small, 24px">
          <InputGroup size="sm">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput aria-label="Search posts" placeholder="Search posts" />
          </InputGroup>
          <InputGroup size="sm">
            <InputGroupInput aria-label="Approval link" defaultValue="zilfu.com/a/k2f9x" readOnly />
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" aria-label="Copy link">
                <CopyIcon />
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </Specimen>
        <Specimen label="Default, 28px">
          <InputGroup>
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput aria-label="Search posts" placeholder="Search posts" />
          </InputGroup>
          <InputGroup>
            <InputGroupInput aria-label="Approval link" defaultValue="zilfu.com/a/k2f9x" readOnly />
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" aria-label="Copy link">
                <CopyIcon />
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </Specimen>
        <Specimen label="Large, 32px">
          <InputGroup size="lg">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput aria-label="Search posts" placeholder="Search posts" />
          </InputGroup>
          <InputGroup size="lg">
            <InputGroupInput aria-label="Approval link" defaultValue="zilfu.com/a/k2f9x" readOnly />
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" aria-label="Copy link">
                <CopyIcon />
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </Specimen>
      </Specimens>
    );
  },
};

export const States: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Read-only">
          <InputGroup>
            <InputGroupAddon>
              <InputGroupText>zilfu.com/</InputGroupText>
            </InputGroupAddon>
            <InputGroupInput aria-label="Workspace URL" defaultValue="northwind" readOnly />
          </InputGroup>
        </Specimen>
        <Specimen label="Disabled">
          <InputGroup>
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput aria-label="Search posts" placeholder="Search posts" disabled />
          </InputGroup>
        </Specimen>
        <Specimen label="Invalid">
          <InputGroup>
            <InputGroupAddon>
              <AtSignIcon />
            </InputGroupAddon>
            <InputGroupInput aria-label="Instagram handle" defaultValue="north wind" aria-invalid />
          </InputGroup>
        </Specimen>
      </Specimens>
    );
  },
};
