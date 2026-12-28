import { FeaturePage, Hero, Stage } from "~/components/page/feature-page";
import { Window } from "~/components/page/visuals";
import { Note, Paper } from "~/components/ui/mock";
import { Heading, Section } from "~/components/ui/section";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { hour: "dawn" };

const pageTitle = "Team Collaboration with Unlimited Members and Roles | Zilfu";

const description =
  "Give teammates, clients and freelancers a role, and only the workspaces they need. Unlimited members and workspaces on every plan, never per seat. From $19/month.";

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
  return pageMeta({
    title: pageTitle,
    description,
    path: "/features/team",
    crumbs: [{ name: "Team and roles", path: "/features/team" }],
    faq,
  });
}

const people = [
  ["Maya", "Owner", "Everything"],
  ["Ines", "Manager", "All workspaces"],
  ["Leo", "Publisher", "All workspaces"],
  ["Priya", "Creator", "Juniper, Clay & Kiln"],
  ["Tom", "Creator", "Here for one week"],
  ["Daniel", "Approver", "Juniper only"],
];

const roles = [
  ["Creator", "Writes posts. Somebody else says yes.", "The new hire, the freelancer"],
  ["Publisher", "Writes and publishes without asking.", "The person you trust with the keys"],
  ["Approver", "Reads, comments, approves. Can't touch the posts.", "The client, the lawyer"],
  ["Manager", "Runs posts, accounts and people.", "Your right hand"],
];

export default function Page() {
  return (
    <FeaturePage
      hero={
        <Hero
          title="Bring the whole team."
          rest="Pay for none of them."
          lead="Teammates, clients, the freelancer who's here for a week. Give each one a role and only the workspaces they need. The bill doesn't move."
        >
          <Stage hour="dawn" className="px-4 py-12 sm:px-14 sm:py-20">
            <ul className="mx-auto grid max-w-5xl gap-3 text-left sm:grid-cols-2 lg:grid-cols-3">
              {people.map(([name, role, reach]) => {
                return (
                  <li key={name}>
                    <Paper className="flex items-center gap-4 rounded-3xl p-5">
                      <span className="grid size-14 shrink-0 place-items-center rounded-full bg-air text-xl font-semibold text-deep">
                        {name[0]}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-lg leading-tight font-semibold tight">
                          {name}, {role.toLowerCase()}
                        </span>
                        <span className="text-slate">{reach}</span>
                      </span>
                      <span className="font-semibold text-azure">$0</span>
                    </Paper>
                  </li>
                );
              })}
            </ul>
            <Note className="mx-auto mt-6">Six people. Still $19 a month</Note>
          </Stage>
        </Hero>
      }
      blocks={[
        {
          title: "One invite. The right doors open.",
          body: "Give someone every workspace you own, or just the one they work on. Whoever has only some of them doesn't see the others, or who works there.",
          points: [
            "Change a role in one click",
            "Managers can invite and remove people too",
            "Only the owner can pay or delete a workspace",
          ],
          visual: <Window name="team" hour="noon" />,
        },
        {
          title: "The client can say yes. And nothing else.",
          body: "Make them an Approver and they can read, comment and approve. They can't write, publish, delete or see your billing. If even that is too much, send them a link instead.",
          link: { label: "Approvals from a link", to: "/features/approvals" },
          visual: <Window name="review" hour="dusk" shotClassName="sm:mx-auto sm:w-[84%]" />,
        },
      ]}
      swaps={{
        title: "Seat maths.",
        rest: "You can forget it now.",
        rows: [
          ["Paying per seat every time someone joins.", "Unlimited teammates on every plan."],
          [
            "Giving a client full access just so they can approve.",
            "They sign off. They can't post.",
          ],
          ["Wondering who is allowed to publish.", "Four clear roles. One per person."],
          ["One invite per brand, again and again.", "One invite covers the ones you pick."],
          ["Paying a month to add someone for a week.", "Add them, remove them, same bill."],
          ["Waiting on the owner to add people.", "Managers can do it too."],
        ],
      }}
      faq={faq}
      faqTitle="Before you invite the team."
      related={[
        "/features/approvals",
        "/features/client-links",
        "/features/multiple-accounts",
        "/features/inbox",
      ]}
      final={{
        title: "Invite everyone.",
        rest: "Watch the price not change.",
        lead: "Bring the team, the client and the freelancer into the trial. Seven days free, no card.",
      }}
    >
      <Section>
        <Heading title="Four roles." rest="You'll know who's who in a minute." />
        <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {roles.map(([role, does, who]) => {
            return (
              <li key={role} className="flex flex-col rounded-3xl bg-mist p-7 sm:min-h-72">
                <h3 className="text-[1.75rem] heading">{role}</h3>
                <p className="mt-3 text-lg leading-snug text-pretty text-slate">{does}</p>
                <p className="mt-auto border-t border-deep/15 pt-4 font-medium tight text-pretty">
                  {who}
                </p>
              </li>
            );
          })}
        </ul>
      </Section>
    </FeaturePage>
  );
}
