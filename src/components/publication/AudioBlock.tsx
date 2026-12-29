"use client";

import { useEffect, useRef, useState } from "react";
import { Music2, Pause, Play } from "lucide-react";
import { useAsset } from "@/hooks/useAsset";
import { formatDuration } from "@/lib/dates";
import type { BlockStyle, BlockData } from "@/lib/types";

interface AudioBlockProps {
  title?: string;
  data: BlockData;
  style: BlockStyle;
}

export function AudioBlock({ data, style }: AudioBlockProps) {
  const { asset, url, loading } = useAsset(data.assetId);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    setPlaying(false);
    setDuration(0);
    setCurrent(0);
  }, [url]);

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio || !url) return;
    if (playing) {
      audio.pause();
      return;
    }
    try {
      await audio.play();
    } catch {
      setPlaying(false);
    }
  };

  if (!data.assetId) {
    return (
      <div className="blk-audio audio-empty" style={{ borderRadius: style.borderRadius ? `${style.borderRadius}px` : undefined }}>
        <Music2 className="h-4 w-4" />
        <span>{data.label || "尚未选择音乐"}</span>
      </div>
    );
  }

  if (!loading && !url) {
    return (
      <div className="blk-audio audio-empty" style={{ borderRadius: style.borderRadius ? `${style.borderRadius}px` : undefined }}>
        <Music2 className="h-4 w-4" />
        <span>音乐素材已丢失，请在编辑器中重新选择</span>
      </div>
    );
  }

  const name = data.label || asset?.name || "Music";
  const progress = duration > 0 ? Math.min(100, (current / duration) * 100) : 0;

  return (
    <div className="blk-audio" style={{ borderRadius: style.borderRadius ? `${style.borderRadius}px` : undefined }}>
      <audio
        ref={audioRef}
        src={url ?? undefined}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setCurrent(0);
        }}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration || 0)}
        onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime || 0)}
      />
      <button
        type="button"
        className="audio-play-btn"
        onClick={() => void toggle()}
        aria-label={playing ? "暂停音乐" : "播放音乐"}
        disabled={!url}
      >
        {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
      </button>
      <div className="audio-main">
        <div className="audio-name">{name}</div>
        <div className="audio-sub">
          {formatDuration(current)} {duration ? `/ ${formatDuration(duration)}` : ""} · 点击播放
        </div>
        <div className="audio-progress">
          <div className="audio-progress-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </div>
  );
}
