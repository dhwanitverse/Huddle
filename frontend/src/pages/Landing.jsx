import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, Navigate } from "react-router-dom";
import Lenis from "lenis";
import { api } from "../services/api";
import { useSession } from "../context/Session";
import "../styles/huddle-editorial.css";

/* ==========================================================================
   Constants (adapted from Baseline spec for Huddle)
   ========================================================================== */
const FONT_BASE = 16;
const BASE_W = 1920;
const COEF = 0.6666;
const HERO_SLIDE_INTERVAL = 3800;

const EASE_OUT_EXPO = "cubic-bezier(0.16, 1, 0.3, 1)";
const EASE_OUT_QUART = "cubic-bezier(0.25, 1, 0.5, 1)";

const HERO_SLIDES = [
  {
    image: "/topic-ai.jpg",
    brand: "Topic Spaces",
    title: "Featured Threads",
    cta: "Explore topics",
    to: "/explore",
    alt: "Curated AI and technology discussions in Huddle",
  },
  {
    image: "/hero-ceramics.jpg",
    brand: "Visual Stories",
    title: "Creator Drop",
    cta: "Browse the feed",
    to: "/feed",
    alt: "Creative photography and studio work shared on Huddle",
  },
  {
    image: "/topic-webdev.jpg",
    brand: "Slide Library",
    title: "PDF & Notes",
    cta: "View documents",
    to: "/feed",
    alt: "Developer guides and slide decks shared by members",
  },
];

const COMMUNITY_SLIDES = [
  {
    headline: ["Real", "Ideas", "Shared", "Openly"],
    image: "/hero-portrait.jpg",
    name: "Maya Lin",
    role: "Product Designer",
    alt: "Maya Lin, Product Designer and Huddle community contributor",
  },
  {
    headline: ["Sharper", "Threads", "Deeper", "Context"],
    image: "/huddle-portrait.jpg",
    name: "Arjun Patel",
    role: "Staff Engineer",
    alt: "Arjun Patel, Staff Engineer sharing technical notes on Huddle",
  },
  {
    headline: ["Future", "Builders", "Start", "Here"],
    image: "/hero-flower.jpg",
    name: "Nadia Okafor",
    role: "Visual Storyteller",
    alt: "Nadia Okafor, Visual Storyteller featured on Huddle",
  },
];

const FEATURES = [
  {
    index: "01",
    name: "Community Feed",
    desc: "Share text, photos, MP4/WebM video, and multi-page PDF decks in a calm topic-filtered stream.",
    to: "/feed",
  },
  {
    index: "02",
    name: "Explore & Topics",
    desc: "Browse 21 curated topics, trending conversations, and creators across design, code, and culture.",
    to: "/explore",
  },
  {
    index: "03",
    name: "Direct Chat",
    desc: "Focused two-pane messaging for private, real-time conversations with any member.",
    to: "/chat",
  },
  {
    index: "04",
    name: "Personal Profiles",
    desc: "A cropped 3:1 cover banner, bio, avatar, and organized Posts, Media, and Documents tabs.",
    to: "/profile",
  },
];

const SPACES = [
  {
    image: "/hero-cafe.jpg",
    name: "Studio Feed",
    desc: "A calm, distraction-free stream built for rich media and real dialogue.",
    tone: "clay",
    alt: "Warm studio workspace representing the Huddle community feed",
  },
  {
    image: "/topic-tech.jpg",
    name: "Private Messaging",
    desc: "A dedicated two-pane workspace built for focused member chats.",
    tone: "blue",
    alt: "Focused digital workspace representing Huddle direct messaging",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "The PDF slide carousel alone replaced three tools for my team. Sharing architecture notes feels effortless.",
    name: "Priya Anand",
    role: "Engineering Lead",
  },
  {
    quote:
      "Best signal-to-noise ratio of any community I’ve joined. Every topic tab actually stays focused.",
    name: "Lukas Brenner",
    role: "Design Systems",
  },
  {
    quote:
      "From posting photo studies to direct chats with fellow creators, Huddle feels like a calm corner of the web.",
    name: "Dana Okafor",
    role: "Creative Director",
  },
];

const MEMBER_DOT_COLORS = ["#18181b", "#52525b", "#a1a1aa", "#ffffff"];

/* ==========================================================================
   Brand & Icon SVGs
   ========================================================================== */
function HuddleMark() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M4.8 5.6A9 9 0 0 0 4.8 18.4" />
      <path d="M19.2 5.6a9 9 0 0 1 0 12.8" />
    </svg>
  );
}

