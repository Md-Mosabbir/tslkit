"use client";

import dynamic from "next/dynamic";

/** Client-only, like the studio: WebGPU and canvases. The server index shows until it mounts. */
const ShaderLab = dynamic(() => import("@/components/editor/shader-lab"), { ssr: false, loading: () => null });

export default function EditorLoader() {
  return <ShaderLab />;
}
