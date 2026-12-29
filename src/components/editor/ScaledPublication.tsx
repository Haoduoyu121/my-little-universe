"use client";

import { useEffect, useRef, useState } from "react";
import { PublicationPage, type PublicationPageProps } from "@/components/publication/PublicationPage";
import { cn } from "@/lib/utils";

interface ScaledPublicationProps extends PublicationPageProps {
  className?: string;
  zoom?: number;
  fitMode?: "width" | "page";
  onScaleChange?: (scale: number) => void;
  minHeight?: number;
}

/**
 * Renders a publication page at its designed pixel width and scales it to fit
 * its parent width (and optionally height). The wrapper reserves the correct
 * scaled height so scrolling and centering behave naturally.
 */
export function ScaledPublication({
  className,
  zoom = 1,
  fitMode = "width",
  onScaleChange,
  minHeight,
  ...pageProps
}: ScaledPublicationProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const [hostWidth, setHostWidth] = useState(0);
  const [hostHeight, setHostHeight] = useState(0);
  const [pageHeight, setPageHeight] = useState(minHeight ?? 980);
  const pageWidth = Math.round(pageProps.page.style?.pageWidth ?? 760);

  useEffect(() => {
    const node = hostRef.current;
    if (!node) return;
    const update = () => {
      setHostWidth(node.clientWidth);
      setHostHeight(node.clientHeight);
    };
    update();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const node = pageRef.current;
    if (!node) return;
    const update = () => {
      const height = node.scrollHeight;
      if (height > 0) setPageHeight(height);
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [pageProps.page.id]);

  const horizontalPadding = 0;
  const widthFit = hostWidth > 0 ? Math.max(0.05, (hostWidth - horizontalPadding) / pageWidth) : 1;
  const heightFit =
    fitMode === "page" && hostHeight > 0
      ? Math.max(0.05, (hostHeight - 12) / Math.max(pageHeight, 1))
      : Infinity;
  const fitScale = Math.min(1, widthFit, heightFit);
  const scale = fitScale * zoom;

  useEffect(() => {
    onScaleChange?.(scale);
  }, [scale, onScaleChange]);

  return (
    <div ref={hostRef} className={cn("w-full", className)}>
      <div
        className="relative mx-auto"
        style={{ width: pageWidth * scale, height: pageHeight * scale }}
      >
        <div
          ref={pageRef}
          className="absolute left-0 top-0"
          style={{
            width: pageWidth,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            minHeight: minHeight ?? undefined,
          }}
        >
          <PublicationPage {...pageProps} />
        </div>
      </div>
    </div>
  );
}
