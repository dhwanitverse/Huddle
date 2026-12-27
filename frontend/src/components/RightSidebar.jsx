import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Search, MoreHorizontal, BadgeCheck } from "lucide-react";
import { Avatar } from "./Identity";
import { api } from "../services/api";
import { useSession } from "../context/Session";

export default function RightSidebar() {
  const { user } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const isProfile = location.pathname === "/profile" || location.pathname.startsWith("/u/");
  const [stats, setStats] = useState(null);
  const [statsError, setStatsError] = useState(false);
  const [searchText, setSearchText] = useState("");
  const sidebarRef = useRef(null);

  // Exact X/Twitter sticky-sidebar math: starts at top, scrolls until bottom
  // of last card hits viewport bottom, then freezes while center feed scrolls.
  useEffect(() => {
    const el = sidebarRef.current;
    if (!el) return;
    const updateTop = () => {
      const h = el.offsetHeight;
      const vh = window.innerHeight;
      el.style.top = h > vh - 40 ? `${vh - h - 20}px` : "20px";
    };
    updateTop();
    window.addEventListener("resize", updateTop);
    const ro = new ResizeObserver(updateTop);
    ro.observe(el);
    return () => {
      window.removeEventListener("resize", updateTop);
      ro.disconnect();
    };
  }, [stats, user, isProfile]);

  function handleSearchSubmit(e) {
    e.preventDefault();
    const q = searchText.trim();
    navigate(q ? `/feed?q=${encodeURIComponent(q)}` : "/feed");
  }

  useEffect(() => {
    let active = true;
    api
      .get("/community/stats")
      .then((res) => {
        if (active) setStats(res.data.data);
      })
      .catch(() => {
        if (active) setStatsError(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const happeningCard = (
    <section className="sidebar-card tw-widget-card" key="happening">
      <h3 className="tw-widget-title">What&apos;s happening</h3>

      {stats?.trendingTags?.length > 0 ? (
        <div className="tw-widget-list">
          {stats.trendingTags.slice(0, 5).map((t) => (
            <Link
              key={t.tag}
              to={`/feed?q=${encodeURIComponent(t.tag)}`}
              className="tw-happening-row"
            >
              <div className="tw-happening-meta">
                <span>Trending on Huddle</span>
                <MoreHorizontal size={16} />
              </div>
              <strong>{t.tag}</strong>
              <small>
                {t.count} {t.count === 1 ? "post" : "posts"}
              </small>
            </Link>
          ))}
        </div>
      ) : statsError ? (
        <p className="sidebar-muted" style={{ padding: "8px 18px 14px" }}>
          Unable to load trends right now.
        </p>
      ) : (
        <p className="sidebar-muted" style={{ padding: "8px 18px 14px" }}>
          Loading trends…
        </p>
      )}

      <Link to="/explore" className="tw-widget-more">
        Show more
      </Link>
    </section>
  );

  const followCard = (
    <section className="sidebar-card tw-widget-card" key="follow">
      <h3 className="tw-widget-title">{isProfile ? "You might like" : "Who to follow"}</h3>

      {stats?.activeMembers?.length > 0 ? (
        <div className="tw-widget-list">
          {stats.activeMembers.slice(0, 4).map((m) => (
            <Link
              key={m.username}
              to={`/u/${m.username}`}
              className="tw-follow-row"
            >
              <Avatar name={m.username} size={40} src={m.avatarUrl} />
              <div className="tw-follow-meta">
                <div className="tw-follow-name">
                  <strong>{m.username}</strong>
                  <BadgeCheck size={14} className="tw-verified-badge" />
                </div>
                <span>@{m.username}</span>
              </div>
              <span className="tw-follow-pill">View</span>
            </Link>
          ))}
        </div>
      ) : statsError ? (
        <p className="sidebar-muted" style={{ padding: "8px 18px 14px" }}>
          Unable to load suggestions.
        </p>
      ) : (
        <p className="sidebar-muted" style={{ padding: "8px 18px 14px" }}>
          Loading members…
        </p>
      )}

      <Link to="/explore" className="tw-widget-more">
        Show more
      </Link>
    </section>
  );

  return (
    <aside className="right-sidebar-col" aria-label="Discover">
      <div className="tw-sticky-search-wrap">
        <form onSubmit={handleSearchSubmit} className="feed-search-wrap">
          <Search size={16} className="feed-search-icon" />
          <input
            type="text"
            className="feed-search-input tw-right-search"
            placeholder="Search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            aria-label="Search Huddle"
          />
        </form>
      </div>

      <div ref={sidebarRef} className="tw-sticky-widgets">
        {!user && (
          <div className="sidebar-card">
            <h3 className="sidebar-card-title">Join the conversation</h3>
            <p className="sidebar-card-desc">
              Sign in to publish posts, like updates, and reply to the community.
            </p>
            <div className="sidebar-profile-links">
              <Link to="/login" className="sidebar-pill-link">
                Sign in
              </Link>
              <Link to="/signup" className="sidebar-pill-link primary">
                Create account
              </Link>
            </div>
          </div>
        )}

        {isProfile ? (
          <>
            {followCard}
            {happeningCard}
          </>
        ) : (
          <>
            {happeningCard}
            {followCard}
          </>
        )}

        <footer className="tw-sidebar-footer" aria-label="Footer links">
          <div className="tw-footer-links">
            <Link to="/settings">Terms</Link>
            <span>·</span>
            <Link to="/settings">Privacy</Link>
            <span>·</span>
            <Link to="/explore">Explore</Link>
            <span>·</span>
            <Link to="/settings">Settings</Link>
          </div>
          <div className="tw-footer-copy">© 2026 Huddle</div>
        </footer>
      </div>
    </aside>
  );
}
