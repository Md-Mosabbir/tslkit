import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import StudioLoader from "@/components/studio/loader";
import { ITEMS, getItem } from "@registry/manifest";

export function generateStaticParams() {
  return ITEMS.map((i) => ({ name: i.name }));
}

export async function generateMetadata({ params }: PageProps<"/c/[name]">): Promise<Metadata> {
  const item = getItem((await params).name);
  return item ? { title: item.title, description: item.description } : {};
}

async function Studio({ params }: { params: PageProps<"/c/[name]">["params"] }) {
  const { name } = await params;
  if (!getItem(name)) notFound();
  return <StudioLoader initial={name} />;
}

export default function ComponentPage({ params }: PageProps<"/c/[name]">) {
  return (
    <Suspense fallback={<div className="h-dvh" aria-busy="true" />}>
      <Studio params={params} />
    </Suspense>
  );
}
