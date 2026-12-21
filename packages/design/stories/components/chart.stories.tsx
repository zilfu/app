import type { Meta, StoryObj } from "@storybook/react-vite";
import { TrendingUpIcon } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "../../src/components/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../src/components/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "../../src/components/chart";

const meta = {
  title: "Data display/Chart",
  component: ChartContainer,
  parameters: {
    docs: {
      description: {
        component:
          "Recharts, themed. `ChartContainer` takes a `config` that names each series and gives it a colour token, which the tooltip and legend read back. Always present a chart in a `Card` with a title that says what is measured, and a description that says over what period.",
      },
    },
  },
  argTypes: {
    config: { control: false },
    children: { control: false },
    className: { control: false },
  },
} satisfies Meta<typeof ChartContainer>;

export default meta;

type Story = StoryObj<typeof meta>;

const compact = new Intl.NumberFormat("en-US", { notation: "compact" });

function formatCompact(value: number) {
  return compact.format(value);
}

/** Axis defaults shared by every chart: no tick marks, no axis line, quiet labels. */
const xAxis = { tickLine: false, axisLine: false, tickMargin: 10, minTickGap: 24 } as const;

const yAxis = {
  tickLine: false,
  axisLine: false,
  tickMargin: 8,
  width: 40,
  tickFormatter: formatCompact,
} as const;

const reach = [
  ["Dec 5", 3200, 1400],
  ["Dec 6", 2900, 1100],
  ["Dec 7", 3600, 900],
  ["Dec 8", 4100, 1900],
  ["Dec 9", 4800, 2300],
  ["Dec 10", 4400, 2100],
  ["Dec 11", 5200, 2600],
  ["Dec 12", 4700, 1500],
  ["Dec 13", 4300, 1200],
  ["Dec 14", 5600, 2700],
  ["Dec 15", 6900, 3400],
  ["Dec 16", 6200, 3100],
  ["Dec 17", 7100, 3000],
  ["Dec 18", 7600, 3500],
].map(([date, instagram, linkedin]) => {
  return { date, instagram, linkedin };
});

const reachConfig = {
  instagram: { label: "Instagram", color: "var(--chart-3)" },
  linkedin: { label: "LinkedIn", color: "var(--chart-1)" },
} satisfies ChartConfig;

