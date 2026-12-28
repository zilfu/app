import { Link } from "react-router";
import { AgencyBill } from "~/components/page/agency-bill";
import { FeaturePage, Hero, Stage } from "~/components/page/feature-page";
import { Window } from "~/components/page/visuals";
import { Note, Paper } from "~/components/ui/mock";
import { NetworkIcon } from "~/components/ui/network-icon";
import { Heading, Section } from "~/components/ui/section";
import { Phone, Photo } from "~/components/ui/shot";
import type { NetworkKey } from "~/data/networks";
import type { PageHandle } from "~/layouts/app-layout";
import { pageMeta } from "~/lib/page-meta";

export const handle: PageHandle = { hour: "dawn" };

const pageTitle = "Social Media Management for Agencies: One Workspace per Client | Zilfu";

const description =
  "Zilfu is the social media scheduler built for agencies: one workspace per client, unlimited members, client approvals from a link, and flat pricing from $19/mo.";

const faq = [
  {
    question: "Can I keep each client's accounts separate?",
    answer:
      "Yes. Give every client their own workspace (unlimited workspaces are included on every plan) and switch between them in a click. Each workspace holds only that client's accounts, posts and settings.",
  },
  {
    question: "Do you charge per teammate or per client reviewer?",
    answer:
      "No. Every Zilfu plan includes unlimited team members and client reviewers. You pay for the plan, never per seat.",
  },
  {
    question: "Do I need my client's passwords to connect their accounts?",
    answer:
      "No. Send them a client link and they sign in on Instagram, Facebook, TikTok, LinkedIn, Threads or Pinterest themselves. The accounts land in their workspace; the client needs no Zilfu account, and you get an email when they connect. Included on every paid plan.",
  },
  {
    question: "Can clients approve posts before they publish?",
    answer:
      "Yes. Send a post for sign-off and it holds its schedule in a Pending state without publishing. An approver, a teammate or an invited client, approves it or requests changes with a note. A client can also do it from a link, without an account. Approvals are included on every plan, starting at $19/month.",
  },
  {
    question: "Will a client reviewer see my other clients?",
    answer:
      "No, if you limit them to their own workspace when you invite them. As an Approver they can't create, edit, publish or delete anything, and billing stays hidden.",
  },
  {
    question: "My client has multiple accounts on the same network. Is that extra?",
    answer:
      'No. A workspace holds as many accounts per network as you connect, including several Instagram or Facebook profiles. There are no per-network "social set" limits; your plan only caps the total number of connected accounts.',
  },
  {
    question: "How much does Zilfu cost for an agency?",
    answer:
      "Flat tiers: Pro is $19/month for up to 10 connected accounts, Growth is $39/month for up to 30, Business is $79/month for up to 100, and Scale is $179/month for up to 300. All of them include approvals, unlimited workspaces and teammates, analytics, and the API.",
  },
  {
    question: "Do you offer white-label client reports?",
    answer:
      "Yes. Send a client a report link that carries your agency's name, logo, accent color and footer, with Zilfu's branding switched off. The client opens it without an account, a login, or a seat, and can save it as a PDF. What we don't offer is a white-label dashboard on your own domain: the report you send is branded, the app your team works in isn't.",
  },
  {
    question: "Which networks does Zilfu support?",
    answer: "Instagram, TikTok, YouTube, LinkedIn, Threads, Pinterest, Facebook, and X.",
  },
];

export function meta() {
  return pageMeta({
    title: pageTitle,
    description,
    path: "/for/agencies",
    crumbs: [{ name: "For agencies", path: "/for/agencies" }],
    faq,
  });
}

const clients: { name: string; photo: string; on: NetworkKey[]; state: string }[] = [
  {
    name: "Juniper Coffee",
    photo: "heart",
    on: ["instagram", "facebook", "tiktok"],
    state: "3 posts approved",
  },
  {
    name: "Clay & Kiln",
    photo: "wheel",
    on: ["pinterest", "instagram"],
    state: "Waiting for Ana",
  },
  { name: "Oven Street", photo: "stack", on: ["facebook", "instagram"], state: "All approved" },
];

const week = [
  ["Monday", "You send one link.", "The client's posts for next week, all on one page."],
  ["Tuesday", "They tap approve.", "On a phone, without an account, between two meetings."],
  ["Friday", "Everything went out.", "Approved posts publish in their slot. The rest wait."],
];

const link = "font-medium text-azure underline-offset-4 hover:underline";

