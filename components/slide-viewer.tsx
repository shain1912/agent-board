"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

type ViewSlide = { key: number; title: string | null; content: React.ReactNode };

/** Layout follows the Stitch "프레젠테이션" screen: slide canvas left, outline and controls right. */
export function SlideViewer({
  title,
  byline,
  slides,
}: {
  title: string;
  byline: string;
  slides: ViewSlide[];
}) {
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
  const pad = (n: number) => String(n).padStart(2, "0");
  const button =
    "inline-flex items-center justify-center gap-1 rounded border px-4 py-2 text-[13px] font-semibold leading-[18px] transition-colors disabled:opacity-40";

  return (
    <section aria-label="슬라이드 뷰어" className="flex flex-col gap-4 rounded-lg border border-line bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 rounded-sm border border-line bg-surface-low px-2 py-0.5 text-[11px] font-semibold leading-4 tracking-wide text-primary">
            현재 보기
          </span>
          <h2 className="truncate text-xl font-semibold leading-7">{title}</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-ink-soft">{byline}</span>
          <span
            aria-live="polite"
            className="rounded border border-line bg-surface-low px-2 py-1 font-mono text-[13px] font-medium tabular-nums text-primary"
          >
            {pad(index + 1)} / {pad(slides.length)}
          </span>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <div
          aria-roledescription="슬라이드"
          className="flex aspect-video flex-col justify-center gap-[2.5%] overflow-y-auto rounded-lg border border-line bg-surface-low p-[6%] xl:col-span-8"
        >
          {slide.title ? (
            <h3 className="font-display text-[clamp(22px,3vw,40px)] font-semibold leading-tight tracking-tight">
              {slide.title}
            </h3>
          ) : null}
          {slide.content}
        </div>

        <div className="flex min-h-0 flex-col justify-between gap-4 xl:col-span-4">
          <div className="flex min-h-0 flex-col gap-2">
            <span className="text-[11px] font-semibold tracking-wide text-ink-soft">슬라이드 목차</span>
            <ol className="flex gap-1 overflow-x-auto xl:max-h-72 xl:flex-col xl:overflow-y-auto">
              {slides.map((s, i) => (
                <li key={s.key} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => go(i)}
                    aria-current={i === index ? "true" : undefined}
                    className={`flex w-40 items-baseline gap-2 rounded border p-2 text-left xl:w-full ${
                      i === index ? "border-primary bg-surface-low" : "border-transparent hover:bg-surface-low"
                    }`}
                  >
                    <span className="font-mono text-[11px] tabular-nums text-ink-soft">{pad(i + 1)}</span>
                    <span className="line-clamp-2 text-[13px] leading-[18px]">{s.title ?? `슬라이드 ${i + 1}`}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-line pt-4">
            <button
              type="button"
              aria-label="이전 슬라이드"
              className={`${button} border-line bg-card text-ink hover:bg-surface-low`}
              onClick={() => go(index - 1)}
              disabled={index === 0}
            >
              <ChevronLeft size={16} aria-hidden />
              이전
            </button>
            <button
              type="button"
              aria-label="다음 슬라이드"
              className={`${button} border-primary bg-primary text-on-primary hover:bg-primary-strong`}
              onClick={() => go(index + 1)}
              disabled={index === last}
            >
              다음
              <ChevronRight size={16} aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
