import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import "../styles/infinity-hero.css";

const FILM_STRIPS = [
  {
    id: "s1",
    code: "HUDDLE · 01",
    cls: "hi-s1",
    frames: ["/huddle-portrait.jpg", "/hero-portrait.jpg", "/auth-signup-people.jpg"],
  },
  {
    id: "s2",
    code: "HUDDLE · 02",
    cls: "hi-s2",
    frames: ["/hero-staircase.jpg", "/hero-flower.jpg", "/hero-ceramics.jpg"],
  },
  {
    id: "s3",
    code: "HUDDLE · 03",
    cls: "hi-s3",
    frames: ["/hero-cafe.jpg", "/hero-glass.jpg"],
  },
  {
    id: "s4",
    code: "HUDDLE · 04",
    cls: "hi-s4",
    frames: ["/auth-signup-people.jpg", "/huddle-portrait.jpg"],
  },
];

export default function InfinityHero({ stats }) {
  return (
    <section className="hi-hero" id="top">
      {/* Top Monumental Display Headline */}
      <div className="hi-top-block">
        <h1 className="hi-mega-left">
          <span>Different</span>
          <span className="is-indent">Creative</span>
        </h1>
      </div>

      {/* Orbital Editorial Note */}
      <div className="hi-orbit-note" aria-hidden="true">
        <svg viewBox="0 0 320 110" preserveAspectRatio="none">
          <ellipse cx="160" cy="55" rx="154" ry="44" transform="rotate(-4 160 55)" />
        </svg>
        <p>
          We seek out new ideas and real voices. A calm place to share today and
          connect for tomorrow.
        </p>
      </div>

      {/* 4 Tilted Analog Monochrome Film Strips */}
      <div className="hi-strips-stage" aria-hidden="true">
        {FILM_STRIPS.map((strip) => (
          <div key={strip.id} className={`hi-strip ${strip.cls}`}>
            <span className="hi-strip-code">{strip.code}</span>
            {strip.frames.map((src, i) => (
              <div key={i} className="hi-strip-frame">
                <img src={src} alt="" loading="eager" />
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Mobile Film Strip Fallback */}
      <div className="hi-mobile-film" aria-hidden="true">
        {[
          "/huddle-portrait.jpg",
          "/hero-portrait.jpg",
          "/auth-signup-people.jpg",
          "/hero-staircase.jpg",
          "/hero-flower.jpg",
        ].map((src) => (
          <img key={src} src={src} alt="" loading="lazy" />
        ))}
      </div>

      {/* Bottom Row: CTAs + Monumental Right Headline */}
      <div className="hi-bottom-block">
        <div className="hi-meta-col">
          <div className="hi-meta-actions">
            <Link to="/signup" className="hi-cta-primary">
              <span>Find your people</span>
              <ArrowUpRight size={16} />
            </Link>
            <Link to="/feed" className="hi-cta-secondary">
              Explore Huddle
            </Link>
          </div>
          {stats && (
            <span className="hi-meta-stat">
              <strong>{stats.memberCount ?? 0}</strong> members ·{" "}
              <strong>{stats.totalPosts ?? 0}</strong> posts shared
            </span>
          )}
        </div>

        <p className="hi-mega-right" aria-hidden="true">
          <span>One</span>
          <span>
            Huddle<em className="is-dot">.</em>
          </span>
        </p>
      </div>
    </section>
  );
}
