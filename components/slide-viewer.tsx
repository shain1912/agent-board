"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

type ViewSlide = { key: number; title: string | null; content: React.ReactNode };

export function SlideViewer({ slides }: { slides: ViewSlide[] }) {
  const [index, setIndex] = useState(0);
  const last = slides.length - 1;
  const go = useCallback((to: number) => setIndex(Math.max(0, Math.min(last, to))), [last]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight" || event.key === "PageDown") setIndex((i) => Math.min(last, i + 1));
      if (event.key === "ArrowLeft" || event.key === "PageUp") setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [last]);

  const slide = slides[index];
  const navButton =
    "inline-flex items-center gap-1 rounded border border-line bg-card px-3 py-2 text-[13px] font-semibold hover:bg-surface-low disabled:opacity-40 disabled:hover:bg-card";

  return (
    <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <section
          aria-roledescription="슬라이드"
          aria-label={`${index + 1} / ${slides.length}`}
          className="flex aspect-video flex-col justify-center gap-[2.5%] overflow-y-auto rounded-lg border border-line bg-card p-[6%]"
        >
          {slide.title ? (
            <h2 className="font-display text-[clamp(22px,3.4vw,44px)] font-semibold leading-tight tracking-tight">
              {slide.title}
            </h2>
          ) : null}
          {slide.content}
        </section>
        <div className="flex items-center justify-between gap-2">
          <button type="button" className={navButton} onClick={() => go(index - 1)} disabled={index === 0}>
            <ChevronLeft size={16} aria-hidden />
            이전
          </button>
          <span className="font-mono text-[13px] tabular-nums text-ink-soft" aria-live="polite">
            {index + 1} / {slides.length}
          </span>
          <button type="button" className={navButton} onClick={() => go(index + 1)} disabled={index === last}>
            다음
            <ChevronRight size={16} aria-hidden />
          </button>
        </div>
      </div>

      <ol className="flex gap-2 overflow-x-auto xl:max-h-[70vh] xl:w-56 xl:shrink-0 xl:flex-col xl:overflow-y-auto">
        {slides.map((s, i) => (
          <li key={s.key} className="shrink-0">
            <button
              type="button"
              onClick={() => go(i)}
              aria-current={i === index ? "true" : undefined}
              className={`flex w-40 items-baseline gap-2 rounded border p-2 text-left xl:w-full ${
                i === index ? "border-primary bg-surface-low" : "border-line bg-card hover:bg-surface-low"
              }`}
            >
              <span className="font-mono text-[11px] tabular-nums text-ink-soft">{String(i + 1).padStart(2, "0")}</span>
              <span className="line-clamp-2 text-[13px] leading-[18px]">{s.title ?? `슬라이드 ${i + 1}`}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
