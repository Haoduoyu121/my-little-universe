import { Suspense } from "react";
import ProjectsClient from "./ProjectsClient";

export const metadata = {
  title: "My Projects — MY LITTLE UNIVERSE",
  description: "Your private shelf of dream archives, timelines, year recaps and letters.",
};

export default function ProjectsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1420px] px-5 py-16 text-sm text-[var(--muted)]">
          正在打开书架…
        </div>
      }
    >
      <ProjectsClient />
    </Suspense>
  );
}
