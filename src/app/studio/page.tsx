import { Suspense } from "react";
import { LoadingBlock } from "@/components/ui/EmptyState";
import StudioClient from "./StudioClient";

export const metadata = {
  title: "Studio — MY LITTLE UNIVERSE",
  description: "A private, local-first page editor for your little universe.",
};

export default function StudioPage() {
  return (
    <Suspense
      fallback={
        <div className="studio-root flex h-screen items-center justify-center bg-[var(--bg)]">
          <LoadingBlock label="正在打开编辑器…" />
        </div>
      }
    >
      <StudioClient />
    </Suspense>
  );
}
