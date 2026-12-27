import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Heart, MessageCircle, Bell } from "lucide-react";
import { Avatar } from "../components/Identity";
import { api, ago, errorText } from "../services/api";
import { useSession } from "../context/Session";

const TABS = [
  { key: "all", label: "All" },
  { key: "like", label: "Likes" },
  { key: "comment", label: "Comments" },
];

export default function Notifications() {
  const { notify } = useSession();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("all");

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get("/notifications")
      .then((res) => {
        if (active) setItems(res.data.data);
      })
      .catch((err) => {
        if (active) notify(errorText(err), "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const visible =
    tab === "all" ? items : items.filter((n) => n.kind === tab);

  return (
    <div className="feed-column">
      <div className="tw-sticky-header">
        <h1>Notifications</h1>
      </div>

      <div className="tw-underline-tabs" role="tablist" aria-label="Notification filters">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={`tw-underline-tab ${tab === t.key ? "active" : ""}`}
            onClick={() => setTab(t.key)}
          >
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      <section className="sidebar-card" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? (
          <p className="comments-muted" style={{ padding: 28, textAlign: "center" }}>
            Loading notifications…
          </p>
        ) : visible.length === 0 ? (
          <div className="empty-state" style={{ border: "none", borderRadius: 0 }}>
            <Bell size={28} style={{ color: "var(--text-muted)", marginBottom: 8 }} />
            <h3>No notifications yet</h3>
            <p>
              {tab === "all"
                ? "When people like or comment on your posts, you'll see it here."
                : `No ${tab} notifications yet.`}
            </p>
          </div>
        ) : (
          <ul className="notif-list">
            {visible.map((n) => (
              <li key={n.id} className="notif-item notif-page-item">
                <div className={`notif-kind-icon ${n.kind}`}>
                  {n.kind === "like" ? <Heart size={16} fill="currentColor" /> : <MessageCircle size={16} />}
                </div>
                <Link to={`/u/${n.username}`} className="notif-avatar-link">
                  <Avatar name={n.username} size={38} />
                </Link>
                <div className="notif-content">
                  <p>
                    <Link to={`/u/${n.username}`} className="notif-user">
                      @{n.username}
                    </Link>{" "}
                    {n.kind === "like" ? "liked your post" : "commented on your post"}
                  </p>
                  {n.text && <span className="notif-quote">"{n.text}"</span>}
                  {n.snippet && <span className="notif-snippet">{n.snippet}</span>}
                  <div className="notif-meta">
                    <span>{ago(n.createdAt)}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
