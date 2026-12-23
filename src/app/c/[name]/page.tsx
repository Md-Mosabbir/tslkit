import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import StudioLoader from "@/components/studio/loader";
import { JsonLd, StaticIndex } from "@/components/static-index";
import { ITEMS, getItem } from "@registry/manifest";

export function generateStaticParams() {
  return ITEMS.map((i) => ({ name: i.name }));
}

export async function generateMetadata({ params }: PageProps<"/c/[name]">): Promise<Metadata> {
  const item = getItem((await params).name);
  if (!item) return {};
  const url = `/c/${item.name}`;
  return {
    title: item.title,
    description: item.description,
    alternates: { canonical: url },
    openGraph: { type: "article", url, title: `${item.title} · tslkit`, description: item.description },
    twitter: { card: "summary_large_image", title: `${item.title} · tslkit`, description: item.description },
  };
}

async function Studio({ params }: { params: PageProps<"/c/[name]">["params"] }) {
  const { name } = await params;
  const item = getItem(name);
  if (!item) notFound();
  return (
    <>
      <StudioLoader initial={name} />
      <StaticIndex item={item} />
      <JsonLd item={item} />
    </>
  );
}

export default function ComponentPage({ params }: PageProps<"/c/[name]">) {
  return (
    <Suspense fallback={<div className="h-dvh" aria-busy="true" />}>
      <Studio params={params} />
    </Suspense>
  );
}
