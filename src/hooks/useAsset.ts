"use client";

import { useEffect, useState } from "react";
import { detectImageDimensions } from "@/lib/assets";
import { db } from "@/lib/db";
import type { AssetRecord } from "@/lib/types";

interface AssetUrlState {
  asset: AssetRecord | null;
  url: string | null;
  loading: boolean;
}

/**
 * Loads an AssetRecord from IndexedDB and exposes a temporary object URL for
 * its Blob. The URL is revoked when the component unmounts.
 */
export function useAsset(assetId?: string | null): AssetUrlState {
  const [state, setState] = useState<AssetUrlState>({
    asset: null,
    url: null,
    loading: Boolean(assetId),
  });

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    if (!assetId) {
      setState({ asset: null, url: null, loading: false });
      return;
    }
    setState((current) => ({
      asset: current.asset?.id === assetId ? current.asset : null,
      url: current.asset?.id === assetId ? current.url : null,
      loading: true,
    }));
    db.assets
      .get(assetId)
      .then((asset) => {
        if (cancelled) return;
        if (!asset) {
          setState({ asset: null, url: null, loading: false });
          return;
        }
        objectUrl = URL.createObjectURL(asset.blob);
        setState({ asset, url: objectUrl, loading: false });
        // Fill in dimensions for older or imported image assets. New uploads
        // already have these, so this is a one-time, local-only migration.
        if (
          !asset.width &&
          !asset.height &&
          ["image", "sticker", "background"].includes(asset.type)
        ) {
          void detectImageDimensions(asset.blob).then((dimensions) => {
            if (cancelled || !dimensions) return;
            void db.assets
              .update(asset.id, {
                width: dimensions.width,
                height: dimensions.height,
                updatedAt: Date.now(),
              })
              .catch(() => undefined);
            setState((current) =>
              current.asset?.id === asset.id
                ? {
                    ...current,
                    asset: { ...current.asset, ...dimensions },
                  }
                : current,
            );
          });
        }
      })
      .catch(() => {
        if (!cancelled) setState({ asset: null, url: null, loading: false });
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [assetId]);

  return state;
}
