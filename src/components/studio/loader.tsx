"use client";

import dynamic from "next/dynamic";

/** The studio runs in the browser only: three/webgpu, canvases and WebGPU. */
const Studio = dynamic(() => import("./studio"), {
  ssr: false,
  loading: () => <div className="h-dvh" aria-busy="true" />,
});

export default function StudioLoader({ initial }: { initial: string }) {
  return <Studio initial={initial} />;
}
