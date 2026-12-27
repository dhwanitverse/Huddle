import React, { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  ArrowRight,
  Sun,
  Moon,
  Sparkles,
  FileText,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";
import { Brand } from "../components/Identity";
import { api } from "../services/api";
import { useSession } from "../context/Session";

export default function Landing() {
  const { user, ready, theme, toggleTheme } = useSession();
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api
      .get("/community/stats")
      .then((res) => setStats(res.data.data))
      .catch(() => {});
  }, []);

  if (ready && user) {
    return <Navigate to="/feed" replace />;
  }

  return (
    <div className="landing-page">
      <header className="huddle-landing-header">
        <div className="huddle-landing-header-inner">
          <Brand to="/" />
          <nav className="huddle-landing-nav" aria-label="Landing navigation">
            <Link to="/feed" className="huddle-nav-link">
              Explore Feed
            </Link>
            <Link to="/login" className="huddle-nav-link">
              Log in
            </Link>
            <button
              type="button"
              className="auth-icon-btn"
              onClick={toggleTheme}
              aria-label={
                theme === "dark"
                  ? "Switch to day mode"
                  : "Switch to night mode"
              }
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <Link to="/signup" className="huddle-nav-cta">
              Get started
            </Link>
          </nav>
        </div>
      </header>

      <main className="huddle-landing-main">
        <section className="huddle-hero">
          <div className="huddle-hero-copy">
            <span className="huddle-hero-badge">
              <Sparkles size={14} />
              <span>Free community network</span>
            </span>
            <h1>
              A place for your{" "}
              <span className="huddle-hero-accent">point of view.</span>
            </h1>
            <p>
              Share thoughts, photos, short videos, and PDF slide decks with
              builders and creators — all inside one calm, focused feed.
            </p>
            <div className="huddle-hero-actions">
              <Link className="huddle-hero-primary" to="/feed">
                <span>Explore the feed</span>
                <ArrowRight size={17} />
              </Link>
              <Link className="huddle-hero-secondary" to="/signup">
                Create account
              </Link>
            </div>
          </div>

          <figure className="huddle-hero-media">
            <img
              src="/auth-signup-people.jpg"
              alt="Two creative friends collaborating over coffee and a laptop in a sunlit studio"
            />
          </figure>
        </section>

        {stats && (
          <section
            className="huddle-stats-grid"
            aria-label="Live community stats"
          >
            <div className="huddle-stat-card">
              <strong>{stats.memberCount}</strong>
              <span>Members</span>
            </div>
            <div className="huddle-stat-card">
              <strong>{stats.totalPosts}</strong>
              <span>Posts shared</span>
            </div>
            <div className="huddle-stat-card">
              <strong>{stats.totalLikes}</strong>
              <span>Likes</span>
            </div>
            <div className="huddle-stat-card">
              <strong>{stats.totalComments}</strong>
              <span>Comments</span>
            </div>
          </section>
        )}

        <section className="huddle-features-grid" aria-label="Platform highlights">
          <article className="huddle-feature-card">
            <span className="huddle-feature-icon">
              <FileText size={20} />
            </span>
            <h3>Rich posts &amp; PDF slides</h3>
            <p>
              Publish text, photos, autoplay videos, and swipeable PDF slide
              carousels directly into the feed.
            </p>
          </article>
          <article className="huddle-feature-card">
            <span className="huddle-feature-icon">
              <MessageSquare size={20} />
            </span>
            <h3>Direct messaging</h3>
            <p>
              Start focused one-on-one conversations with other members in a
              clean, distraction-free chat view.
            </p>
          </article>
          <article className="huddle-feature-card">
            <span className="huddle-feature-icon">
              <ShieldCheck size={20} />
            </span>
            <h3>Built for privacy</h3>
            <p>
              Google Sign-In, email password recovery, HttpOnly sessions, and
              full account archive export included.
            </p>
          </article>
        </section>
      </main>
    </div>
  );
}
