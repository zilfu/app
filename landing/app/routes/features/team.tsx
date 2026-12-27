import { Button } from "@zilfu/design/button";
import { cn } from "@zilfu/design/utils";
import {
  ArrowRight,
  Check,
  ChevronsUpDown,
  MousePointer2,
  Plus,
  UserPlus,
  Users,
} from "lucide-react";
import { FinalCta } from "~/components/final-cta";
import { appUrl } from "~/data/docs";
import { openGraphImage, siteOrigin } from "~/lib/meta";

const pageTitle = "Team Collaboration with Unlimited Members and Roles | Zilfu";

const description =
  "Give teammates, clients and freelancers a role, and only the workspaces they need. Unlimited members and workspaces on every plan, never per seat. From $19/month.";

const url = `${siteOrigin}/features/team`;

const image = openGraphImage("/features/team");

const faq = [
  {
    question: "Does Zilfu charge per team member?",
    answer:
      "No. Every plan includes unlimited team members and workspaces. The price depends on the plan, never on the number of people.",
  },
  {
    question: "Can I give a client sign-off without edit access?",
    answer:
      "Yes. Make them an Approver. They can review, comment on and approve posts but can't create, edit, publish or delete them, and billing stays hidden. Limit them to their own workspace and they never see your other clients.",
  },
  {
    question: "Which roles are there?",
    answer:
      "Four, besides the owner. Creators write posts that someone else approves. Publishers post on their own. Approvers only review. Managers do all of it, and run the accounts and the team. You can change a role at any time.",
  },
  {
    question: "Which workspaces does a member get?",
    answer:
      "You decide. One invitation can cover every workspace you own, including any you create later, or only the ones you choose. Someone with only some workspaces doesn't see the others, or who works in them.",
  },
  {
    question: "Can I edit a post that a teammate wrote?",
    answer:
      "Yes, if you are the owner or a manager. You can edit, move or retry anyone's post until it's published. Creators and publishers can only change their own.",
  },
  {
    question: "Can someone other than the owner manage the team?",
    answer:
      "Yes. A manager who can open every workspace can invite people, change their roles and remove them. Only the owner can pay or delete a workspace.",
  },
  {
    question: "Is team collaboration included in every plan?",
    answer:
      "Yes. Unlimited members and workspaces, with every role, are on every plan, from $19/month.",
  },
];

export function meta() {
  return [
    { title: pageTitle },
    { name: "description", content: description },
    { name: "robots", content: "index,follow" },
    { tagName: "link", rel: "canonical", href: url },
    { property: "og:title", content: pageTitle },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { property: "og:url", content: url },
    { property: "og:site_name", content: "Zilfu" },
    { property: "og:image", content: image },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: pageTitle },
    { name: "twitter:description", content: description },
    { name: "twitter:image", content: image },
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Zilfu", item: `${siteOrigin}/` },
          { "@type": "ListItem", position: 2, name: "Team", item: url },
        ],
      },
    },
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faq.map((item) => {
          return {
            "@type": "Question",
            name: item.question,
            acceptedAnswer: { "@type": "Answer", text: item.answer },
          };
        }),
      },
    },
  ];
}

// Photos are hotlinked from Unsplash, as its guidelines ask.
function unsplash(id: string, width: number) {
  return `https://images.unsplash.com/photo-${id}?w=${width}&q=70&auto=format&fit=crop`;
}

const members = [
  {
    name: "Maya Lund",
    email: "maya@lumenstudio.co",
    face: "1494790108377-be9c29b29330",
    role: "Owner",
    access: "All workspaces",
  },
  {
    name: "Alex Moreau",
    email: "alex@lumenstudio.co",
    face: "1500648767791-00dcc994a43e",
    role: "Manager",
    access: "All workspaces",
  },
  {
    name: "Daniel Ortiz",
    email: "daniel@kilnandco.com",
    face: "1507003211169-0a1dd7228f2d",
    role: "Approver",
    access: "Kiln & Co",
    open: true,
  },
  {
    name: "Jules Park",
    email: "jules@lumenstudio.co",
    face: "1534528741775-53994a69daeb",
    role: "Publisher",
    access: "All workspaces",
  },
  {
    name: "Priya Shah",
    email: "priya@freelance.design",
    face: "1517841905240-472988babdf9",
    role: "Creator",
    access: "Atlas Coffee, Northwind",
  },
  {
    name: "Leo Brandt",
    email: "leo@lumenstudio.co",
    face: "1506794778202-cad84cf45f1d",
    role: "Creator",
    access: "All workspaces",
  },
];

