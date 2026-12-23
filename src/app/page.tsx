import StudioLoader from "@/components/studio/loader";
import { JsonLd, StaticIndex } from "@/components/static-index";

export default function Home() {
  return (
    <>
      <StudioLoader initial="jeep" />
      <StaticIndex />
      <JsonLd />
    </>
  );
}