function ArrowIcon({ flip = false }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={flip ? { transform: "scaleX(-1)" } : undefined}
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

function ArrowUpIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 19V5M6 11l6-6 6 6" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

/* ==========================================================================
   Tiny rAF Spring Engine (react-spring { tension, friction } model)
   ========================================================================== */
function isMobileHoverDisabled() {
  return typeof window !== "undefined" && window.innerWidth <= 768;
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

function useSpringValue(target, { tension = 220, friction = 24 } = {}, onFrame) {
  const stateRef = useRef({ x: target, v: 0, target });
  const rafRef = useRef(0);
  const lastRef = useRef(0);
  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;

  useEffect(() => {
    stateRef.current.target = target;
    if (prefersReducedMotion()) {
      stateRef.current.x = target;
      stateRef.current.v = 0;
      onFrameRef.current(target);
      return;
    }

    lastRef.current = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.064, Math.max(0.001, (now - lastRef.current) / 1000));
      lastRef.current = now;
      const s = stateRef.current;
      const accel = -tension * (s.x - s.target) - friction * s.v;
      s.v += accel * dt;
      s.x += s.v * dt;
      onFrameRef.current(s.x);
      if (Math.abs(s.v) > 0.001 || Math.abs(s.x - s.target) > 0.001) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        s.x = s.target;
        s.v = 0;
        onFrameRef.current(s.target);
        rafRef.current = 0;
      }
    };
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(tick);
    }
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [target, tension, friction]);
}

/* ==========================================================================
   Reveal Primitives: Inview, StackedLines, SplitWords
   ========================================================================== */
function useInViewOnce(threshold = 0.12) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  return [ref, inView];
}

