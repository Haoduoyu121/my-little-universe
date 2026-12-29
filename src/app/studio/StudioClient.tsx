"use client";

import { useSearchParams } from "next/navigation";
import { StudioEditor } from "@/components/editor/StudioEditor";

export default function StudioClient() {
  const projectId = useSearchParams().get("project") ?? "";
  return <StudioEditor projectId={projectId} />;
}
