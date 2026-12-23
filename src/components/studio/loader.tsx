"use client";

import dynamic from "next/dynamic";

/**
 * The studio runs in the browser only: three/webgpu, canvases and WebGPU.
 * Until it mounts, the server-rendered index that follows it in the DOM shows;
 * globals.css hides that index once the studio's root ([data-studio]) exists.
 */
const Studio = dynamic(() => import("./studio"), { ssr: false, loading: () => null });

export default function StudioLoader({ initial }: { initial: string }) {
  return <Studio initial={initial} />;
}
