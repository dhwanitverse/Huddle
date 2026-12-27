import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, TrendingUp, Users, Image as ImageIcon } from "lucide-react";
import { Avatar } from "../components/Identity";
import { api, imageSrc } from "../services/api";

export default function Explore() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [stats, setStats] = useState(null);
  const [mediaPosts, setMediaPosts] = useState([]);

  useEffect(() => {
    api
      .get("/community/stats")
      .then((res) => setStats(res.data.data))
      .catch(() => {});
    api
      .get("/posts?type=image")
      .then((res) => setMediaPosts(res.data.data.slice(0, 9)))
      .catch(() => {});
  }, []);

  function handleSearch(e) {
    e.preventDefault();
    const q = query.trim();
    if (q) navigate(`/feed?q=${encodeURIComponent(q)}`);
  }

  return (
    <div className="feed-column">
      <div className="tw-sticky-header">
        <h1>Explore</h1>
        <form onSubmit={handleSearch} className="feed-search-wrap" style={{ marginTop: 10 }}>
          <Search size={16} className="feed-search-icon" />
          <input
            type="text"
            className="feed-search-input"
            placeholder="Search Huddle posts, #topics, or @people…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search Huddle"
          />
        </form>
      </div>

      {stats?.trendingTags?.length > 0 && (
        <section className="sidebar-card">
          <div className="sidebar-card-header">
            <TrendingUp size={16} />
            <h2 className="sidebar-card-title">Trends for you</h2>
          </div>
          <div className="tw-trends-list">
            {stats.trendingTags.map((t, idx) => (
              <Link
                key={t.tag}
                to={`/feed?q=${encodeURIComponent(t.tag)}`}
                className="tw-trend-row"
              >
                <small>#{idx + 1} · Trending on Huddle</small>
                <strong>{t.tag}</strong>
                <span>{t.count} posts</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {stats?.activeMembers?.length > 0 && (
        <section className="sidebar-card">
          <div className="sidebar-card-header">
            <Users size={16} />
            <h2 className="sidebar-card-title">Who to check out</h2>
          </div>
          <div className="tw-people-list">
            {stats.activeMembers.map((m) => (
              <Link key={m.username} to={`/u/${m.username}`} className="tw-person-row">
                <Avatar name={m.username} size={42} src={m.avatarUrl} />
                <div className="tw-person-info">
                  <strong>@{m.username}</strong>
                  <span>
                    {m.postCount} posts · {m.likesReceived} likes
                  </span>
                </div>
                <span className="tw-view-pill">View</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {mediaPosts.length > 0 && (
        <section className="sidebar-card">
          <div className="sidebar-card-header">
            <ImageIcon size={16} />
            <h2 className="sidebar-card-title">Latest photos</h2>
          </div>
          <div className="tw-media-grid">
            {mediaPosts.map((p) => {
              const url = p.attachment?.url || p.imageUrl;
              return (
                <Link
                  key={p._id}
                  to={`/u/${p.authorUsername}`}
                  className="tw-media-tile"
                >
                  <img
                    src={imageSrc(url)}
                    alt={`Photo by @${p.authorUsername}`}
                    loading="lazy"
                  />
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
