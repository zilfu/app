/** What the Open Graph images share: the size, the gradient, the font and the render. */
import { readFile } from "node:fs/promises";
import { Resvg } from "@resvg/resvg-js";
import satori from "satori";

const RESOURCES = new URL("../resources/", import.meta.url);

export const WIDTH = 1200;
export const HEIGHT = 630;

/** The gradient that shows around the sheet. */
export const INSET = 44;

/** --color-ink and --color-haze of the site. */
export const INK = "#0b1016";
export const HAZE = "#838e9b";

/** The same as the site's `display` utility. */
export const TRACKING = -0.042;

export const h = (type, style, children) => {
  return { type, props: { style, children } };
};

const image = async (file, type) => {
  const data = await readFile(new URL(file, import.meta.url));

  return `data:image/${type};base64,${data.toString("base64")}`;
};

const [gradient, mark] = await Promise.all([
  image("../resources/images/og-gradient.jpg", "jpeg"),
  image("../public/apple-touch-icon.png", "png"),
]);

/** The app's screenshot, cropped to the part that a card has room for. */
export const screenshot = await image("../resources/images/og-app.jpg", "jpeg");

export const picture = (src, width, height, style = {}) => {
  return { type: "img", props: { src, width, height, style } };
};

export const logo = (size, color) => {
  return h("div", { display: "flex", alignItems: "center" }, [
    picture(mark, size, size, { borderRadius: size * 0.28 }),
    h(
      "div",
      {
        marginLeft: size * 0.28,
        fontSize: size * 0.74,
        letterSpacing: size * 0.74 * -0.03,
        color,
      },
      "Zilfu",
    ),
  ]);
};

/** The white sheet of the site on the gradient. It runs off the bottom of the image. */
export const sheet = (style, children) => {
  return h(
    "div",
    {
      display: "flex",
      width: WIDTH,
      height: HEIGHT,
      padding: `${INSET}px ${INSET}px 0`,
      // Without this, Satori adds the padding to the size.
      boxSizing: "border-box",
      backgroundImage: `url(${gradient})`,
      backgroundSize: `${WIDTH}px ${HEIGHT}px`,
      fontFamily: "Instrument Sans",
      fontWeight: 600,
    },
    [
      h(
        "div",
        {
          display: "flex",
          flexDirection: "column",
          boxSizing: "border-box",
          width: "100%",
          height: "100%",
          overflow: "hidden",
          borderTopLeftRadius: 44,
          borderTopRightRadius: 44,
          backgroundColor: "#ffffff",
          ...style,
        },
        children,
      ),
    ],
  );
};

// A static file, because Satori can't read woff2 or variable fonts.
const fonts = [
  {
    name: "Instrument Sans",
    data: await readFile(new URL("fonts/InstrumentSans-600.woff", RESOURCES)),
    weight: 600,
    style: "normal",
  },
];

export const render = async (card) => {
  const svg = await satori(card, { width: WIDTH, height: HEIGHT, fonts });

  return new Resvg(svg, { fitTo: { mode: "width", value: WIDTH } }).render().asPng();
};
