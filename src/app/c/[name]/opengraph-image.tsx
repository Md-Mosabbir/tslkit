import { CATEGORIES, ITEMS, getItem } from "@registry/manifest";
import { ogImage, OG_SIZE } from "@/lib/og";

export const alt = "A tslkit component";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return ITEMS.map((i) => ({ name: i.name }));
}

export default async function Image({ params }: { params: Promise<{ name: string }> }) {
  const item = getItem((await params).name);
  const category = CATEGORIES.find((c) => c.id === item?.category)?.title ?? "Component";
  return ogImage({
    eyebrow: `${category} · tslkit`,
    title: item?.title ?? "Component",
    description: item?.description ?? "",
  });
}
