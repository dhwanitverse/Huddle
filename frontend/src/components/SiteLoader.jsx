import React, { useEffect, useRef, useState } from "react";
import "../styles/site-loader.css";

const MIN_VISIBLE_MS = 1400;
const MAX_VISIBLE_MS = 2600;
const EXIT_MS = 850;
const EASE_OUT_EXPO = "cubic-bezier(0.16, 1, 0.3, 1)";
const EASE_IN_OUT_CUBIC = "cubic-bezier(0.65, 0, 0.35, 1)";

function HuddleLoaderMark() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M4.8 5.6A9 9 0 0 0 4.8 18.4" />
      <path d="M19.2 5.6a9 9 0 0 1 0 12.8" />
    </svg>
  );
}

export default function SiteLoader({ onReady }) {
  const [mounted, setMounted] = useState(true);
  const curtainRef = useRef(null);
  const wordmarkRef = useRef(null);
  const fillRef = useRef(null);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const minMs = reduced ? 200 : MIN_VISIBLE_MS;
    const exitMs = reduced ? 0 : EXIT_MS;

    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    const animRaf = requestAnimationFrame(() => {
      if (wordmarkRef.current) {
        wordmarkRef.current.style.transition = reduced
          ? "none"
          : `transform 700ms ${EASE_OUT_EXPO}, opacity 600ms ${EASE_OUT_EXPO}`;
        wordmarkRef.current.style.opacity = "1";
        wordmarkRef.current.style.transform = "translate3d(0, 0, 0)";
      }
      if (fillRef.current) {
        fillRef.current.style.transition = reduced
          ? "none"
          : `transform ${Math.max(100, minMs - 120)}ms ${EASE_IN_OUT_CUBIC} 120ms`;
        fillRef.current.style.transform = "scaleX(1)";
      }
    });

    let started = false;
    let countdownTimer = 0;
    let exitTimer = 0;

    const finish = () => {
      document.documentElement.style.overflow = prevOverflow;
      onReadyRef.current?.();

      if (curtainRef.current && exitMs > 0) {
        curtainRef.current.style.pointerEvents = "none";
        curtainRef.current.style.transition = `transform ${exitMs}ms ${EASE_IN_OUT_CUBIC}`;
        curtainRef.current.style.transform = "translate3d(0, -105%, 0)";
        exitTimer = window.setTimeout(() => setMounted(false), exitMs + 30);
      } else {
        setMounted(false);
      }
    };

    const startCountdown = () => {
      if (started) return;
      started = true;
      countdownTimer = window.setTimeout(finish, minMs);
    };

    if (document.readyState === "complete") {
      startCountdown();
    } else {
      window.addEventListener("load", startCountdown, { once: true });
    }
    const maxTimer = window.setTimeout(startCountdown, reduced ? 220 : MAX_VISIBLE_MS);

    return () => {
      cancelAnimationFrame(animRaf);
      window.removeEventListener("load", startCountdown);
      window.clearTimeout(maxTimer);
      window.clearTimeout(countdownTimer);
      window.clearTimeout(exitTimer);
      document.documentElement.style.overflow = prevOverflow;
    };
  }, []);

  if (!mounted) return null;

  return (
    <div ref={curtainRef} className="site-loader" role="status" aria-live="polite">
      <span className="site-loader-status">Loading Huddle</span>
      <div ref={wordmarkRef} className="site-loader-wordmark">
        <HuddleLoaderMark />
        <span>Huddle</span>
      </div>
      <div className="site-loader-track" aria-hidden="true">
        <div ref={fillRef} className="site-loader-fill" />
      </div>
    </div>
  );
}