export const AreaStory: Story = {
  name: "Area",
  args: { config: reachConfig, children: <></> },
  render: () => {
    return (
      <Card className="w-[40rem]">
        <CardHeader>
          <CardTitle>Reach</CardTitle>
          <CardDescription>Unique accounts reached, last 14 days</CardDescription>
          <CardAction className="gap-1 flex flex-col items-end">
            <span className="text-2xl font-semibold tracking-tight tabular-nums">90.5K</span>
          </CardAction>
        </CardHeader>
        <CardContent>
          <ChartContainer config={reachConfig} className="h-64 aspect-auto w-full">
            <AreaChart data={reach} margin={{ left: 0, right: 4, top: 4 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="date" {...xAxis} />
              <YAxis {...yAxis} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="line" />} />
              <Area
                dataKey="linkedin"
                type="monotone"
                stackId="reach"
                fill="var(--color-linkedin)"
                fillOpacity={0.25}
                stroke="var(--color-linkedin)"
                strokeWidth={2}
                isAnimationActive={false}
              />
              <Area
                dataKey="instagram"
                type="monotone"
                stackId="reach"
                fill="var(--color-instagram)"
                fillOpacity={0.15}
                stroke="var(--color-instagram)"
                strokeWidth={2}
                isAnimationActive={false}
              />
              <ChartLegend content={<ChartLegendContent />} />
            </AreaChart>
          </ChartContainer>
        </CardContent>
        <CardFooter className="gap-2 text-muted-foreground">
          <TrendingUpIcon className="size-4 text-emerald-600 dark:text-emerald-400" />
          <span>
            <span className="text-foreground">Up 18%</span> on the previous 14 days
          </span>
        </CardFooter>
      </Card>
    );
  },
};

const weekdays = [
  { day: "Mon", engagements: 310 },
  { day: "Tue", engagements: 560 },
  { day: "Wed", engagements: 420 },
  { day: "Thu", engagements: 480 },
  { day: "Fri", engagements: 390 },
  { day: "Sat", engagements: 210 },
  { day: "Sun", engagements: 190 },
];

const best = Math.max(
  ...weekdays.map((entry) => {
    return entry.engagements;
  }),
);

const weekdayConfig = {
  engagements: { label: "Engagements", color: "var(--chart-3)" },
} satisfies ChartConfig;

export const BarStory: Story = {
  name: "Bar",
  args: { config: weekdayConfig, children: <></> },
  render: () => {
    return (
      <Card className="w-[40rem]">
        <CardHeader>
          <CardTitle>Engagement by weekday</CardTitle>
          <CardDescription>Likes, comments, shares and saves, last 30 days</CardDescription>
          <CardAction>
            <Badge variant="info">Best day: Tuesday</Badge>
          </CardAction>
        </CardHeader>
        <CardContent>
          <ChartContainer config={weekdayConfig} className="h-64 aspect-auto w-full">
            <BarChart data={weekdays} margin={{ left: 0, right: 4, top: 4 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="day" {...xAxis} />
              <YAxis {...yAxis} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent hideIndicator />} />
              <Bar dataKey="engagements" radius={[6, 6, 2, 2]} isAnimationActive={false}>
                {weekdays.map((entry) => {
                  return (
                    <Cell
                      key={entry.day}
                      fill="var(--color-engagements)"
                      fillOpacity={entry.engagements === best ? 1 : 0.3}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    );
  },
};

const channels = [
  { channel: "instagram", reach: 48200 },
  { channel: "linkedin", reach: 21400 },
  { channel: "threads", reach: 12900 },
  { channel: "x", reach: 8100 },
];

const channelConfig = {
  reach: { label: "Reach" },
  instagram: { label: "Instagram", color: "var(--chart-3)" },
  linkedin: { label: "LinkedIn", color: "var(--chart-3)" },
  threads: { label: "Threads", color: "var(--chart-3)" },
  x: { label: "X", color: "var(--chart-3)" },
} satisfies ChartConfig;

export const HorizontalBar: Story = {
  name: "Horizontal bar",
  args: { config: channelConfig, children: <></> },
  render: () => {
    return (
      <Card className="w-[32rem]">
        <CardHeader>
          <CardTitle>Reach by channel</CardTitle>
          <CardDescription>Last 30 days</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={channelConfig} className="h-48 aspect-auto w-full">
            <BarChart data={channels} layout="vertical" margin={{ left: 0, right: 48 }}>
              <XAxis type="number" dataKey="reach" hide />
              <YAxis
                type="category"
                dataKey="channel"
                tickLine={false}
                axisLine={false}
                width={72}
                tickFormatter={(value: keyof typeof channelConfig) => {
                  return String(channelConfig[value]?.label ?? value);
                }}
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent hideIndicator nameKey="reach" />}
              />
              <Bar
                dataKey="reach"
                fill="var(--chart-3)"
                radius={6}
                barSize={20}
                isAnimationActive={false}
                label={{
                  position: "right",
                  offset: 8,
                  className: "fill-foreground text-xs tabular-nums",
                  formatter: formatCompact,
                }}
              />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    );
  },
};

const engagementRate = [
  { week: "Nov 3", instagram: 4.1, linkedin: 3.2 },
  { week: "Nov 10", instagram: 4.4, linkedin: 3.0 },
  { week: "Nov 17", instagram: 4.2, linkedin: 3.6 },
  { week: "Nov 24", instagram: 5.0, linkedin: 3.9 },
  { week: "Dec 1", instagram: 4.8, linkedin: 4.3 },
  { week: "Dec 8", instagram: 5.6, linkedin: 4.1 },
  { week: "Dec 15", instagram: 6.1, linkedin: 4.6 },
];

const rateConfig = {
  instagram: { label: "Instagram", color: "var(--chart-3)" },
  linkedin: { label: "LinkedIn", color: "var(--chart-1)" },
} satisfies ChartConfig;

export const LineWithTooltip: Story = {
  name: "Line, with tooltip",
  args: { config: rateConfig, children: <></> },
  render: () => {
    return (
      <Card className="w-[40rem]">
        <CardHeader>
          <CardTitle>Engagement rate</CardTitle>
          <CardDescription>Engagements per account reached, weekly</CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={rateConfig} className="h-64 aspect-auto w-full">
            <LineChart data={engagementRate} margin={{ left: 0, right: 12, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="week" {...xAxis} />
              <YAxis
                {...yAxis}
                domain={[0, 8]}
                ticks={[0, 2, 4, 6, 8]}
                tickFormatter={(value: number) => {
                  return `${value}%`;
                }}
              />
              <ChartTooltip
                defaultIndex={5}
                content={
                  <ChartTooltipContent
                    formatter={(value, name, item) => {
                      return (
                        <>
                          <span
                            className="size-2.5 shrink-0 rounded-[2px]"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="gap-3 flex flex-1 items-center justify-between leading-none">
                            <span className="text-muted-foreground">
                              {rateConfig[name as keyof typeof rateConfig]?.label}
                            </span>
                            <span className="font-medium text-foreground tabular-nums">
                              {value}%
                            </span>
                          </span>
                        </>
                      );
                    }}
                    labelFormatter={(_, payload) => {
                      return `Week of ${payload[0]?.payload.week}`;
                    }}
                  />
                }
              />
              {(["instagram", "linkedin"] as const).map((key) => {
                return (
                  <Line
                    key={key}
                    dataKey={key}
                    type="monotone"
                    stroke={`var(--color-${key})`}
                    strokeWidth={2}
                    dot={{ r: 3, fill: "var(--card)", strokeWidth: 2 }}
                    activeDot={{ r: 4, strokeWidth: 0, fill: `var(--color-${key})` }}
                    isAnimationActive={false}
                  />
                );
              })}
              <ChartLegend content={<ChartLegendContent />} />
            </LineChart>
          </ChartContainer>
        </CardContent>
      </Card>
    );
  },
};
