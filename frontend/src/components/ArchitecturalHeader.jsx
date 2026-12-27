import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Moon, Sun } from "lucide-react";
import { useSession } from "../context/Session";
import "../styles/architectural-header.css";

const NAV_ITEMS = [
  { id: "community", num: "01", label: "Community" },
  { id: "experience", num: "02", label: "Experience" },
  { id: "discover", num: "03", label: "Discover" },
];

export default function ArchitecturalHeader() {
  const { theme, toggleTheme } = useSession();

  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState("community");
  const [menuOpen, setMenuOpen] = useState(false);

  const triggerRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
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
      { rootMargin: "-36% 0px -48% 0px", threshold: 0.01 },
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
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const activeItem = NAV_ITEMS.find((i) => i.id === activeId) || NAV_ITEMS[0];
  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <a href="#community" className="hah-skip">
        Skip to content
      </a>

      <header className={`hah-header ${scrolled ? "is-scrolled" : ""}`}>
        <div className="hah-main">
          {/* Left — Lowercase Editorial Wordmark */}
          <div className="hah-brand-group">
            <a
              href="#top"
              className="hah-wordmark"
              aria-label="Huddle home"
              onClick={(e) => {
                e.preventDefault();
                closeMenu();
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
            >
              huddle<span>.</span>
            </a>
            <span className="hah-brand-rule" aria-hidden="true" />
            <span className="hah-brand-note" aria-hidden="true">
              Humanity,
              <br />
              connected.
            </span>
          </div>

          {/* Center — Editorial Numbered Links */}
          <nav className="hah-nav" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={activeId === item.id ? "location" : undefined}
                className={`hah-link ${activeId === item.id ? "is-active" : ""}`}
                onClick={() => setActiveId(item.id)}
              >
                <span className="hah-link-num" aria-hidden="true">
                  {item.num}
                </span>
                <span className="hah-link-label">{item.label}</span>
              </a>
            ))}
          </nav>

          {/* Right — Account Actions */}
          <div className="hah-actions">
            <button
              type="button"
              className="hah-theme-btn"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
              }
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <Link to="/login" className="hah-signin">
              Sign in
            </Link>

            <Link to="/signup" className="hah-join">
              <span>Join Huddle</span>
              <span className="hah-join-arrow" aria-hidden="true">
                <ArrowUpRight size={15} />
              </span>
            </Link>

            <button
              ref={triggerRef}
              type="button"
              className={`hah-menu-trigger ${menuOpen ? "is-open" : ""}`}
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
            >
              <span className="hah-menu-label">{menuOpen ? "Close" : "Menu"}</span>
              <span className="hah-lines" aria-hidden="true">
                <span />
                <span />
              </span>
            </button>
          </div>
        </div>

        {/* Collapsible Editorial Subheader Strip */}
        <div className="hah-substrip" aria-hidden="true">
          <span>The human side of the internet</span>
          <span>
            {activeItem.num} / {activeItem.label}
          </span>
        </div>
      </header>

      {/* Full-Screen Editorial Mobile Overlay */}
      <div
        className={`hah-overlay ${menuOpen ? "is-open" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
      >
        <nav className="hah-overlay-nav" aria-label="Mobile links">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="hah-overlay-item"
              onClick={() => {
                setActiveId(item.id);
                closeMenu();
              }}
            >
              <div>
                <small>{item.num}</small>
                <span>{item.label}</span>
              </div>
              <ArrowUpRight size={26} />
            </a>
          ))}
        </nav>

        <div className="hah-overlay-foot">
          <div className="hah-overlay-actions">
            <Link to="/login" className="hah-overlay-signin" onClick={closeMenu}>
              Sign in
            </Link>
            <Link to="/signup" className="hah-overlay-join" onClick={closeMenu}>
              <span>Join Huddle</span>
              <ArrowUpRight size={16} />
            </Link>
          </div>
          <span
            style={{
              fontSize: "0.7rem",
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              opacity: 0.6,
            }}
          >
            Humanity, connected.
          </span>
        </div>
      </div>
    </>
  );
}
