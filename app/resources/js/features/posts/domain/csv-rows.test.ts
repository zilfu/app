import { describe, expect, it } from "vitest";
import type { Account } from "@/shared/types";
import { parseCsv } from "./csv";
import { listSources, matchAccounts } from "./csv-accounts";
import { assignRole, readTable } from "./csv-columns";
import { type BuildOptions, buildRows, guessMediaType, readStatus, splitLinks } from "./csv-rows";

const NOW = Date.UTC(2027, 0, 1);

function account(id: number, social: string, handler: string, name = handler): Account {
  return {
    id,
    social,
    handler,
    display_name: name,
    avatar: null,
    is_active: true,
    quota_parked_at: null,
    disconnected_at: null,
  };
}

const instagram = account(1, "instagram", "acme.coffee", "Acme Coffee");
const facebook = account(2, "facebook", "", "Acme Coffee");
const x = account(3, "x", "acmecoffee", "Acme");
const youtube = account(4, "youtube", "acmetube", "Acme TV");
const pinterest = account(5, "pinterest", "acmepins", "Acme Pins");
const all = [instagram, facebook, x, youtube, pinterest];

/** Read a file the way the page does at first. */
function read(csv: string, options: Partial<BuildOptions> = {}) {
  const table = readTable(parseCsv(csv));
  const sources = listSources(table, table.columns);

  return {
    table,
    sources,
    roles: Object.fromEntries(
      table.columns.map((column) => {
        return [column.name, column.role];
      }),
    ),
    ...buildRows({
      table,
      columns: table.columns,
      order: "dmy",
      zone: "UTC",
      accounts: all,
      matches: matchAccounts(sources, all),
      boards: {},
      asDrafts: false,
      now: NOW,
      ...options,
    }),
  };
}

/** The accounts found for each source of a file. */
function match(csv: string, accounts = all) {
  const table = readTable(parseCsv(csv));
  const sources = listSources(table, table.columns);

  return Object.values(matchAccounts(sources, accounts));
}

describe("a Hootsuite export", () => {
  // Hootsuite documents only some of these names.
  const file = [
    "Scheduled Time,Social Network,Social Account,Content,Media Links,Status,Internal Comments",
    '2027-02-01 09:00,INSTAGRAM,acme.coffee,"New beans, today","https://hs.example.com/a.jpg?X=1,2, https://hs.example.com/b.mp4",Scheduled,Looks good',
    '2027-02-01 09:00,FACEBOOK_PAGE,Acme Coffee,"New beans, today","https://hs.example.com/a.jpg?X=1,2, https://hs.example.com/b.mp4",Scheduled,',
    "2027-02-02 10:00,TWITTER,@acmecoffee,Not decided,,Pending approval,",
    "2026-12-01 10:00,TWITTER,@acmecoffee,Long gone,,Published,",
  ].join("\n");

  it("finds the columns, and leaves the team's comments out", () => {
    expect(read(file).roles).toEqual({
      "Scheduled Time": "date",
      "Social Network": "network",
      "Social Account": "account",
      Content: "text",
      "Media Links": "media",
      Status: "status",
      "Internal Comments": "skip",
    });
  });

  it("joins the records of one post, and skips the published ones", () => {
    const { ready, problems, skipped } = read(file);

    expect(problems).toEqual([]);
    expect(skipped).toEqual([{ line: 5, text: "Long gone", message: "Already published." }]);
    expect(ready).toHaveLength(2);
    expect(ready[0].accounts).toEqual([instagram, facebook]);
    expect(ready[0].payload).toMatchObject({
      line: 2,
      at: Date.UTC(2027, 1, 1, 9),
      is_draft: false,
      comment: null,
    });
    expect(ready[0].payload.items[0].main).toEqual({
      content: "New beans, today",
      media: [
        { url: "https://hs.example.com/a.jpg?X=1,2", type: "image" },
        { url: "https://hs.example.com/b.mp4", type: "video" },
      ],
    });
  });

  it("keeps a post without its approval as a draft", () => {
    expect(read(file).ready[1].payload.is_draft).toBe(true);
  });
});

