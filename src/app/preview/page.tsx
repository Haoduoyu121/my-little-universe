import { Suspense } from "react";
import { LoadingBlock } from "@/components/ui/EmptyState";
import PreviewClient from "./PreviewClient";

export const metadata = {
  title: "Preview — MY LITTLE UNIVERSE",
  description: "Preview and read your privately published pages.",
};

export default function PreviewPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center bg-[var(--bg)]">
          <LoadingBlock label="正在打开预览…" />
        </div>
      }
    >
      <PreviewClient />
    </Suspense>
  );
}