export default function Page() {
  return (
    <FeaturePage
      hero={
        <Hero
          title="Get posts approved"
          rest="without the email chase."
          lead="Every client gets their own workspace. They see their posts, approve them or ask for a change, and connect their own accounts. You pay one flat price and never for a head."
          second={{ label: "Price your agency", href: "#price" }}
        >
          <Stage hour="dawn" className="h-[34rem] sm:h-[38rem]">
            <ul className="absolute inset-y-0 left-[6%] hidden w-[27rem] content-center gap-3 text-left lg:grid">
              {clients.map((client) => {
                return (
                  <li key={client.name}>
                    <Paper className="flex items-center gap-4 rounded-3xl p-4">
                      <Photo name={client.photo} className="size-16 rounded-2xl" />
                      <span className="flex-1">
                        <span className="flex items-center justify-between">
                          <span className="text-xl font-semibold tight">{client.name}</span>
                          <span className="flex gap-1.5">
                            {client.on.map((key) => {
                              return <NetworkIcon key={key} name={key} />;
                            })}
                          </span>
                        </span>
                        <span className="text-slate">{client.state}</span>
                      </span>
                    </Paper>
                  </li>
                );
              })}
            </ul>
            <Phone
              name="approve"
              alt=""
              eager
              className="absolute top-10 left-1/2 w-64 -translate-x-1/2 text-left sm:top-14 sm:w-72 lg:left-[72%]"
            />
            <Note className="absolute bottom-8 left-1/2 -translate-x-1/2 sm:bottom-12 lg:left-[72%]">
              Approved. Goes out Thursday, 9:00
            </Note>
          </Stage>
        </Hero>
      }
      blocks={[
        {
          title: "Client eleven costs what client ten did.",
          body: "A workspace holds one client's accounts, posts and settings. Make as many as you like. Whoever works on one client never has to see the others, and neither does the client.",
          points: [
            "Unlimited workspaces, on every plan",
            "Several Instagrams or Pages per client",
            "Creators, publishers, approvers and managers",
          ],
          link: { label: "Team and roles", to: "/features/team" },
          visual: <Window name="team" hour="day" />,
        },
        {
          title: "No more passwords on WhatsApp.",
          body: "Send the client a link. They sign in on the network itself and choose which Pages to share. You get an email when their accounts arrive. When a login expires, send a new link.",
          link: { label: "How client links work", to: "/features/client-links" },
          visual: <Window name="accounts" hour="dusk" />,
        },
        {
          title: "Month-end goes out under your name.",
          body: "Your logo, your color, your footer. The client opens the report without a login and can save it as a PDF. Change your logo once and every link already in their inbox follows.",
          points: [
            "Rolling dates, or fixed on the month you bill",
            "Zilfu's branding switched off",
          ],
          link: { label: "Analytics and reports", to: "/features/analytics" },
          visual: <Window name="report" hour="noon" />,
        },
      ]}
      swaps={{
        title: "The agency tax.",
        rest: "You've paid it long enough.",
        rows: [
          ["Three Facebook Pages, so three social sets.", "As many per network as the client has."],
          [
            "A freelancer for one busy month, billed as a user.",
            "Add them, remove them, same bill.",
          ],
          ["A client's password, changed a week later.", "They connect it themselves."],
          ["Paying triple for the plan that has approvals.", "On every plan, from $19 a month."],
          ["Reports with somebody else's logo on them.", "Yours, on every plan."],
        ],
      }}
      faq={faq}
      faqTitle="Agency questions."
      related={[
        "/features/approvals",
        "/features/client-links",
        "/features/analytics",
        "/features/team",
      ]}
      final={{
        title: "Move one client this week.",
        rest: "Keep the emails you save.",
        lead: "Set up a workspace, send the link and see how fast the yes comes back. Seven days free, no card.",
      }}
    >
      <Section>
        <Heading title="A week with one client." rest="No chasing in it." />
        <ol className="mt-10 grid gap-3 md:grid-cols-3">
          {week.map(([day, title, text], index) => {
            return (
              <li
                key={day}
                className={`flex min-h-64 flex-col rounded-3xl p-7 sm:p-8 ${["bg-mist", "bg-air", "bg-ink text-white"][index]}`}
              >
                <p className="font-medium opacity-75">{day}</p>
                <h3 className="mt-auto pt-10 text-[1.75rem] heading">{title}</h3>
                <p className="mt-2.5 leading-relaxed text-pretty opacity-80">{text}</p>
              </li>
            );
          })}
        </ol>
      </Section>
      <Section id="price">
        <Heading
          title="Price your agency."
          rest="Only one number moves it."
          lead="Add all the people you like and watch the total stay where it is. Accounts are the only thing we count."
        />
        <div className="mt-10">
          <AgencyBill />
        </div>
        <p className="mt-6 leading-relaxed text-pretty text-slate">
          One thing we don't have: a dashboard on your own domain. The report is yours, the app your
          team works in is Zilfu. Weighing it up? Compare Zilfu with{" "}
          <Link to="/vs/metricool" className={link}>
            Metricool
          </Link>
          ,{" "}
          <Link to="/vs/later" className={link}>
            Later
          </Link>{" "}
          and{" "}
          <Link to="/vs/buffer" className={link}>
            Buffer
          </Link>
          . Running your own brand? See{" "}
          <Link to="/for/business" className={link}>
            Zilfu for businesses
          </Link>
          .
        </p>
      </Section>
    </FeaturePage>
  );
}
