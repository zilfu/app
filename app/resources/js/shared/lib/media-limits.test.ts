import { describe, expect, it } from "vitest";
import type { Media } from "@/shared/types";
import {
  type MediaLimits,
  mediaIssue,
  mediaIssues,
  shapeIssue,
  uploadIssue,
  videoLimitsAcross,
} from "./media-limits";
import { limitsKeyFor } from "./stories";

const limits: MediaLimits = {
  mimes: [
    "image/jpeg",
    "image/png",
    "image/webp",
    "video/mp4",
    "video/quicktime",
    "application/pdf",
  ],
  upload: { image: 100 * 1024 * 1024, video: 2 * 1024 * 1024 * 1024, document: 100 * 1024 * 1024 },
  image: { max_bytes: 32 * 1024 * 1024, max_pixels: 60_000_000 },
  video: {
    max_bytes: 1024 * 1024 * 1024,
    max_width: 1920,
    max_duration: 1200,
  },
  documents: { linkedin: { max_bytes: 100 * 1024 * 1024 } },
};

function media(overrides: Partial<Media> = {}): Media {
  return {
    id: 1,
    type: "image",
    url: "https://cdn.test/photo.jpg",
    name: null,
    mime: "image/jpeg",
    width: 1080,
    height: 1080,
    size: 1024,
    alt: null,
    order: 0,
    ...overrides,
  };
}

describe("mediaIssue", () => {
  it("passes an attachment within every limit", () => {
    expect(mediaIssue(media(), limits)).toBeNull();
  });

  it("names the file it is complaining about", () => {
    const issue = mediaIssue(media({ name: "sunset.jpg", width: 9000, height: 8000 }), limits);

    expect(issue).toBe(
      "sunset.jpg is 9000×8000px (72MP), which is more than we can process; the maximum is 60MP. Resize it before uploading.",
    );
  });

  it("falls back to naming the kind of file when it has no name", () => {
    expect(mediaIssue(media({ width: 9000, height: 8000 }), limits)).toMatch(/^This image is/);
    expect(
      mediaIssue(media({ type: "video", mime: "video/mp4", width: 3840, height: 2160 }), limits),
    ).toMatch(/^This video is/);
  });

  it("passes an image far wider than any network displays", () => {
    expect(mediaIssue(media({ width: 4283, height: 6425 }), limits)).toBeNull();
  });

  it("passes the picture an iPhone takes", () => {
    expect(mediaIssue(media({ width: 6048, height: 8064 }), limits)).toBeNull();
  });

  it("says nothing about an image a network would refuse but we can resize", () => {
    expect(mediaIssue(media({ size: 8 * 1024 * 1024 }), limits)).toBeNull();
  });

  it("reports a file heavier than we can process", () => {
    expect(mediaIssue(media({ size: 40 * 1024 * 1024 }), limits)).toBe(
      "This image is 40MB, which is more than we can process; the maximum is 32MB. Resize it before uploading.",
    );
  });

  it("holds images to their own weight limit, not the video one", () => {
    const size = 40 * 1024 * 1024;

    expect(mediaIssue(media({ size }), limits)).toContain("the maximum is 32MB");
    expect(mediaIssue(media({ type: "video", mime: "video/mp4", size }), limits)).toBeNull();
  });

  it("holds video to a width, which no network resizes for us", () => {
    const wide = media({ type: "video", mime: "video/mp4", width: 3840, height: 2160 });

    expect(mediaIssue(wide, limits)).toBe(
      "This video is 3840px wide; the maximum is 1920px. Export it narrower and upload it again.",
    );
  });

  it("passes a vertical video taller than the width limit", () => {
    const vertical = media({ type: "video", mime: "video/mp4", width: 1080, height: 2340 });

    expect(mediaIssue(vertical, limits)).toBeNull();
  });

  it("lets an image the server has yet to measure through", () => {
    expect(mediaIssue(media({ width: 0, height: 0 }), limits)).toBeNull();
    expect(mediaIssue(media({ width: 0, height: 1080 }), limits)).toBeNull();
  });

  it("lets an unmeasured video through", () => {
    const unmeasured = media({ type: "video", mime: "video/mp4", width: 0, height: 0 });

    expect(mediaIssue(unmeasured, limits)).toBeNull();
  });

  it("reports a video running longer than the limit", () => {
    const long = media({ type: "video", mime: "video/mp4", duration: 1200.4 });

    expect(mediaIssue(long, limits)).toBe(
      "This video runs 20 min 1s; the maximum is 20 min. Trim it and upload it again.",
    );
  });

  it("reports a file type the platforms do not take", () => {
    expect(mediaIssue(media({ mime: "image/gif" }), limits)).toContain("image/gif");
  });

  it("ignores an attachment that was never measured", () => {
    const imported = media({ width: null, height: null, size: null });

    expect(mediaIssue(imported, limits)).toBeNull();
  });
});