function Inview({
  children,
  className = "",
  style,
  delayIn = 0,
  y = 28,
  scale = 1,
  active,
  tension = 200,
  friction = 26,
}) {
  const [ref, observed] = useInViewOnce(0.1);
  const isShown = active !== undefined ? active : observed;
  const elRef = useRef(null);
  const [delayedShow, setDelayedShow] = useState(false);

  useEffect(() => {
    if (!isShown) {
      setDelayedShow(false);
      return;
    }
    if (delayIn <= 0 || prefersReducedMotion()) {
      setDelayedShow(true);
      return;
    }
    const id = window.setTimeout(() => setDelayedShow(true), delayIn);
    return () => window.clearTimeout(id);
  }, [isShown, delayIn]);

  useSpringValue(
    delayedShow ? 1 : 0,
    { tension, friction },
    (p) => {
      const node = elRef.current;
      if (!node) return;
      const curY = y * (1 - p);
      const curS = scale + (1 - scale) * p;
      node.style.opacity = String(Math.max(0, Math.min(1, p)));
      node.style.transform = `translate3d(0, ${curY.toFixed(2)}px, 0) scale(${curS.toFixed(4)})`;
    },
  );

  return (
    <div
      ref={(node) => {
        ref.current = node;
        elRef.current = node;
      }}
      className={className}
      style={{
        opacity: 0,
        transform: `translate3d(0, ${y}px, 0) scale(${scale})`,
        willChange: "transform, opacity",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function StackedLines({
  lines,
  className = "",
  active,
  baseDelay = 0,
  stagger = 120,
  duration = 950,
  easing = EASE_OUT_EXPO,
  resetKey,
}) {
  const [ref, observed] = useInViewOnce(0.12);
  const isShown = active !== undefined ? active : observed;

  return (
    <span ref={ref} className={className} key={resetKey}>
      {lines.map((line, i) => (
        <span className="hl-clip-line" key={`${line}-${i}`}>
          <span
            className="hl-clip-line-inner"
            style={{
              transform: isShown ? "translateY(0%)" : "translateY(115%)",
              opacity: isShown ? 1 : 0,
              transition: prefersReducedMotion()
                ? "none"
                : `transform ${duration}ms ${easing} ${baseDelay + i * stagger}ms, opacity ${Math.round(duration * 0.7)}ms ${easing} ${baseDelay + i * stagger}ms`,
            }}
          >
            {line}
          </span>
        </span>
      ))}
    </span>
  );
}

function SplitWords({
  text,
  className = "",
  active,
  wordStagger = 140,
  delayIn = 0,
  duration = 1100,
  easing = EASE_OUT_EXPO,
  mode = "clip",
  yOffset = 18,
}) {
  const [ref, observed] = useInViewOnce(0.12);
  const isShown = active !== undefined ? active : observed;
  const words = text.split(" ");

  if (mode === "fade") {
    return (
      <span ref={ref} className={className}>
        {words.map((word, i) => (
          <React.Fragment key={`${word}-${i}`}>
            <span
              style={{
                display: "inline-block",
                transform: isShown ? "translateY(0px)" : `translateY(${yOffset}px)`,
                opacity: isShown ? 1 : 0,
                transition: prefersReducedMotion()
                  ? "none"
                  : `transform ${duration}ms ${easing} ${delayIn + i * wordStagger}ms, opacity ${duration}ms ${easing} ${delayIn + i * wordStagger}ms`,
              }}
            >
              {word}
            </span>
            {i < words.length - 1 ? " " : null}
          </React.Fragment>
        ))}
      </span>
    );
  }

  return (
    <span ref={ref} className={className}>
      {words.map((word, i) => (
        <React.Fragment key={`${word}-${i}`}>
          <span className="hl-clip-word">
            <span
              className="hl-clip-word-inner"
              style={{
                transform: isShown ? "translateY(0%)" : "translateY(115%)",
                opacity: isShown ? 1 : 0,
                transition: prefersReducedMotion()
                  ? "none"
                  : `transform ${duration}ms ${easing} ${delayIn + i * wordStagger}ms, opacity ${Math.round(duration * 0.7)}ms ${easing} ${delayIn + i * wordStagger}ms`,
              }}
            >
              {word}
            </span>
          </span>
          {i < words.length - 1 ? " " : null}
        </React.Fragment>
      ))}
    </span>
  );
}

/* ==========================================================================
   Shared UI Components
   ========================================================================== */
function Eyebrow({ children, tone = "dark" }) {
  return (
    <span className={`hl-eyebrow hl-eyebrow--${tone}`}>
      <span className="hl-eyebrow-dot" aria-hidden="true" />
      <span>{children}</span>
    </span>
  );
}

function PillButton({ children, variant = "light", onClick, to, type = "button", className = "" }) {
  const [hovered, setHovered] = useState(false);
  const arrowRef = useRef(null);

  useSpringValue(hovered && !isMobileHoverDisabled() ? 5 : 0, { tension: 320, friction: 20 }, (x) => {
    if (arrowRef.current) arrowRef.current.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`;
  });

  const content = (
    <>
      <span>{children}</span>
      <span ref={arrowRef} className="hl-pill-arrow">
        <ArrowIcon />
      </span>
    </>
  );

  const handlers = {
    onPointerEnter: () => setHovered(true),
    onPointerLeave: () => setHovered(false),
    className: `hl-pill hl-pill--${variant} ${className}`,
  };

  if (to) {
    return (
      <Link to={to} {...handlers}>
        {content}
      </Link>
    );
  }
  return (
    <button type={type} onClick={onClick} {...handlers}>
      {content}
    </button>
  );
}

function ArrowButton({ variant = "outline", flip = false, onClick, ariaLabel }) {
  const [hovered, setHovered] = useState(false);
  const iconRef = useRef(null);

  useSpringValue(hovered && !isMobileHoverDisabled() ? 1.15 : 1, { tension: 320, friction: 18 }, (s) => {
    if (iconRef.current) {
      iconRef.current.style.transform = `${flip ? "scaleX(-1) " : ""}scale(${s.toFixed(4)})`;
    }
  });

  return (
    <button
      type="button"
      className={`hl-arrow-btn hl-arrow-btn--${variant}`}
      onClick={onClick}
      aria-label={ariaLabel}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <span ref={iconRef} style={{ display: "inline-grid", placeItems: "center" }}>
        <ArrowIcon />
      </span>
    </button>
  );
}

function CarouselDots({ count, active, onSelect, tone = "dark", label = "Slide pagination" }) {
  return (
    <div className={`hl-dots hl-dots--${tone}`} role="tablist" aria-label={label}>
      {Array.from({ length: count }).map((_, i) => (
        <button
          key={i}
          type="button"
          className={`hl-dot-btn ${i === active ? "is-active" : ""}`}
          aria-label={`Go to slide ${i + 1}`}
          aria-current={i === active ? "true" : undefined}
          onClick={() => onSelect(i)}
        >
          <span className="hl-dot-pill" />
        </button>
      ))}
    </div>
  );
}

function CloseButton({ onClick, tone = "light", ariaLabel = "Close" }) {
  const [hovered, setHovered] = useState(false);
  const iconRef = useRef(null);

  useSpringValue(hovered && !isMobileHoverDisabled() ? 90 : 0, { tension: 300, friction: 18 }, (deg) => {
    if (iconRef.current) iconRef.current.style.transform = `rotate(${deg.toFixed(2)}deg)`;
  });

  return (
    <button
      type="button"
      className={`hl-icon-close hl-icon-close--${tone}`}
      onClick={onClick}
      aria-label={ariaLabel}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <span ref={iconRef} style={{ display: "inline-grid", placeItems: "center" }}>
        <CloseIcon />
      </span>
    </button>
  );
}

/* ==========================================================================
   Section-specific interactive components
   ========================================================================== */
function HeroSlideCard({ slide, slideKey }) {
  const ref = useRef(null);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    setEntered(false);
    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, [slideKey]);

  useSpringValue(entered ? 1 : 0, { tension: 210, friction: 24 }, (p) => {
    const node = ref.current;
    if (!node) return;
    node.style.opacity = String(Math.max(0, Math.min(1, p)));
    node.style.transform = `translate3d(0, ${(16 * (1 - p)).toFixed(2)}px, 0) scale(${(0.96 + 0.04 * p).toFixed(4)})`;
  });

  return (
    <div ref={ref} className="hl-glass-card hl-slide-card">
      <img src={slide.image} alt={slide.alt} className="hl-slide-img" />
      <div className="hl-slide-meta">
        <span className="hl-slide-brand">{slide.brand}</span>
        <span className="hl-slide-title">{slide.title}</span>
        <Link to={slide.to} className="hl-slide-cta">
          {slide.cta} →
        </Link>
      </div>
    </div>
  );
}

function FeatureRow({ item, index }) {
  const [hovered, setHovered] = useState(false);
  const arrowRef = useRef(null);

  useSpringValue(hovered && !isMobileHoverDisabled() ? 1 : 0, { tension: 300, friction: 20 }, (p) => {
    const node = arrowRef.current;
    if (!node) return;
    node.style.transform = `translate3d(${(8 * p).toFixed(2)}px, 0, 0)`;
    node.style.opacity = String((0.55 + 0.45 * p).toFixed(3));
  });

  return (
    <li>
      <Link
        to={item.to}
        className="hl-program-link"
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
      >
        <Inview delayIn={index * 90} y={26} tension={190} friction={26}>
          <div className="hl-program-row">
            <span className="hl-program-index">{item.index}</span>
            <div className="hl-program-content">
              <div className="hl-program-name">{item.name}</div>
              <p className="hl-program-desc">{item.desc}</p>
            </div>
            <span ref={arrowRef} className="hl-program-arrow" style={{ opacity: 0.55 }}>
              <ArrowIcon />
            </span>
          </div>
        </Inview>
      </Link>
    </li>
  );
}

function SpaceTile({ item, index }) {
  const [hovered, setHovered] = useState(false);
  const imgRef = useRef(null);

  useSpringValue(hovered && !isMobileHoverDisabled() ? 1.03 : 1, { tension: 300, friction: 22 }, (s) => {
    if (imgRef.current) imgRef.current.style.transform = `scale(${s.toFixed(4)})`;
  });

  return (
    <Inview
      className={`hl-court-tile ${index === 1 ? "hl-court-tile--raised" : ""}`}
      delayIn={index * 140}
      y={48}
      tension={180}
      friction={26}
    >
      <figure
        className="hl-court-figure"
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
      >
        <img ref={imgRef} src={item.image} alt={item.alt} loading="lazy" />
        <figcaption className={`hl-court-caption hl-court-caption--${item.tone}`}>
          <strong>{item.name}</strong>
          <span>{item.desc}</span>
        </figcaption>
      </figure>
    </Inview>
  );
}

function TestimonialCard({ item, index }) {
  const [hovered, setHovered] = useState(false);
  const cardRef = useRef(null);

  useSpringValue(hovered && !isMobileHoverDisabled() ? -8 : 0, { tension: 300, friction: 22 }, (y) => {
    if (cardRef.current) cardRef.current.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
  });

  return (
    <li>
      <Inview delayIn={index * 120} y={40} tension={180} friction={26} style={{ height: "100%" }}>
        <figure
          ref={cardRef}
          className="hl-testimonial-card"
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
        >
          <div>
            <span className="hl-quote-glyph" aria-hidden="true">“</span>
            <blockquote className="hl-quote-text">{item.quote}</blockquote>
          </div>
          <figcaption className="hl-quote-author">
            <strong>{item.name}</strong>
            <span>{item.role}</span>
          </figcaption>
        </figure>
      </Inview>
    </li>
  );
}

/* ==========================================================================
   Main Landing Page Component
   ========================================================================== */
export default function Landing({ loaderReady = true }) {
  const { user, ready: sessionReady } = useSession();

  const heroReady = loaderReady;
  const [stats, setStats] = useState(null);

  const [heroSlide, setHeroSlide] = useState(0);
  const [trustSlide, setTrustSlide] = useState(0);
  const [trustResetKey, setTrustResetKey] = useState(0);
  const [prevTrustImage, setPrevTrustImage] = useState(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [showTop, setShowTop] = useState(false);

  const lenisRef = useRef(null);

  const heroRef = useRef(null);
  const heroBgRef = useRef(null);
  const trustRef = useRef(null);
  const ghostRefs = useRef([]);

  const menuBackdropRef = useRef(null);
  const menuPanelRef = useRef(null);
  const trustPhotoRef = useRef(null);

  // Scroll lock helper synchronized with Lenis
  const setScrollLocked = useCallback((locked) => {
    const html = document.documentElement;
    if (locked) {
      html.classList.add("hl-locked");
      lenisRef.current?.stop();
    } else {
      html.classList.remove("hl-locked");
      lenisRef.current?.start();
    }
  }, []);

  // Adaptive rem grid scoped strictly to this landing route
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("hl-active");

    const applyRemScale = () => {
      const reduction = ((BASE_W - window.innerWidth) / BASE_W) * 100 * COEF;
      const size = FONT_BASE - (FONT_BASE * reduction) / 100;
      if (size > FONT_BASE) {
        html.style.fontSize = `${size}px`;
      } else {
        html.style.removeProperty("font-size");
      }
    };

    applyRemScale();
    window.addEventListener("resize", applyRemScale);
    window.scrollTo(0, 0);

    return () => {
      window.removeEventListener("resize", applyRemScale);
      html.classList.remove("hl-active", "hl-locked");
      html.style.removeProperty("font-size");
    };
  }, []);

  // Fetch live community stats (with graceful fallbacks)
  useEffect(() => {
    let active = true;
    api
      .get("/community/stats")
      .then((res) => {
        if (active) setStats(res.data?.data || null);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Lenis smooth scroll + scroll-progress parallax loop
  useEffect(() => {
    const lenis = new Lenis({ smoothWheel: true });
    lenisRef.current = lenis;
    let rafId = 0;

    const mapProgress = (el) => {
      if (!el) return 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const total = vh + rect.height;
      return Math.max(0, Math.min(1, (vh - rect.top) / total));
    };

    const raf = (time) => {
      lenis.raf(time);

      if (!prefersReducedMotion()) {
        // Hero background parallax: 0% -> 12%
        if (heroRef.current && heroBgRef.current) {
          const rect = heroRef.current.getBoundingClientRect();
          const vh = window.innerHeight || 1;
          const p = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height || vh)));
          heroBgRef.current.style.transform = `translate3d(0, ${(p * 12).toFixed(3)}%, 0)`;
        }

        // Trust ghost words opposing X parallax
        if (trustRef.current) {
          const tp = mapProgress(trustRef.current);
          const ranges = [
            [-3, 3],
            [3, -3],
            [-2, 4],
            [4, -3],
          ];
          ranges.forEach(([from, to], idx) => {
            const node = ghostRefs.current[idx];
            if (!node) return;
            const x = from + (to - from) * tp;
            node.style.transform = `translate3d(${x.toFixed(3)}%, 0, 0)`;
          });
        }
      }

      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Hero collection slider autoplay (gated by heroReady)
  useEffect(() => {
    if (!heroReady) return;
    const id = window.setInterval(() => {
      setHeroSlide((i) => (i + 1) % HERO_SLIDES.length);
    }, HERO_SLIDE_INTERVAL);
    return () => window.clearInterval(id);
  }, [heroReady]);

  // Keep scroll locked while global loader or menu is open
  useEffect(() => {
    setScrollLocked(!heroReady || menuOpen);
  }, [heroReady, menuOpen, setScrollLocked]);

  // Show floating go-to-top button after scrolling down
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 400);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToTopInstant = useCallback(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  // Escape closes menu
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && menuOpen) setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  // Menu spring transitions
  useSpringValue(menuOpen ? 1 : 0, { tension: 260, friction: 30 }, (p) => {
    if (menuBackdropRef.current) menuBackdropRef.current.style.opacity = String(Math.max(0, Math.min(1, p)));
  });
  useSpringValue(menuOpen ? 1 : 0, { tension: 220, friction: 28 }, (p) => {
    if (menuPanelRef.current) {
      menuPanelRef.current.style.opacity = String(Math.max(0, Math.min(1, p)));
      menuPanelRef.current.style.transform = `translate3d(0, ${(-24 * (1 - p)).toFixed(2)}px, 0)`;
    }
  });

  // Trust photo cross-fade spring
  const [trustPhotoOpacityTarget, setTrustPhotoOpacityTarget] = useState(1);
  useSpringValue(trustPhotoOpacityTarget, { tension: 260, friction: 26 }, (p) => {
    if (trustPhotoRef.current) trustPhotoRef.current.style.opacity = String(Math.max(0, Math.min(1, p)));
  });

  const changeTrustSlide = useCallback(
    (nextIndex) => {
      const wrapped = (nextIndex + COMMUNITY_SLIDES.length) % COMMUNITY_SLIDES.length;
      if (wrapped === trustSlide) return;
      setPrevTrustImage(COMMUNITY_SLIDES[trustSlide].image);
      setTrustPhotoOpacityTarget(0);
      setTrustSlide(wrapped);
      setTrustResetKey((k) => k + 1);
      requestAnimationFrame(() => setTrustPhotoOpacityTarget(1));
    },
    [trustSlide],
  );

  const scrollToSection = useCallback((selector) => {
    setMenuOpen(false);
    const target = document.querySelector(selector);
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset: -12 });
    } else {
      target.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  const handleAnchorClick = useCallback(
    (e, selector) => {
      e.preventDefault();
      scrollToSection(selector);
    },
    [scrollToSection],
  );

  if (sessionReady && user) {
    return <Navigate to="/feed" replace />;
  }

  const activeTrust = COMMUNITY_SLIDES[trustSlide];
  const memberStat = stats?.memberCount ? `${stats.memberCount}+` : "18+";
  const postStat = stats?.totalPosts ? `${stats.totalPosts}+` : "45+";

  return (
    <div className="hl-root">
      <main className="hl-main">
        {/* ============================================================
            1) Hero Section
            ============================================================ */}
        <section ref={heroRef} className="hl-hero" aria-labelledby="hl-hero-title">
          <div className="hl-hero-bg-wrap" aria-hidden="true">
            <div ref={heroBgRef} className="hl-hero-bg-parallax">
              <img
                src="/hero-staircase.jpg"
                alt=""
                fetchPriority="high"
                loading="eager"
              />
            </div>
            <div className="hl-hero-overlay" />
          </div>

          {/* Site header */}
          <header className="hl-header">
            <nav className="hl-header-left" aria-label="Primary navigation">
              <a
                href="#features"
                className="hl-header-link"
                onClick={(e) => handleAnchorClick(e, "#features")}
              >
                Spaces &amp; Features
              </a>
              <a
                href="#spaces"
                className="hl-header-link"
                onClick={(e) => handleAnchorClick(e, "#spaces")}
              >
                Community &amp; Chat
              </a>
            </nav>

            <Link to="/" className="hl-header-brand" aria-label="Huddle home">
              <HuddleMark />
              <span>Huddle</span>
            </Link>

            <div className="hl-header-right">
              <Link to="/login" className="hl-header-cta">
                Sign in
              </Link>
              <Link to="/signup" className="hl-header-cta">
                Sign up
              </Link>
              <button
                type="button"
                className="hl-burger"
                aria-label="Open menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(true)}
              >
                <span className="hl-burger-bars" aria-hidden="true">
                  <span />
                  <span />
                </span>
              </button>
            </div>
          </header>

          {/* Oversized Hero Headline */}
          <div className="hl-hero-title-wrap">
            <h1 id="hl-hero-title" className="hl-hero-title">
              <SplitWords
                text="Own The Feed"
                active={heroReady}
                wordStagger={140}
                duration={1100}
                easing={EASE_OUT_EXPO}
              />
            </h1>
          </div>

          {/* Hero Bottom Row */}
          <div className="hl-hero-bottom">
            <p className="hl-hero-tagline">
              <StackedLines
                lines={["Show Up,", "Share More"]}
                active={heroReady}
                baseDelay={350}
                stagger={110}
                duration={900}
                easing={EASE_OUT_EXPO}
              />
            </p>

            <div className="hl-hero-right">
              {/* Auto-advancing collection slider */}
              <Inview active={heroReady} delayIn={650} y={28} tension={200} friction={26}>
                <div className="hl-hero-slider">
                  <div className="hl-hero-slider-stage">
                    <HeroSlideCard slide={HERO_SLIDES[heroSlide]} slideKey={heroSlide} />
                  </div>
                  <CarouselDots
                    count={HERO_SLIDES.length}
                    active={heroSlide}
                    onSelect={setHeroSlide}
                    tone="light"
                    label="Featured spaces"
                  />
                </div>
              </Inview>

              {/* Membership card */}
              <Inview active={heroReady} delayIn={780} y={28} tension={200} friction={26}>
                <Link to="/feed" className="hl-glass-card hl-member-card">
                  <div className="hl-member-left">
                    <div className="hl-member-value">{memberStat}</div>
                    <div className="hl-member-avatars" aria-hidden="true">
                      {MEMBER_DOT_COLORS.map((bg) => (
                        <span key={bg} style={{ background: bg }} />
                      ))}
                    </div>
                    <div className="hl-member-caption">Members on Huddle</div>
                  </div>
                  <img
                    src="/huddle-portrait.jpg"
                    alt="Active member on Huddle"
                    className="hl-member-photo"
                    loading="eager"
                  />
                </Link>
              </Inview>
            </div>
          </div>
        </section>

        {/* ============================================================
            2) Trust / Community Voices Carousel Section
            ============================================================ */}
        <section ref={trustRef} className="hl-trust" aria-labelledby="hl-trust-title">
          <div className="hl-trust-top">
            <Inview y={0} scale={0.9} tension={220} friction={22}>
              <div className="hl-percent-badge">
                <strong>100%</strong>
                <span>Built around real conversation</span>
              </div>
            </Inview>

            <Inview delayIn={120} y={24} tension={200} friction={26}>
              <article className="hl-badge-card">
                <div className="hl-badge-index">#01</div>
                <div>
                  <h3 className="hl-badge-title">Trusted by curious minds</h3>
                  <p className="hl-badge-body">
                    From indie designers to full-stack builders, people gather on Huddle because
                    the signal stays above the noise.
                  </p>
                </div>
              </article>
            </Inview>
          </div>

          <div className="hl-ghost-wrap">
            <h2 id="hl-trust-title" className="hl-ghost-heading">
              <span className="hl-ghost-row">
                <span
                  ref={(el) => {
                    ghostRefs.current[0] = el;
                  }}
                  className="hl-ghost-word"
                >
                  <StackedLines
                    lines={[activeTrust.headline[0]]}
                    duration={700}
                    resetKey={`w0-${trustResetKey}`}
                    active
                  />
                </span>
                <span
                  ref={(el) => {
                    ghostRefs.current[1] = el;
                  }}
                  className="hl-ghost-word"
                >
                  <StackedLines
                    lines={[activeTrust.headline[1]]}
                    duration={700}
                    resetKey={`w1-${trustResetKey}`}
                    active
                  />
                </span>
              </span>
              <span className="hl-ghost-row">
                <span
                  ref={(el) => {
                    ghostRefs.current[2] = el;
                  }}
                  className="hl-ghost-word hl-ghost-word--ink"
                >
                  <StackedLines
                    lines={[activeTrust.headline[2]]}
                    duration={700}
                    resetKey={`w2-${trustResetKey}`}
                    active
                  />
                </span>
                <span
                  ref={(el) => {
                    ghostRefs.current[3] = el;
                  }}
                  className="hl-ghost-word"
                >
                  <StackedLines
                    lines={[activeTrust.headline[3]]}
                    duration={700}
                    resetKey={`w3-${trustResetKey}`}
                    active
                  />
                </span>
              </span>
            </h2>

            <div className="hl-trust-card-anchor">
              <Inview y={60} scale={0.92} tension={170} friction={26}>
                <figure className="hl-trust-card">
                  {prevTrustImage && (
                    <img
                      src={prevTrustImage}
                      alt=""
                      className="hl-trust-card-img"
                      aria-hidden="true"
                    />
                  )}
                  <img
                    ref={trustPhotoRef}
                    src={activeTrust.image}
                    alt={activeTrust.alt}
                    className="hl-trust-card-img"
                    loading="lazy"
                  />
                  <figcaption className="hl-trust-caption">
                    <strong>{activeTrust.name}</strong>
                    <span>{activeTrust.role}</span>
                  </figcaption>
                </figure>
              </Inview>
            </div>
          </div>

          <div className="hl-trust-controls">
            <ArrowButton
              variant="outline"
              flip
              ariaLabel="Previous featured member"
              onClick={() => changeTrustSlide(trustSlide - 1)}
            />
            <CarouselDots
              count={COMMUNITY_SLIDES.length}
              active={trustSlide}
              onSelect={changeTrustSlide}
              tone="dark"
              label="Featured members"
            />
            <ArrowButton
              variant="solid"
              ariaLabel="Next featured member"
              onClick={() => changeTrustSlide(trustSlide + 1)}
            />
          </div>
        </section>

        {/* ============================================================
            3) Programs / Features Section
            ============================================================ */}
        <section id="features" className="hl-programs" aria-labelledby="hl-features-title">
          <Eyebrow tone="dark">Platform spaces</Eyebrow>
          <h2 id="hl-features-title" className="hl-section-title">
            <StackedLines lines={["Built for", "every voice"]} />
          </h2>

          <ul className="hl-programs-list">
            {FEATURES.map((item, i) => (
              <FeatureRow key={item.index} item={item} index={i} />
            ))}
          </ul>
        </section>

        {/* ============================================================
            4) Facilities / Inside Huddle Section (overlapping rounded card)
            ============================================================ */}
        <section id="spaces" className="hl-facilities" aria-labelledby="hl-spaces-title">
          <div className="hl-facilities-grid">
            <div className="hl-facilities-intro">
              <Inview y={0} scale={0.85} tension={240} friction={20}>
                <img
                  src="/hero-cafe.jpg"
                  alt="Warm studio space inside Huddle"
                  className="hl-facilities-icon"
                  loading="lazy"
                />
              </Inview>

              <h2 id="hl-spaces-title" className="hl-section-title hl-facilities-title">
                <StackedLines lines={["Tour Our", "Creative", "Spaces"]} stagger={120} />
              </h2>

              <p className="hl-facilities-body">
                <SplitWords
                  text="Publish long-form thoughts, slide decks, and photo essays — and connect in a space designed for clarity and focus."
                  mode="fade"
                  wordStagger={28}
                  delayIn={250}
                  duration={700}
                  easing={EASE_OUT_QUART}
                  yOffset={18}
                />
              </p>
            </div>

            <div className="hl-court-cards">
              {SPACES.map((item, i) => (
                <SpaceTile key={item.name} item={item} index={i} />
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================
            5) Stats Band (Deep Navy)
            ============================================================ */}
        <section className="hl-stats" aria-labelledby="hl-stats-title">
          <Eyebrow tone="light">By the numbers</Eyebrow>
          <h2 id="hl-stats-title" className="hl-section-title">
            <StackedLines lines={["A community that", "keeps signal"]} />
          </h2>

          <dl className="hl-stats-grid">
            {[
              { value: "21", label: "Curated topics" },
              { value: memberStat, label: "Active members" },
              { value: postStat, label: "Posts & PDF decks" },
              { value: "14", label: "Settings controls" },
            ].map((stat, i) => (
              <Inview key={stat.label} delayIn={i * 110} y={30} tension={180} friction={24}>
                <div className="hl-stat-cell">
                  <dt className="hl-sr-only">{stat.label}</dt>
                  <dd>
                    <div className="hl-stat-value">{stat.value}</div>
                    <div className="hl-stat-label">{stat.label}</div>
                  </dd>
                </div>
              </Inview>
            ))}
          </dl>
        </section>

        {/* ============================================================
            6) Testimonials Grid
            ============================================================ */}
        <section id="voices" className="hl-testimonials" aria-labelledby="hl-voices-title">
          <Eyebrow tone="dark">What members say</Eyebrow>
          <h2 id="hl-voices-title" className="hl-section-title">
            <StackedLines lines={["Loved by", "the community"]} />
          </h2>

          <ul className="hl-testimonials-grid">
            {TESTIMONIALS.map((item, i) => (
              <TestimonialCard key={item.name} item={item} index={i} />
            ))}
          </ul>
        </section>

        {/* ============================================================
            7) Footer (Deep Navy)
            ============================================================ */}
        <footer id="contact" className="hl-footer">
          <div className="hl-footer-cta">
            <div>
              <Eyebrow tone="light">Get started</Eyebrow>
              <p className="hl-footer-headline">
                <StackedLines lines={["Ready to", "join?"]} />
              </p>
            </div>
            <Inview delayIn={150} y={20} tension={200} friction={24}>
              <PillButton variant="light" to="/signup">
                Sign up free
              </PillButton>
            </Inview>
          </div>

          <div className="hl-footer-cols">
            <div className="hl-footer-brand-col">
              <Link to="/" className="hl-footer-brand">
                <HuddleMark />
                <span>Huddle</span>
              </Link>
              <p className="hl-footer-blurb">
                A calm, modern community platform where focused conversations meet rich media.
              </p>
              <address className="hl-footer-address">
                <a href="mailto:hello@huddle.app">hello@huddle.app</a>
                <Link to="/feed">Explore public feed</Link>
                <span>Community Social Platform · v1</span>
              </address>
            </div>

            <nav className="hl-footer-nav" aria-label="Platform links">
              <h3>Platform</h3>
              <ul>
                <li><Link to="/feed">Community Feed</Link></li>
                <li><Link to="/explore">Explore Topics</Link></li>
                <li><Link to="/chat">Direct Chat</Link></li>
                <li><Link to="/saved">Bookmarks</Link></li>
              </ul>
            </nav>

            <nav className="hl-footer-nav" aria-label="Account links">
              <h3>Account</h3>
              <ul>
                <li><Link to="/login">Sign In</Link></li>
                <li><Link to="/signup">Create Account</Link></li>
                <li><Link to="/profile">Profile</Link></li>
                <li><Link to="/settings">Settings</Link></li>
              </ul>
            </nav>

            <nav className="hl-footer-nav" aria-label="Topic links">
              <h3>Topics</h3>
              <ul>
                <li><Link to="/feed?q=AI">Artificial Intelligence</Link></li>
                <li><Link to="/feed?q=Design">Design</Link></li>
                <li><Link to="/feed?q=Photography">Photography</Link></li>
                <li><Link to="/feed?q=Web">Web Development</Link></li>
              </ul>
            </nav>
          </div>

          <div className="hl-footer-bottom">
            <p>© 2026 Huddle. All rights reserved.</p>
            <nav className="hl-footer-links" aria-label="Social links">
              <Link to="/explore">Explore</Link>
              <Link to="/feed">Feed</Link>
              <Link to="/login">Sign in</Link>
              <Link to="/signup">Sign up</Link>
            </nav>
            <nav className="hl-footer-links" aria-label="Legal links">
              <Link to="/settings">Privacy</Link>
              <Link to="/settings">Terms</Link>
            </nav>
          </div>
        </footer>
      </main>

      <button
        type="button"
        className={`hl-top-btn ${showTop && !menuOpen ? "is-visible" : ""}`}
        aria-label="Go to top"
        title="Go to top"
        onClick={scrollToTopInstant}
      >
        <ArrowUpIcon />
      </button>

      {/* ============================================================
          Fullscreen Menu Overlay (Portaled)
          ============================================================ */}
      {createPortal(
        <div
          className={`hl-root hl-menu ${menuOpen ? "" : "is-closed"}`}
          aria-hidden={!menuOpen}
          style={{ background: "transparent", minHeight: 0 }}
        >
          <div
            ref={menuBackdropRef}
            className="hl-menu-backdrop"
            style={{ opacity: 0 }}
            onClick={() => setMenuOpen(false)}
          />
          <div
            ref={menuPanelRef}
            className="hl-menu-panel"
            style={{ opacity: 0, transform: "translate3d(0, -24px, 0)" }}
          >
            <div className="hl-menu-top">
              <Link to="/" className="hl-header-brand" style={{ justifyContent: "flex-start" }} onClick={() => setMenuOpen(false)}>
                <HuddleMark />
                <span>Huddle</span>
              </Link>
              <CloseButton tone="dark" onClick={() => setMenuOpen(false)} ariaLabel="Close menu" />
            </div>

            <nav className="hl-menu-nav" aria-label="Menu navigation">
              {[
                { label: "Features", href: "#features" },
                { label: "Spaces", href: "#spaces" },
                { label: "Voices", href: "#voices" },
                { label: "Community Feed", to: "/feed" },
              ].map((item, i) => (
                <Inview key={item.label} active={menuOpen} delayIn={120 + i * 70} y={28} tension={200} friction={26}>
                  {item.to ? (
                    <Link to={item.to} className="hl-menu-link" onClick={() => setMenuOpen(false)}>
                      {item.label}
                    </Link>
                  ) : (
                    <a
                      href={item.href}
                      className="hl-menu-link"
                      onClick={(e) => handleAnchorClick(e, item.href)}
                    >
                      {item.label}
                    </a>
                  )}
                </Inview>
              ))}
            </nav>

            <div className="hl-menu-bottom">
              <PillButton variant="light" to="/signup" onClick={() => setMenuOpen(false)}>
                Sign up free
              </PillButton>
              <div className="hl-menu-social">
                <Link to="/login" onClick={() => setMenuOpen(false)}>Sign in</Link>
                <Link to="/signup" onClick={() => setMenuOpen(false)}>Sign up</Link>
                <Link to="/explore" onClick={() => setMenuOpen(false)}>Explore</Link>
                <Link to="/settings" onClick={() => setMenuOpen(false)}>Settings</Link>
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
