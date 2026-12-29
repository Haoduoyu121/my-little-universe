import Link from "next/link";
import { ArrowLeft, Star } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-5 py-16 text-center">
      <span className="mb-6 flex h-16 w-16 items-center justify-center rounded-[22px] bg-[var(--inverse-bg)] text-[var(--butter)] [transform:rotate(-6deg)]">
        <Star className="h-6 w-6" fill="currentColor" />
      </span>
      <p className="label mb-2">404 · LOST IN THE UNIVERSE</p>
      <h1 className="font-display text-5xl font-medium tracking-tight">这一页还没有被写出来</h1>
      <p className="mt-4 max-w-md text-[13.5px] leading-relaxed text-[var(--muted)]">
        也许它只是暂时藏在另一个星球。回到你的小宇宙，继续写属于你的故事吧。
      </p>
      <Link href="/" className="btn btn-primary mt-7">
        <ArrowLeft className="h-4 w-4" /> 回到首页
      </Link>
    </div>
  );
}