describe("mediaIssues", () => {
  it("keys every issue by URL and surfaces the first one", () => {
    const ok = media({ url: "https://cdn.test/ok.jpg" });

    const bad = media({
      url: "https://cdn.test/bad.jpg",
      name: "bad.jpg",
      width: 9000,
      height: 8000,
    });

    const { issues, firstIssue } = mediaIssues([ok, bad], limits);

    expect(Object.keys(issues)).toEqual(["https://cdn.test/bad.jpg"]);
    expect(firstIssue).toContain("bad.jpg");
  });

  it("flags nothing when the limits are not known yet", () => {
    const { issues, firstIssue } = mediaIssues([media({ width: 9000, height: 9000 })], undefined);

    expect(issues).toEqual({});
    expect(firstIssue).toBeNull();
  });
});

function file(name: string, type: string, size: number): File {
  return { name, type, size } as File;
}

describe("uploadIssue", () => {
  it("accepts a file within the ceiling", () => {
    expect(uploadIssue(file("photo.jpg", "image/jpeg", 12 * 1024 * 1024), limits)).toBeNull();
  });

  it("refuses a file past the ceiling, naming it", () => {
    const huge = file("scan.jpg", "image/jpeg", 300 * 1024 * 1024);

    expect(uploadIssue(huge, limits)).toBe(
      "scan.jpg is 300MB, which is more than we accept; the maximum upload is 100MB.",
    );
  });

  it("holds video to its own, larger ceiling", () => {
    const size = 500 * 1024 * 1024;

    expect(uploadIssue(file("clip.mp4", "video/mp4", size), limits)).toBeNull();
    expect(uploadIssue(file("scan.jpg", "image/jpeg", size), limits)).toContain(
      "more than we accept",
    );
  });

  it("refuses a file type the platforms do not take", () => {
    expect(uploadIssue(file("anim.gif", "image/gif", 1000), limits)).toContain("image/gif");
  });

  it("waves everything through when the limits are not known yet", () => {
    expect(uploadIssue(file("scan.jpg", "image/jpeg", 900 * 1024 * 1024), undefined)).toBeNull();
  });
});

describe("limitsKeyFor", () => {
  it("names the limits of a story apart from those of a post", () => {
    expect(limitsKeyFor("instagram", false)).toBe("instagram");
    expect(limitsKeyFor("instagram", true)).toBe("instagram_story");
  });
});

describe("videoLimitsAcross", () => {
  const withOverrides: MediaLimits = {
    ...limits,
    video_overrides: {
      instagram: {
        max_bytes: 300 * 1024 * 1024,
        max_duration: 900,
        max_carousel_duration: 60,
      },
      threads: { max_duration: 300 },
      instagram_story: { max_bytes: 100 * 1024 * 1024, max_duration: 60 },
    },
  };

  function clip(duration: number, overrides: Partial<Media> = {}): Media {
    return media({
      type: "video",
      mime: "video/mp4",
      name: "clip.mp4",
      width: 1080,
      height: 1920,
      duration,
      ...overrides,
    });
  }

  it("gives back the globals when nothing is selected", () => {
    expect(videoLimitsAcross(withOverrides, [])).toEqual(limits.video);
    expect(mediaIssues([clip(90)], withOverrides, ["instagram"]).firstIssue).toBeNull();
    expect(mediaIssues([clip(90)], withOverrides, ["instagram_story"]).firstIssue).toContain("60s");
  });

  it("gives back the globals for a network without limits of its own", () => {
    expect(videoLimitsAcross(withOverrides, ["x"])).toEqual(limits.video);
  });

  it("applies the limits of a network that takes less", () => {
    expect(videoLimitsAcross(withOverrides, ["instagram"])).toEqual({
      max_bytes: 300 * 1024 * 1024,
      max_width: 1920,
      max_duration: 900,
    });
  });

  it("takes the strictest of a mixed selection, since one file goes to all of them", () => {
    expect(videoLimitsAcross(withOverrides, ["instagram", "threads", "x"])).toEqual({
      max_bytes: 300 * 1024 * 1024,
      max_width: 1920,
      max_duration: 300,
    });
  });

  it("clears a ten-minute Reel and refuses it once Threads joins", () => {
    expect(mediaIssues([clip(600)], withOverrides, ["instagram"]).firstIssue).toBeNull();
    expect(mediaIssues([clip(600)], withOverrides, ["instagram", "threads"]).firstIssue).toBe(
      "clip.mp4 runs 10 min; the maximum is 5 min. Trim it and upload it again.",
    );
  });

  it("holds a video in an Instagram carousel to a minute", () => {
    const files = [clip(90), media()];

    expect(mediaIssues(files, withOverrides, ["instagram"]).firstIssue).toBe(
      "clip.mp4 runs 90s; the maximum in a carousel is 60s. Trim it and upload it again.",
    );
    expect(mediaIssues(files, withOverrides, ["threads"]).firstIssue).toBeNull();
  });
});

