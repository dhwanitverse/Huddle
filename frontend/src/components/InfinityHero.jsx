import React, { useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { Avatar } from "./Identity";
import "../styles/infinity-hero.css";

const CANVAS_TILES = [
  { src: "/hero-staircase.jpg", label: "Architecture", q: "Design", cls: "hi-t1" },
  { src: "/hero-ceramics.jpg", label: "Craft", q: "Creative", cls: "hi-t2" },
  { src: "/huddle-portrait.jpg", label: "Creators", q: "Design", cls: "hi-t3" },
  { src: "/hero-flower.jpg", label: "Photography", q: "Photography", cls: "hi-t4" },
  { src: "/hero-cafe.jpg", label: "Spaces", q: "Lifestyle", cls: "hi-t5" },
  { src: "/auth-signup-people.jpg", label: "Community", q: "", cls: "hi-t6" },
  { src: "/hero-portrait.jpg", label: "Portraits", q: "Photography", cls: "hi-t7" },
  { src: "/hero-glass.jpg", label: "Light & AI", q: "AI", cls: "hi-t8" },
];

export default function InfinityHero({ stats, authors = [] }) {
  const heroRef = useRef(null);

  const handleMove = (e) => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const el = heroRef.current;
    if (!el || window.innerWidth <= 960) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 20;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 16;
    el.style.setProperty("--px", `${x.toFixed(1)}px`);
    el.style.setProperty("--py", `${y.toFixed(1)}px`);
  };

  const resetMove = () => {
    const el = heroRef.current;
    if (!el) return;
    el.style.setProperty("--px", "0px");
    el.style.setProperty("--py", "0px");
  };

  return (
    <section
      className="hi-hero"
      id="top"
      ref={heroRef}
      onMouseMove={handleMove}
      onMouseLeave={resetMove}
    >
      {/* Layer 01 — Atmosphere & Orbital SVG */}
      <div className="hi-atmosphere" aria-hidden="true" />
      <svg className="hi-constellation" viewBox="0 0 1440 820" aria-hidden="true">
        <ellipse cx="720" cy="410" rx="540" ry="260" />
        <ellipse cx="720" cy="410" rx="390" ry="185" transform="rotate(-7 720 410)" />
        <path d="M 160 150 Q 420 260 600 370" />
        <path d="M 1280 160 Q 1020 270 840 375" />
      </svg>

      {/* Layer 03 — The Living Social Canvas */}
      <div className="hi-canvas" aria-label="Curated Huddle visual themes">
        {CANVAS_TILES.map((tile) => (
          <Link
            key={tile.src}
            to={tile.q ? `/feed?q=${encodeURIComponent(tile.q)}` : "/feed"}
            className={`hi-tile ${tile.cls}`}
            aria-label={`Explore ${tile.label} on Huddle`}
          >
            <img src={tile.src} alt={tile.label} loading="eager" />
            <span className="hi-tile-tag">{tile.label}</span>
          </Link>
        ))}
      </div>

      {/* Layer 02 — Central Editorial Typography */}
      <div className="hi-center">
        <p className="hi-eyebrow">Beyond the feed</p>
        <h1 className="hi-title">
          Different by nature.
          <br />
          <span className="hi-title-accent">Connected by curiosity.</span>
        </h1>
        <p className="hi-desc">
          A space for your ideas, your interests and the people who inspire you.
          Discover a more human way to experience the internet.
        </p>

        <div className="hi-actions">
          <Link to="/signup" className="hi-cta-primary">
            <span>Find your people</span>
            <span className="hi-arrow" aria-hidden="true">
              <ArrowUpRight size={17} />
            </span>
          </Link>
          <Link to="/feed" className="hi-cta-secondary">
            Explore Huddle
          </Link>
        </div>

        {stats && (
          <div className="hi-presence">
            {authors.length > 0 && (
              <div className="hi-presence-avatars" aria-hidden="true">
                {authors.slice(0, 4).map((a) => (
                  <Avatar key={a.username} name={a.username} size={26} src={a.avatarUrl} />
                ))}
              </div>
            )}
            <span>
              <strong>{stats.memberCount ?? 0}</strong> members ·{" "}
              <strong>{stats.totalPosts ?? 0}</strong> posts shared
            </span>
          </div>
        )}
      </div>

      {/* Dedicated Mobile Visual Gallery */}
      <div className="hi-mobile-strip" aria-hidden="true">
        {CANVAS_TILES.slice(0, 6).map((tile) => (
          <div key={tile.src} className="hi-mobile-card">
            <img src={tile.src} alt="" loading="lazy" />
          </div>
        ))}
      </div>

      {/* Minimal Scroll Discovery Indicator */}
      <a href="#community" className="hi-scroll-cue">
        <span>Discover the world inside Huddle</span>
        <span className="hi-scroll-line" aria-hidden="true" />
      </a>
    </section>
  );
}
