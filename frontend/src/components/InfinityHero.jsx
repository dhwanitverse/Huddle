import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { useSession } from "../context/Session";
import "../styles/infinity-hero.css";

const ROLES = [
  "photographers",
  "builders",
  "designers",
  "storytellers",
  "curious minds",
];

const ORBIT_IMAGES = [
  { src: "/hero-glass.jpg", cls: "hi-oc-1" },
  { src: "/hero-staircase.jpg", cls: "hi-oc-2" },
  { src: "/huddle-portrait.jpg", cls: "hi-oc-3" },
  { src: "/hero-portrait.jpg", cls: "hi-oc-4" },
  { src: "/hero-ceramics.jpg", cls: "hi-oc-5" },
  { src: "/hero-flower.jpg", cls: "hi-oc-6" },
  { src: "/hero-cafe.jpg", cls: "hi-oc-7" },
  { src: "/auth-signup-people.jpg", cls: "hi-oc-8" },
  { src: "/auth-login.jpg", cls: "hi-oc-9" },
  { src: "/hero-nothing.jpg", cls: "hi-oc-10" },
  { src: "/auth-signup.jpg", cls: "hi-oc-11" },
];

export default function InfinityHero() {
  const { theme, toggleTheme } = useSession();
  const [roleIdx, setRoleIdx] = useState(0);
  const heroRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      setRoleIdx((i) => (i + 1) % ROLES.length);
    }, 2600);
    return () => clearInterval(timer);
  }, []);

  const handleMove = (e) => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const el = heroRef.current;
    if (!el || window.innerWidth <= 900) return;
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
      {/* Orbital Floating Gallery Ring */}
      <div className="hi-orbit-layer" aria-hidden="true">
        {ORBIT_IMAGES.map((item) => (
          <div key={item.cls} className={`hi-orbit-card ${item.cls}`}>
            <img src={item.src} alt="" loading="eager" />
          </div>
        ))}
      </div>

      {/* Radial Center Vignette */}
      <div className="hi-vignette" aria-hidden="true" />

      {/* Centered Display Wordmark + Rotating Tagline */}
      <div className="hi-center">
        <h1 className="hi-wordmark">
          HUDDLE<span className="hi-wordmark-dot">.</span>
          <sup>©</sup>
        </h1>

        <p className="hi-tagline">
          <span>A calmer social home for</span>
          <span key={ROLES[roleIdx]} className="hi-role-pill">
            {ROLES[roleIdx]}
          </span>
        </p>

        <div className="hi-actions">
          <Link to="/signup" className="hi-btn-solid">
            <span>Join Huddle</span>
            <ArrowUpRight size={16} />
          </Link>
          <Link to="/feed" className="hi-btn-ghost">
            Explore Feed
          </Link>
        </div>
      </div>

      {/* Bottom-Left Theme Toggle Pill */}
      <div className="hi-corner-theme" role="group" aria-label="Theme switch">
        <button
          type="button"
          className={theme === "dark" ? "is-active" : ""}
          onClick={() => theme !== "dark" && toggleTheme()}
        >
          Dark
        </button>
        <button
          type="button"
          className={theme === "light" ? "is-active" : ""}
          onClick={() => theme !== "light" && toggleTheme()}
        >
          Light
        </button>
      </div>

      {/* Bottom-Right Scroll Indicator */}
      <a href="#community" className="hi-corner-scroll">
        <span>Scroll to explore</span>
        <span className="hi-corner-square" aria-hidden="true">
          <ArrowDown size={13} />
        </span>
      </a>
    </section>
  );
}