describe("the other columns of a Hootsuite export", () => {
  // Its help center lists the author, media type, approval history and comments, and its API
  // names the networks like this.
  const file = [
    "Date,Author,Social Network,Scheduled Time,Media Type,Content,Media Links,Approval History,Internal Comments,Post URL",
    '2027-01-01 08:00,Sara,INSTAGRAMBUSINESS,2027-02-01 09:00,Image,New beans,https://hs.example.com/a,Approved by Tom,"Sara, 2027-01-01: is this a comment?",https://example.com/p/1',
    "2027-01-01 08:00,Sara,FACEBOOKPAGE,2027-02-01 09:00,Image,New beans,https://hs.example.com/a,Approved by Tom,,https://example.com/p/2",
    "2027-01-01 08:00,Sara,FACEBOOKGROUP,2027-02-01 09:00,,For the group,,,,",
  ].join("\n");

  it("uses the planned time and leaves the team's notes out", () => {
    const { roles, ready, unmatched } = read(file);

    expect(roles).toEqual({
      Date: "skip",
      Author: "skip",
      "Social Network": "network",
      "Scheduled Time": "date",
      "Media Type": "skip",
      Content: "text",
      "Media Links": "media",
      "Approval History": "skip",
      "Internal Comments": "skip",
      "Post URL": "skip",
    });
    expect(ready).toHaveLength(1);
    expect(ready[0].at).toBe(Date.UTC(2027, 1, 1, 9));
    expect(ready[0].accounts).toEqual([instagram, facebook]);
    expect(unmatched).toBe(1);
  });
});

describe("a Metricool file", () => {
  const file = [
    "Text,Date,Time,Draft,Facebook,Twitter/X,GBP,Instagram,Picture Url 1,Picture Url 2,Alt text picture 1,First Comment Text,Brand name (Optional)",
    "Hello,2027-02-01,09:00:00,FALSE,TRUE,FALSE,FALSE,TRUE,https://m.example.com/1.jpg,https://m.example.com/2.jpg,A cup,Order here,Acme",
    "Later,2027-02-02,09:00:00,TRUE,FALSE,TRUE,FALSE,FALSE,,,,,Acme",
    "Nowhere,2027-02-03,09:00:00,FALSE,FALSE,FALSE,TRUE,FALSE,,,,,Acme",
  ].join("\n");

  it("reads its networks, separate time, pictures and first comment", () => {
    const { roles, ready, problems, unmatched } = read(file);

    expect(roles).toMatchObject({
      Date: "date",
      Time: "time",
      Draft: "status",
      Facebook: "flag:facebook",
      "Twitter/X": "flag:x",
      GBP: "skip",
      "Picture Url 2": "media",
      "Alt text picture 1": "skip",
      "First Comment Text": "comment",
    });
    expect(ready[0].accounts).toEqual([instagram, facebook]);
    expect(ready[0].at).toBe(Date.UTC(2027, 1, 1, 9));
    expect(ready[0].mediaCount).toBe(2);
    expect(ready[0].payload.comment?.content).toBe("Order here");
    expect(ready[1].payload.is_draft).toBe(true);
    expect(problems).toEqual([]);
    // Google Business isn't connected.
    expect(unmatched).toBe(1);
  });
});

describe("a file without a header", () => {
  it("finds the columns by their values", () => {
    const { table, sources, ready } = read(
      "02/01/2027 09:30,Read our post,https://example.com/post\n",
      {
        matches: { "": ["3"] },
      },
    );

    expect(
      table.columns.map((column) => {
        return column.role;
      }),
    ).toEqual(["date", "text", "skip"]);
    expect(sources[0].label).toBe("All posts");
    expect(ready[0].line).toBe(1);
  });
});

describe("matchAccounts", () => {
  it("takes the only account of a network, even under another name", () => {
    expect(match("Network,Account,Text\nInstagram,The old name,Hi")).toEqual([["1"]]);
  });

  it("leaves the choice open when several accounts could be meant", () => {
    const second = account(6, "instagram", "acme.tea");

    expect(match("Network,Text\nInstagram,Hi", [...all, second])).toEqual([[]]);
    expect(match("Network,Account,Text\nInstagram,One,Hi\nInstagram,Two,Hi")).toEqual([[], []]);
    expect(match("Account,Text\nAcme Coffee,Hi")).toEqual([[]]);
  });

  it("never picks an account for a network that Zilfu doesn't have", () => {
    expect(match("Network,Text\nGoogle Business,Hi", [x])).toEqual([[]]);
  });

  it("reads the network inside the account's name", () => {
    expect(match("Account,Text\nAcme Coffee (Instagram),Hi")).toEqual([["1"]]);
  });

  it("asks before every post goes to one of several accounts", () => {
    expect(match("Text\nHi")).toEqual([[]]);
    expect(match("Text\nHi", [x])).toEqual([["3"]]);
  });
});

