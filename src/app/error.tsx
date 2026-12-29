"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="app-ground flex h-screen items-center justify-center px-5 py-16">
      <div className="panel max-w-lg p-8 text-center">
        <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--danger-soft)] text-[var(--danger)]">
          <AlertTriangle className="h-6 w-6" />
        </span>
        <p className="label mb-2">A STORY BEYOND THE PAGE</p>
        <h1 className="font-display text-4xl font-semibold">页面暂时走丢了</h1>
        <p className="mt-3 text-[13px] leading-relaxed text-[var(--muted)]">
          这一页遇到了一点问题。你的作品和素材仍然保存在本地浏览器里，不需要重新开始。
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button type="button" className="btn btn-primary" onClick={reset}>
            <RotateCcw className="h-4 w-4" /> 再试一次
          </button>
          <Link href="/" className="btn btn-secondary">
            <ArrowLeft className="h-4 w-4" /> 回到首页
          </Link>
        </div>
      </div>
    </div>
  );
}