const roles = [
  { name: "Creator", can: "Writes posts. Someone approves them." },
  { name: "Publisher", can: "Writes and publishes without approval." },
  { name: "Approver", can: "Reviews posts, and nothing else.", picked: true },
  { name: "Manager", can: "Runs posts, accounts and the team." },
];

const workspaces = [
  { name: "Lumen Studio", color: "bg-[#c9a27e]" },
  { name: "Kiln & Co", color: "bg-[#ff5a36]", picked: true },
  { name: "Atlas Coffee", color: "bg-[#3b6ea5]" },
  { name: "Northwind", color: "bg-[#2d8a4f]" },
];

function MemberPanel({ member }: { member: (typeof members)[number] }) {
  return (
    <div className="p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <img
          src={unsplash(member.face, 120)}
          alt=""
          loading="lazy"
          className="size-11 shrink-0 rounded-full object-cover"
        />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{member.name}</span>
          <span className="block truncate text-[11px] text-muted-foreground">{member.email}</span>
        </span>
      </div>

      <p className="mt-5 text-xs font-medium">Role</p>
      <ul className="mt-2 overflow-hidden rounded-xl border">
        {roles.map((role) => {
          return (
            <li
              key={role.name}
              className={cn(
                "flex gap-2.5 border-b px-3 py-2.5 last:border-b-0",
                role.picked && "bg-primary/10",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 grid size-3.5 shrink-0 place-items-center rounded-full border",
                  role.picked && "border-primary bg-primary",
                )}
              >
                {role.picked && <span className="size-1.5 rounded-full bg-white" />}
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-medium">{role.name}</span>
                <span className="block text-[11px] leading-4 text-muted-foreground">
                  {role.can}
                </span>
              </span>
            </li>
          );
        })}
      </ul>

      <p className="mt-5 text-xs font-medium">Workspaces</p>
      <span className="mt-2 flex items-center justify-between rounded-lg border px-3 py-2 text-xs">
        {member.access}
        <ChevronsUpDown className="size-3 text-muted-foreground" />
      </span>
      <ul className="relative mt-1.5 rounded-lg border bg-background p-1 shadow-xl shadow-black/40">
        {workspaces.map((workspace) => {
          return (
            <li
              key={workspace.name}
              className={cn(
                "flex items-center gap-2 rounded-md px-2 py-1.5 text-xs",
                workspace.picked ? "bg-muted" : "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "grid size-4 place-items-center rounded text-[9px] font-semibold text-white",
                  workspace.color,
                )}
              >
                {workspace.name[0]}
              </span>
              {workspace.name}
              {workspace.picked && <Check className="ml-auto size-3.5 text-primary" />}
            </li>
          );
        })}
        <MousePointer2 className="absolute top-14 right-10 size-5 fill-foreground text-background drop-shadow-lg" />
      </ul>
    </div>
  );
}