describe("buildRows", () => {
  it("explains the dates it can't read", () => {
    const table = readTable(parseCsv("Date,Network,Text\n2027-02-01,X,No time\nsoon,X,No date"));

    const { problems } = read("Date,Network,Text\n2027-02-01,X,No time\nsoon,X,No date", {
      table,
      columns: assignRole(table.columns, 0, "date"),
    });

    expect(
      problems.map((problem) => {
        return problem.message;
      }),
    ).toEqual(["The date “2027-02-01” has no time.", "Zilfu can't read the date “soon”."]);
  });

  it("makes a post without a date a draft, and puts it last", () => {
    const { ready } = read("Date,Network,Text\n,X,Someday\n2027-02-01 10:00,X,Soon");

    expect(
      ready.map((row) => {
        return [row.text, row.payload.is_draft];
      }),
    ).toEqual([
      ["Soon", false],
      ["Someday", true],
    ]);
  });

  it("adds the link to the text once, and gives a pin its own link and board", () => {
    const link = "https://example.com/menu";

    const { ready } = read(
      `Network,Text,Link,Image\nX,Our menu,${link},\nX,See ${link},${link},\nPinterest,Our menu,${link},https://example.com/a.jpg`,
      { boards: { "5": "board-1" } },
    );

    expect(ready[0].payload.items[0].main.content).toBe(`Our menu\n\n${link}`);
    expect(ready[1].payload.items[0].main.content).toBe(`See ${link}`);
    expect(ready[2].payload.items[0]).toMatchObject({
      main: { content: "Our menu" },
      metadata: { link, board_id: "board-1" },
    });
  });

  it("titles a YouTube video with the first line of its text", () => {
    const { ready } = read(
      'Network,Text,Video\nYouTube,"How we roast <b>\nMore below",https://example.com/v/123',
    );

    expect(ready[0].payload.items[0]).toMatchObject({
      main: { media: [{ type: "video" }] },
      metadata: { title: "How we roast b", privacy_status: "private" },
    });
  });

  it("saves everything as drafts when asked, and keeps the dates", () => {
    const { ready } = read("Date,Network,Text\n2027-02-01 10:00,X,Soon", { asDrafts: true });

    expect(ready[0].payload).toMatchObject({ is_draft: true, at: Date.UTC(2027, 1, 1, 10) });
  });
});

it("gives a single role to one column only", () => {
  const { columns } = readTable(parseCsv("Text,Notes\nHi,Yo"));

  const changed = assignRole(columns, 1, "text").map((column) => {
    return column.role;
  });

  expect(changed).toEqual(["skip", "text"]);
});

it("reads the words tools use for a status", () => {
  expect(readStatus("Pending Approval")).toBe("draft");
  expect(readStatus("TRUE")).toBe("draft");
  expect(readStatus("Not approved")).toBe("draft");
  expect(readStatus("Published")).toBe("published");
  expect(readStatus("Approved")).toBeNull();
  expect(readStatus("Scheduled")).toBeNull();
  expect(readStatus("FALSE")).toBeNull();
});

it("splits links by any separator", () => {
  expect(splitLinks("https://a.test/1.jpg; https://a.test/2.jpg\nhttps://a.test/3.jpg,")).toEqual([
    "https://a.test/1.jpg",
    "https://a.test/2.jpg",
    "https://a.test/3.jpg",
  ]);
});

it("guesses the type of a file from its link", () => {
  expect(guessMediaType("https://a.test/a.MP4?x=1", "x")).toBe("video");
  expect(guessMediaType("https://a.test/a.pdf", "linkedin")).toBe("document");
  expect(guessMediaType("https://a.test/file/1", "x")).toBe("image");
  expect(guessMediaType("https://a.test/file/1", "youtube")).toBe("video");
  expect(guessMediaType("https://a.test/a.png", "youtube")).toBe("image");
});
