"use client";

import { useAsset } from "@/hooks/useAsset";
import { normalizeCrop } from "@/lib/images";
import type { ImageCrop } from "@/lib/types";
import { cn } from "@/lib/utils";

interface AssetImageProps {
  assetId?: string | null;
  alt?: string;
  className?: string;
  style?: React.CSSProperties;
  fit?: "cover" | "contain";
  draggable?: boolean;
  crop?: ImageCrop;
}

export function AssetImage({
  assetId,
  alt = "",
  className,
  style,
  fit = "cover",
  draggable = false,
  crop,
}: AssetImageProps) {
  const { url, loading, asset } = useAsset(assetId);
  const normalizedCrop = crop ? normalizeCrop(crop) : null;
  const cropStyle: React.CSSProperties =
    normalizedCrop && fit !== "contain"
      ? {
          objectFit: fit,
          objectPosition: `${normalizedCrop.x}% ${normalizedCrop.y}%`,
          transform: normalizedCrop.zoom !== 1 ? `scale(${normalizedCrop.zoom})` : undefined,
          transformOrigin: "center",
        }
      : { objectFit: fit };

  if (!assetId) return null;
  if (!loading && !url) {
    return (
      <div
        className={cn("asset-missing h-full w-full", className)}
        style={style}
        role="img"
        aria-label="图片素材已丢失"
      >
        <span>图片素材已丢失</span>
      </div>
    );
  }
  if (loading || !url) {
    return (
      <div
        className={cn("asset-skeleton h-full w-full", className)}
        style={style}
        aria-label="图片载入中"
      />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={alt || asset?.name || ""}
      className={cn(className, fit === "contain" && "object-contain")}
      style={{ ...cropStyle, ...style }}
      draggable={draggable}
      decoding="async"
      data-mlu-image="true"
    />
  );
}

export function AssetPreview({
  assetId,
  alt = "",
  className,
  crop,
}: {
  assetId?: string | null;
  alt?: string;
  className?: string;
  crop?: ImageCrop;
}) {
  const { url, loading } = useAsset(assetId);
  if (!assetId) return null;
  if (!loading && !url) return <div className={cn("asset-missing", className)}>图片缺失</div>;
  if (loading || !url) return <div className={cn("asset-skeleton", className)} />;
  const normalizedCrop = crop ? normalizeCrop(crop) : null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={alt}
      className={className}
      draggable={false}
      data-mlu-image="true"
      style={
        normalizedCrop
          ? {
              objectFit: "cover",
              objectPosition: `${normalizedCrop.x}% ${normalizedCrop.y}%`,
              transform: normalizedCrop.zoom !== 1 ? `scale(${normalizedCrop.zoom})` : undefined,
              transformOrigin: "center",
            }
          : undefined
      }
    />
  );
}
