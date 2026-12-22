// The app's fonts come from a Google Fonts stylesheet on another origin, which the
// image exporter cannot read. This fetches the same faces once and inlines them.
const FONT_CSS_URL =
  "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=Shrikhand&display=swap";

let cached: Promise<string> | null = null;

const toDataUrl = async (url: string) => {
  const blob = await (await fetch(url)).blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

export function getPostFontCss(): Promise<string> {
  if (!cached) {
    cached = (async () => {
      const css = await (await fetch(FONT_CSS_URL)).text();
      // Keep only the latin faces: the posts are lowercase English.
      const faces = css.split("/* ").filter((block) => block.startsWith("latin */"));
      const latin = faces.map((b) => b.slice(b.indexOf("@font-face"))).join("\n");
      const urls = [...new Set([...latin.matchAll(/url\((https:[^)]+)\)/g)].map((m) => m[1]))];
      let out = latin;
      for (const url of urls) out = out.split(url).join(await toDataUrl(url));
      return out;
    })().catch((e) => {
      cached = null;
      throw e;
    });
  }
  return cached;
}
