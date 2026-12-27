import React from "react";
import { Link } from "react-router-dom";
import "../styles/infinity-hero.css";

export default function InfinityHero({ stats }) {
  return (
    <section className="hi-hero" id="top">
      {/* Left — Full-bleed Editorial Portrait */}
      <div className="hi-photo-col">
        <img
          src="/hero-nothing.jpg"
          alt="Minimalist editorial portrait holding a frosted-white smartphone"
          loading="eager"
        />
        <div className="hi-photo-scrim" aria-hidden="true" />
      </div>

      {/* Right — Architectural Monospace Content Column */}
      <div className="hi-copy-col">
        <div className="hi-eyebrow-row">
          <span>Introducing.</span>
          <span>Huddle.</span>
        </div>

        <h1 className="hi-title">
          Pure Connection<span>.</span>
        </h1>

        <p className="hi-desc">
          Designed with clarity to bring real conversations back to the everyday.
          Share thoughts, photography, videos and PDF slide decks — calm, fast
          and focused on the people behind every post.
        </p>

        <div className="hi-action-row">
          <Link to="/signup" className="hi-paren-link is-primary">
            ( Join Huddle )
          </Link>
          <Link to="/feed" className="hi-paren-link">
            ( Explore Feed )
          </Link>
        </div>

        {stats && (
          <div className="hi-stat-line">
            {stats.memberCount ?? 0} members · {stats.totalPosts ?? 0} posts shared
          </div>
        )}
      </div>
    </section>
  );
}