describe("shapeIssue", () => {
  const shaped: MediaLimits = {
    ...limits,
    image_shapes: { instagram: { min_aspect: 0.8, max_aspect: 1.91 } },
  };

  const portrait = media({ name: "portrait.jpg", width: 1080, height: 1620 });

  it("refuses an image taller than the network takes", () => {
    expect(shapeIssue(portrait, shaped, "instagram")).toBe(
      "portrait.jpg is 1080×1620px (0.67:1), which Instagram does not accept: it takes between 0.8:1 and 1.91:1. Crop it and upload it again.",
    );
  });

  it("refuses an image wider than the network takes", () => {
    expect(shapeIssue(media({ width: 3000, height: 1000 }), shaped, "instagram")).toContain("3:1");
  });

  it("passes an image sitting exactly on a bound", () => {
    expect(shapeIssue(media({ width: 1080, height: 1350 }), shaped, "instagram")).toBeNull();
    expect(shapeIssue(media({ width: 1910, height: 1000 }), shaped, "instagram")).toBeNull();
  });

  it("leaves the shape alone for a network that states no bounds", () => {
    expect(shapeIssue(portrait, shaped, "linkedin")).toBeNull();
  });

  it("leaves a vertical video alone", () => {
    const reel = media({ type: "video", mime: "video/mp4", width: 1080, height: 1920 });

    expect(shapeIssue(reel, shaped, "instagram")).toBeNull();
  });

  it("leaves an unmeasured image alone", () => {
    expect(shapeIssue(media({ width: null, height: null }), shaped, "instagram")).toBeNull();
    expect(shapeIssue(media({ width: 0, height: 0 }), shaped, "instagram")).toBeNull();
  });

  it("blocks the submit when every selected network refuses the shape", () => {
    const { firstIssue, firstWarning } = mediaIssues([portrait], shaped, ["instagram"]);

    expect(firstIssue).toContain("does not accept");
    expect(firstWarning).toBeNull();
  });

  it("only warns when the shape suits some of the selection", () => {
    const { firstIssue, firstWarning, warnings } = mediaIssues([portrait], shaped, [
      "instagram",
      "linkedin",
    ]);

    expect(firstIssue).toBeNull();
    expect(firstWarning).toContain("Instagram");
    expect(warnings[portrait.url]).toBeDefined();
  });

  it("says nothing about a shape when no network is selected yet", () => {
    const { firstIssue, firstWarning } = mediaIssues([portrait], shaped, []);

    expect(firstIssue).toBeNull();
    expect(firstWarning).toBeNull();
  });

  it("keeps a real refusal over a shape warning", () => {
    const huge = media({ name: "huge.jpg", width: 9000, height: 9000, size: 40 * 1024 * 1024 });
    const { firstIssue, firstWarning } = mediaIssues([huge], shaped, ["instagram", "linkedin"]);

    expect(firstIssue).toContain("huge.jpg");
    expect(firstWarning).toBeNull();
  });
});

describe("a PDF", () => {
  const pdf = media({
    type: "document",
    url: "https://cdn.test/deck.pdf",
    name: "deck.pdf",
    mime: "application/pdf",
    width: 0,
    height: 0,
  });

  it("goes to LinkedIn, or to no network yet", () => {
    expect(mediaIssues([pdf], limits, ["linkedin"]).firstIssue).toBeNull();
    expect(mediaIssues([pdf], limits).firstIssue).toBeNull();
  });

  it("is refused when another network is selected too", () => {
    expect(mediaIssues([pdf], limits, ["linkedin", "instagram"]).firstIssue).toBe(
      "deck.pdf is a PDF, which only LinkedIn can publish. Remove the file, or take the other networks off this post.",
    );
  });

  it("is refused next to other files", () => {
    const { issues } = mediaIssues([media(), pdf], limits, ["linkedin"]);

    expect(issues).toEqual({
      [pdf.url]:
        "deck.pdf is a PDF, which must be the only file in a post. Remove the other files.",
    });
  });

  it("is refused above LinkedIn's limit", () => {
    const heavy = { ...pdf, size: 101 * 1024 * 1024 };

    expect(mediaIssues([heavy], limits, ["linkedin"]).firstIssue).toBe(
      "deck.pdf is 101MB; the maximum is 100MB. Compress it and upload it again.",
    );
  });
});
