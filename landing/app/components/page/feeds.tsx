import { Bookmark, FileText, Heart, MessageCircle, Play, Repeat2 } from "lucide-react";
import { Stage } from "~/components/page/feature-page";
import { Paper } from "~/components/ui/mock";
import { Photo } from "~/components/ui/shot";

/** What a planned week looks like on each network. */

function When({ children }: { children: React.ReactNode }) {
  return (
    <span className="absolute bottom-2 left-2 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-ink tabular-nums">
      {children}
    </span>
  );
}

function Who({ photo = "heart", name, line }: { photo?: string; name: string; line: string }) {
  return (
    <div className="flex items-center gap-3">
      <Photo name={photo} className="size-11 rounded-full" />
      <div>
        <p className="leading-tight font-semibold tight">{name}</p>
        <p className="text-sm text-slate">{line}</p>
      </div>
    </div>
  );
}

const grid = [
  ["rosetta", "Reel, Mon 8:30"],
  ["croissants", "Tue 12:15"],
  ["shot", "Story, Wed 9:00"],
  ["swirl", "Carousel, Thu 8:30"],
  ["heart", "Fri 17:00"],
  ["cafe", "Sat 10:00"],
  ["yellow", ""],
  ["iced", ""],
  ["loaf", ""],
  ["pair", ""],
  ["rolls", ""],
  ["dark-heart", ""],
];

export function InstagramFeed() {
  return (
    <Stage hour="dusk" className="px-4 py-10 sm:px-14 sm:py-16">
      <Paper className="mx-auto max-w-4xl rounded-3xl p-4 text-left sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <Who name="junipercoffee" line="Six posts planned this week" />
          <span className="rounded-full bg-mist px-4 py-2 text-sm font-medium max-sm:hidden">
            Written on Sunday
          </span>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-1.5 sm:grid-cols-6 sm:gap-2">
          {grid.map(([photo, when], index) => {
            return (
              <div
                key={photo}
                className={`relative overflow-hidden rounded-xl ${index > 8 ? "max-sm:hidden" : ""}`}
              >
                <Photo
                  name={photo}
                  className={`aspect-4/5 w-full ${when ? "" : "opacity-45 saturate-50"}`}
                />
                {when && <When>{when}</When>}
              </div>
            );
          })}
        </div>
      </Paper>
    </Stage>
  );
}

const videos = [
  ["stack", "First bake of the day", "14.2K"],
  ["wheel", "Forty seconds of throwing", "9.8K"],
  ["tulip", "How we pour a tulip", "Wed 18:00"],
  ["buns", "Cinnamon, still warm", "Fri 20:00"],
];

