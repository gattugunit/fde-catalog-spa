import type { Metadata } from "next";
import { PerfDemoPage } from "@/features/perf/PerfDemoPage";

export const metadata: Metadata = { title: "Virtualisation Demo" };

export default function Page() {
  return <PerfDemoPage />;
}
