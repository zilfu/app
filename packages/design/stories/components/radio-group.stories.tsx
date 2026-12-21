import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "../../src/components/field";
import { Label } from "../../src/components/label";
import { RadioGroup, RadioGroupItem } from "../../src/components/radio-group";
import { Specimen, Specimens, Surface } from "../_shared/specimen";

const meta = {
  title: "Forms/Radio group",
  component: RadioGroup,
  parameters: {
    docs: {
      description: {
        component:
          "One choice out of a few, all visible at once. Best for two to five options that need comparing; past that, use `Select`. For a single on/off option use `Checkbox` or `Switch`.",
      },
    },
  },
  args: { defaultValue: "weekly", disabled: false, orientation: "vertical" },
  argTypes: {
    orientation: { control: "inline-radio", options: ["vertical", "horizontal"] },
    disabled: { control: "boolean" },
    defaultValue: { control: "inline-radio", options: ["daily", "weekly", "monthly"] },
    value: { control: false },
    onValueChange: { control: false },
    asChild: { control: false },
    className: { control: false },
  },
} satisfies Meta<typeof RadioGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

const frequencies = [
  ["daily", "Every day"],
  ["weekly", "Every week"],
  ["monthly", "Every month"],
] as const;

export const Playground: Story = {
  render: (args) => {
    return (
      <RadioGroup
        {...args}
        aria-label="Report frequency"
        className={args.orientation === "horizontal" ? "gap-6 flex" : undefined}
      >
        {frequencies.map(([value, label]) => {
          return (
            <Label key={value}>
              <RadioGroupItem value={value} />
              {label}
            </Label>
          );
        })}
      </RadioGroup>
    );
  },
};

export const States: Story = {
  render: () => {
    return (
      <Specimens>
        <Specimen label="Unselected">
          <RadioGroup aria-label="Unselected">
            <RadioGroupItem value="a" aria-label="Option" />
          </RadioGroup>
        </Specimen>
        <Specimen label="Selected">
          <RadioGroup aria-label="Selected" defaultValue="a">
            <RadioGroupItem value="a" aria-label="Option" />
          </RadioGroup>
        </Specimen>
        <Specimen label="Disabled">
          <RadioGroup aria-label="Disabled" defaultValue="b" disabled className="gap-3 flex w-auto">
            <RadioGroupItem value="a" aria-label="Unselected option" />
            <RadioGroupItem value="b" aria-label="Selected option" />
          </RadioGroup>
        </Specimen>
        <Specimen label="Invalid">
          <RadioGroup aria-label="Invalid">
            <RadioGroupItem value="a" aria-label="Option" aria-invalid />
          </RadioGroup>
        </Specimen>
      </Specimens>
    );
  },
};

export const WithLabels: Story = {
  name: "With labels",
  render: () => {
    return (
      <Specimens>
        <Specimen label="Vertical">
          <RadioGroup defaultValue="weekly" aria-label="Report frequency" className="w-auto">
            {frequencies.map(([value, label]) => {
              return (
                <Label key={value}>
                  <RadioGroupItem value={value} />
                  {label}
                </Label>
              );
            })}
          </RadioGroup>
        </Specimen>
        <Specimen label="Horizontal">
          <RadioGroup
            defaultValue="weekly"
            orientation="horizontal"
            aria-label="Report frequency"
            className="gap-6 flex w-auto"
          >
            {frequencies.map(([value, label]) => {
              return (
                <Label key={value}>
                  <RadioGroupItem value={value} />
                  {label}
                </Label>
              );
            })}
          </RadioGroup>
        </Specimen>
      </Specimens>
    );
  },
};

const workflows = [
  {
    value: "none",
    title: "Publish directly",
    description: "Scheduled posts go out without a review.",
  },
  {
    value: "one",
    title: "One approver",
    description: "Any admin or approver can sign off a post.",
  },
  {
    value: "all",
    title: "Everyone signs off",
    description: "Every approver on the post has to say yes.",
  },
];

export const ChoiceCards: Story = {
  name: "Choice cards",
  render: () => {
    return (
      <Surface className="w-[26rem]">
        <FieldSet>
          <FieldLegend>Approval workflow</FieldLegend>
          <FieldDescription>Decide who checks a post before it is published.</FieldDescription>
          <RadioGroup defaultValue="one">
            {workflows.map((workflow) => {
              const id = `workflow-${workflow.value}`;

              return (
                <FieldLabel key={workflow.value} htmlFor={id}>
                  <Field orientation="horizontal">
                    <FieldContent>
                      <FieldTitle>{workflow.title}</FieldTitle>
                      <FieldDescription>{workflow.description}</FieldDescription>
                    </FieldContent>
                    <RadioGroupItem id={id} value={workflow.value} />
                  </Field>
                </FieldLabel>
              );
            })}
          </RadioGroup>
        </FieldSet>
      </Surface>
    );
  },
};