function AppPreview() {
  const open = members.find((member) => {
    return member.open;
  });

  return (
    <div className="rounded-3xl border bg-muted/20 p-2 sm:p-3" aria-hidden>
      <div className="max-h-[32rem] overflow-hidden rounded-2xl border bg-background mask-b-from-75% text-left sm:max-h-[36rem] md:grid md:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="bg-muted/20 p-4 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="min-w-0">
              <span className="block text-sm font-medium">Team</span>
              <span className="block truncate text-[11px] text-muted-foreground">
                Everyone who works in Lumen Studio.
              </span>
            </span>
            <span className="ml-auto flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground">
              <UserPlus className="size-3.5" />
              Invite
            </span>
          </div>
          <ul className="mt-4 overflow-hidden rounded-xl border bg-background">
            {members.map((member) => {
              return (
                <li
                  key={member.name}
                  className={cn(
                    "flex items-center gap-3 border-b px-3 py-3 last:border-b-0 sm:px-4",
                    member.open && "bg-primary/10",
                  )}
                >
                  <img
                    src={unsplash(member.face, 96)}
                    alt=""
                    loading="lazy"
                    className="size-9 shrink-0 rounded-full object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium">{member.name}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {member.email}
                    </span>
                  </span>
                  <span className="max-w-[45%] shrink-0 text-right">
                    <span className="block text-xs">{member.role}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {member.access}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="hidden border-l md:block">{open && <MemberPanel member={open} />}</div>
      </div>
    </div>
  );
}

const chores: { when: string; now: React.ReactNode; before: string }[] = [
  {
    when: "Seats",
    before: "Paying per seat every time someone joins.",
    now: "Unlimited teammates on every plan.",
  },
  {
    when: "Client sign-off",
    before: "Giving a client full access just so they can approve.",
    now: "Make them an Approver. They sign off, they can't post.",
  },
  {
    when: "Roles",
    before: "Wondering who is allowed to publish.",
    now: "Four clear roles. One per person.",
  },
  {
    when: "Brands",
    before: "One invite per brand, again and again.",
    now: "One invite covers every workspace, or just the ones you pick.",
  },
  {
    when: "Freelancers",
    before: "Paying a month to add someone for a week.",
    now: "Add them, remove them, same bill.",
  },
  {
    when: "Admin",
    before: "Waiting on the owner to add people.",
    now: "Managers can invite and remove people too.",
  },
  {
    when: "Timezones",
    before: "Every workspace on a different clock.",
    now: "One organisation timezone, shared by every workspace.",
  },
];

const shapes = ["sm:col-span-2", "sm:row-span-2", "", "", "", "", "sm:col-span-2"];

const hero = new Set([0, 1, 6]);

function ChoreGrid() {
  return (
    <ul className="grid gap-4 sm:auto-rows-[18rem] sm:grid-cols-2">
      {chores.map((item, index) => {
        return (
          <li
            key={item.when}
            className={cn(
              "flex min-h-64 flex-col rounded-[1.75rem] bg-muted/40 p-7 sm:p-8",
              shapes[index],
            )}
          >
            <p className="text-sm font-semibold text-primary">{item.when}</p>
            <p
              className={cn(
                "mt-3 max-w-md font-semibold tracking-tight text-balance text-muted-foreground/60 line-through decoration-primary/80 decoration-2",
                hero.has(index) ? "text-2xl/[1.2] sm:text-[1.75rem]/[1.15]" : "text-xl/[1.25]",
              )}
            >
              {item.before}
            </p>
            <p
              className={cn(
                "mt-auto max-w-md pt-8 font-semibold tracking-tight text-balance",
                hero.has(index) ? "text-[1.75rem]/[1.15] sm:text-[2rem]/[1.1]" : "text-2xl/[1.2]",
              )}
            >
              {item.now}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

function Ctas() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <Button asChild size="lg" className="px-4">
        <a href={appUrl("/signup")}>
          Get started
          <ArrowRight aria-hidden />
        </a>
      </Button>
      <Button asChild size="lg" variant="outline" className="px-4">
        <a href="/pricing">See pricing</a>
      </Button>
    </div>
  );
}

export default function Page() {
  return (
    <>
      <main id="main-content" className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <section className="pt-16 text-center sm:pt-24">
          <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <Users className="size-4" aria-hidden />
            Team & roles
          </p>
          <h1 className="mx-auto mt-5 max-w-3xl text-5xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl">
            Bring the whole team.{" "}
            <span className="text-muted-foreground">Pay for none of them.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-8 text-pretty text-muted-foreground">
            Give teammates, clients and freelancers a role, and only the workspaces they need.
            Unlimited members and workspaces on every plan, never per seat.
          </p>
          <div className="mt-10">
            <Ctas />
          </div>
          <div className="mt-16 sm:mt-20">
            <AppPreview />
          </div>
        </section>

        <section className="mx-auto grid max-w-5xl gap-10 py-24 sm:py-32 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <h2 className="max-w-64 text-2xl leading-tight font-medium tracking-tight text-balance">
              More people. <span className="text-muted-foreground">Same bill.</span>
            </h2>
            <p className="mt-4 max-w-64 text-muted-foreground">
              Cross out the seat maths. Keep the team.
            </p>
          </div>
          <ChoreGrid />
        </section>

        <section className="pb-24 sm:pb-32">
          <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">
            Before you <span className="text-muted-foreground">invite the team.</span>
          </h2>
          <div className="mx-auto mt-14 max-w-4xl border-t">
            {faq.map((item, index) => {
              return (
                <details key={item.question} open={index === 0} className="group border-b">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-7 text-xl font-medium tracking-tight text-muted-foreground transition-colors group-open:text-foreground hover:text-foreground sm:text-2xl [&::-webkit-details-marker]:hidden">
                    {item.question}
                    <Plus
                      className="size-5 shrink-0 transition-transform group-open:rotate-45 motion-reduce:transition-none"
                      aria-hidden
                    />
                  </summary>
                  <p className="-mt-2 max-w-2xl pb-8 text-lg leading-8 text-pretty text-muted-foreground">
                    {item.answer}
                  </p>
                </details>
              );
            })}
          </div>
        </section>
      </main>
      <FinalCta />
    </>
  );
}
