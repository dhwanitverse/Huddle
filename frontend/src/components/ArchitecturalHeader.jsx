import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Moon, Sun } from "lucide-react";
import { useSession } from "../context/Session";
import "../styles/architectural-header.css";

const NAV_ITEMS = [
  { id: "top", label: "Home" },
  { id: "community", label: "Community" },
  { id: "experience", label: "Experience" },
  { id: "discover", label: "Discover" },
];

export default function ArchitecturalHeader() {
  const { theme, toggleTheme } = useSession();

  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState("top");
  const [menuOpen, setMenuOpen] = useState(false);
  const triggerRef = useRef(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
      if (window.scrollY < 260) setActiveId("top");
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
      { rootMargin: "-38% 0px -48% 0px", threshold: 0.01 },
    );
    ["community", "experience", "discover"].forEach((id) => {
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

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      <a href="#community" className="hah-skip">
        Skip to content
      </a>

      <header className={`hah-header ${scrolled ? "is-scrolled" : ""}`}>
        <div className="hah-row">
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
            HUDDLE<span>.</span>
          </a>

          <div className="hah-right">
            <nav className="hah-nav" aria-label="Main navigation">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={activeId === item.id ? "location" : undefined}
                  className={`hah-link ${activeId === item.id ? "is-active" : ""}`}
                  onClick={(e) => {
                    if (item.id === "top") {
                      e.preventDefault();
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }
                    setActiveId(item.id);
                  }}
                >
                  {item.label}
                </a>
              ))}
              <Link to="/login" className="hah-link">
                Sign in
              </Link>
            </nav>

            <button
              type="button"
              className="hah-theme-btn"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
              }
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <Link to="/signup" className="hah-cta">
              <span>Join Huddle</span>
              <ArrowUpRight size={15} />
            </Link>

            <button
              ref={triggerRef}
              type="button"
              className={`hah-menu-trigger ${menuOpen ? "is-open" : ""}`}
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
            >
              <span className="hah-lines" aria-hidden="true">
                <span />
                <span />
              </span>
            </button>
          </div>
        </div>
      </header>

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
              onClick={(e) => {
                if (item.id === "top") {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
                setActiveId(item.id);
                closeMenu();
              }}
            >
              <span>{item.label}</span>
              <ArrowUpRight size={24} />
            </a>
          ))}
        </nav>

        <div className="hah-overlay-actions">
          <Link to="/login" className="hah-overlay-signin" onClick={closeMenu}>
            Sign in
          </Link>
          <Link to="/signup" className="hah-overlay-join" onClick={closeMenu}>
            <span>Join Huddle</span>
            <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </>
  );
}