export function TikTokFeed() {
  return (
    <Stage hour="night" className="px-4 py-10 sm:px-12 sm:py-16">
      <ul className="mx-auto grid max-w-5xl grid-cols-2 gap-3 text-left text-white sm:grid-cols-4 sm:gap-4">
        {videos.map(([photo, text, note], index) => {
          return (
            <li
              key={photo}
              className={`relative overflow-hidden rounded-3xl shadow-lift ring-1 ring-white/15 ${index % 2 === 1 ? "sm:translate-y-8" : "sm:-translate-y-2"}`}
            >
              <Photo name={photo} className="aspect-9/16 w-full" />
              <div className="absolute inset-0 bg-linear-to-t from-black/85 via-transparent to-transparent" />
              <div className="absolute inset-x-4 bottom-4">
                <p className="flex items-center gap-1.5 text-sm font-medium tabular-nums">
                  {index < 2 && <Play className="size-3.5 fill-current" />}
                  {note}
                </p>
                <p className="mt-1 text-lg leading-tight font-semibold tight text-balance">
                  {text}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </Stage>
  );
}

export function FacebookFeed() {
  return (
    <Stage hour="noon" className="px-4 py-10 sm:py-16">
      <div className="mx-auto grid max-w-4xl items-start gap-4 text-left md:grid-cols-[1.35fr_1fr]">
        <Paper className="overflow-hidden rounded-3xl">
          <div className="p-5">
            <Who name="Juniper Coffee" line="Friday, 17:00" />
            <p className="mt-4 text-lg leading-snug">
              Saturday cupping at eleven. Eight seats, five coffees, no homework. Details in the
              first comment.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-1">
            <Photo name="cafe" className="col-span-3 aspect-2/1 w-full" />
            <Photo name="glasses" className="aspect-square w-full" />
            <Photo name="espresso" className="aspect-square w-full" />
            <Photo name="oak" className="aspect-square w-full" />
          </div>
        </Paper>
        <div className="grid gap-4">
          <Paper className="rounded-3xl p-5">
            <p className="text-slate">This week's Stories</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {["rosetta", "buns", "shot"].map((photo) => {
                return (
                  <Photo
                    key={photo}
                    name={photo}
                    className="aspect-9/16 w-full rounded-2xl ring-2 ring-azure ring-offset-2"
                  />
                );
              })}
            </div>
          </Paper>
          <Paper className="rounded-3xl p-5">
            <p className="font-semibold tight">Juniper Coffee</p>
            <p className="mt-1 leading-snug">
              Book here: <span className="text-azure">juniper.example/cupping</span>
            </p>
            <p className="mt-2 text-sm text-slate">First comment, 5 minutes later</p>
          </Paper>
        </div>
      </div>
    </Stage>
  );
}

const slides = [
  ["What a cup of coffee costs us", "bg-ink text-white"],
  ["Beans: $0.62", "bg-air"],
  ["Rent and people: $2.10", "bg-frost"],
];

export function LinkedInFeed() {
  return (
    <Stage hour="day" className="px-4 py-10 sm:py-16">
      <div className="mx-auto grid max-w-5xl items-start gap-4 text-left md:grid-cols-[1.5fr_1fr]">
        <Paper className="rounded-3xl p-5 sm:p-6">
          <Who name="Maya Rossi" line="Founder at Juniper Coffee. Tuesday, 8:30" />
          <p className="mt-4 text-lg leading-snug">
            People ask why a flat white costs $4. So I wrote down where the four dollars go.
          </p>
          <div className="mt-4 grid grid-cols-[1.3fr_1fr] gap-2 overflow-hidden rounded-2xl sm:grid-cols-[1.3fr_1fr_1fr]">
            {slides.map(([text, look], index) => {
              return (
                <p
                  key={text}
                  className={`flex min-h-52 flex-col justify-end rounded-2xl p-4 text-xl heading ${look} ${index === 2 ? "max-sm:hidden" : ""}`}
                >
                  {text}
                </p>
              );
            })}
          </div>
          <p className="mt-3 flex items-center gap-2 text-sm text-slate">
            <FileText className="size-4" /> PDF, 9 pages
          </p>
        </Paper>
        <div className="grid gap-4">
          <Paper className="overflow-hidden rounded-3xl">
            <div className="p-5 pb-4">
              <Who name="Juniper Coffee" line="Company page. Thursday, 12:15" />
              <p className="mt-3 leading-snug">We're hiring a weekend barista.</p>
            </div>
            <Photo name="cafe" className="aspect-2/1 w-full" />
            <div className="bg-mist px-5 py-3.5">
              <p className="font-semibold tight">Weekend barista, Milan</p>
              <p className="text-sm text-slate">juniper.example</p>
            </div>
          </Paper>
        </div>
      </div>
    </Stage>
  );
}

const pins = [
  [
    ["wheel", "aspect-2/3", "Throwing a tall vase"],
    ["jars", "aspect-4/3", "Shelf styling, three ways"],
  ],
  [
    ["pots", "aspect-4/3", "First firing"],
    ["stack", "aspect-3/4", "A baker's morning"],
  ],
  [
    ["tulip", "aspect-3/4", "Latte art for beginners"],
    ["hands", "aspect-4/3", "Pinch pots at home"],
  ],
  [
    ["knots", "aspect-4/3", "Pistachio knots"],
    ["loaf", "aspect-3/4", "Sourdough, day two"],
  ],
];

export function PinterestFeed() {
  return (
    <Stage hour="dawn" className="px-4 py-10 sm:px-12 sm:py-14">
      <div className="mx-auto grid max-w-5xl grid-cols-2 items-start gap-3 text-left sm:grid-cols-4 sm:gap-4">
        {pins.map((column, index) => {
          return (
            <ul
              key={column[0][0]}
              className={`grid gap-3 sm:gap-4 ${index > 1 ? "max-sm:hidden" : ""}`}
            >
              {column.map(([photo, shape, title]) => {
                return (
                  <li key={photo}>
                    <Paper className="overflow-hidden rounded-3xl">
                      <Photo name={photo} className={`w-full ${shape}`} />
                      <p className="px-4 py-3 leading-tight font-semibold tight text-balance">
                        {title}
                      </p>
                    </Paper>
                  </li>
                );
              })}
            </ul>
          );
        })}
      </div>
    </Stage>
  );
}

const thoughts = [
  ["Mon 9:00", "Unpopular opinion: the second coffee is the good one.", "1,204", "88"],
  [
    "Wed 18:00",
    "A regular asked for the usual. I made the usual. I felt like a movie.",
    "842",
    "61",
  ],
  ["Fri 9:00", "Which one stays on the menu: orange cold brew or the maple flat white?", "", ""],
];

export function ThreadsFeed() {
  return (
    <Stage hour="dusk" className="grid place-items-center px-4 py-10 sm:py-16">
      <Paper className="w-full max-w-2xl divide-y divide-line rounded-3xl px-5 text-left sm:px-7">
        {thoughts.map(([when, text, likes, replies]) => {
          return (
            <div key={when} className="flex gap-4 py-5">
              <Photo name="heart" className="size-11 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1">
                <p className="flex justify-between gap-3">
                  <span className="font-semibold tight">
                    junipercoffee <span className="text-slate max-sm:hidden">› Coffee</span>
                  </span>
                  <span className="whitespace-nowrap text-slate tabular-nums">{when}</span>
                </p>
                <p className="mt-1 text-xl leading-snug tight text-pretty">{text}</p>
                {likes ? (
                  <p className="mt-3 flex gap-5 text-slate tabular-nums [&_svg]:size-4.5 [&>span]:flex [&>span]:items-center [&>span]:gap-1.5">
                    <span>
                      <Heart /> {likes}
                    </span>
                    <span>
                      <MessageCircle /> {replies}
                    </span>
                  </p>
                ) : (
                  <p className="mt-3 w-fit rounded-full bg-mist px-3 py-1 text-sm font-medium">
                    Scheduled
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </Paper>
    </Stage>
  );
}

export function XFeed() {
  return (
    <Stage hour="night" className="px-4 py-10 sm:py-16">
      <div className="mx-auto grid max-w-4xl items-start gap-4 text-left md:grid-cols-2">
        <Paper className="rounded-3xl p-5 sm:p-6">
          <Who name="Juniper Coffee" line="@junipercoffee" />
          <p className="mt-4 text-xl leading-snug tight">
            We tested nine grinders so you don't have to. The cheapest one came second.
          </p>
          <Photo name="shot" className="mt-4 aspect-video w-full rounded-2xl" />
          <p className="mt-4 flex justify-between text-slate tabular-nums [&_svg]:size-4.5 [&>span]:flex [&>span]:items-center [&>span]:gap-1.5">
            <span>
              <MessageCircle /> 94
            </span>
            <span>
              <Repeat2 /> 261
            </span>
            <span>
              <Heart /> 1.8K
            </span>
            <span>
              <Bookmark /> 402
            </span>
          </p>
        </Paper>
        <div className="grid gap-4">
          {[
            ["Wed 18:00", "Espresso is just coffee with somewhere to be."],
            [
              "Fri 9:00",
              "Tomorrow, 11am: free cupping. Eight seats. First come, first caffeinated.",
            ],
          ].map(([when, text]) => {
            return (
              <Paper key={when} className="rounded-3xl p-5 sm:p-6">
                <p className="flex justify-between">
                  <span className="font-semibold tight">Juniper Coffee</span>
                  <span className="whitespace-nowrap text-slate tabular-nums">{when}</span>
                </p>
                <p className="mt-2 text-xl leading-snug tight text-pretty">{text}</p>
                <p className="mt-4 w-fit rounded-full bg-mist px-3 py-1 text-sm font-medium tabular-nums">
                  {text.length} / 280
                </p>
              </Paper>
            );
          })}
        </div>
      </div>
    </Stage>
  );
}
