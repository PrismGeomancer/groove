import type { Metadata } from "next";
import LaunchVideo from "@/components/video/LaunchVideo";

/** Source for the 15s launch video (captured frame by frame; see /video). Not indexed. */
export const metadata: Metadata = {
  title: "Groove: launch video",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <LaunchVideo />;
}
