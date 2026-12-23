import { ogImage, OG_SIZE } from "@/lib/og";
import { SITE } from "@/lib/site";

export const alt = `${SITE.name}: ${SITE.tagline}`;
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage({
    eyebrow: "three.js component registry",
    title: SITE.tagline,
    description:
      "Props, nature, effects and vehicles you copy into your project, each with a live preview and its node graph.",
  });
}
