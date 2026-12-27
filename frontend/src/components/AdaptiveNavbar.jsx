import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Menu, Moon, Sun, X } from "lucide-react";
import { useSession } from "../context/Session";
import "../styles/adaptive-navbar.css";

const NAV_ITEMS = [
  { id: "community", num: "01", label: "Community" },
  { id: "experience", num: "02", label: "Experience" },
  { id: "discover", num: "03", label: "Discover" },
];

export default function AdaptiveNavbar() {
  const { theme, toggleTheme } = useSession();

  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState("community");
  const [menuOpen, setMenuOpen] = useState(false);

  const menuBtnRef = useRef(null);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 32);
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setProgress(Math.min(1, Math.max(0, y / max)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveId(entry.target.id);
        });
      },
      { rootMargin: "-38% 0px -46% 0px", threshold: 0.01 },
    );
    NAV_ITEMS.forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const activeIdx = Math.max(
    0,
    NAV_ITEMS.findIndex((item) => item.id === activeId),
  );

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <a href="#community" className="han-skip">
        Skip to content
      </a>

      <header className={`han-shell ${scrolled ? "is-scrolled" : ""}`}>
        <div className="han-dock">
          {/* Left — Brand Identity */}
          <a
            href="#top"
            className="han-brand"
            aria-label="Huddle home"
            onClick={(e) => {
              e.preventDefault();
              closeMenu();
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
          >
            <span className="han-mark" aria-hidden="true">
              H<span>.</span>
            </span>
            <span className="han-wordmark">
              Huddle<span>.</span>
            </span>
          </a>

          {/* Center — Integrated Navigation Track */}
          <nav className="han-track" aria-label="Main navigation">
            <span
              className="han-indicator"
              style={{ transform: `translateX(${activeIdx * 112}px)` }}
              aria-hidden="true"
            />
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={activeId === item.id ? "location" : undefined}
                className={`han-link ${activeId === item.id ? "is-active" : ""}`}
                onClick={() => setActiveId(item.id)}
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Right — Account Actions */}
          <div className="han-actions">
            <button
              type="button"
              className="han-theme-btn"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
              }
            >
              <span className="han-theme-icon">
                {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
              </span>
            </button>

            <Link to="/login" className="han-signin">
              Sign in
            </Link>

            <Link to="/signup" className="han-join">
              <span>Join Huddle</span>
              <span className="han-join-arrow" aria-hidden="true">
                <ArrowRight size={15} />
              </span>
            </Link>

            <button
              ref={menuBtnRef}
              type="button"
              className="han-menu-btn"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>

          <span
            className="han-progress"
            style={{ transform: `scaleX(${progress})` }}
            aria-hidden="true"
          />
        </div>
      </header>

      {/* Mobile Full-Screen Overlay */}
      <div
        className={`han-overlay ${menuOpen ? "is-open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
      >
        <div className="han-overlay-links">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="han-overlay-link"
              onClick={() => {
                setActiveId(item.id);
                closeMenu();
              }}
            >
              <span>
                <small>{item.num}</small>
                {item.label}
              </span>
              <ArrowRight size={22} />
            </a>
          ))}
          <Link to="/feed" className="han-overlay-link" onClick={closeMenu}>
            <span>
              <small>04</small>
              Explore Feed
            </span>
            <ArrowRight size={22} />
          </Link>
        </div>

        <div className="han-overlay-cta">
          <Link to="/login" className="han-overlay-signin" onClick={closeMenu}>
            Sign in
          </Link>
          <Link to="/signup" className="han-join" onClick={closeMenu}>
            <span>Join Huddle</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </>
  );
}
