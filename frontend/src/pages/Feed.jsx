import React, { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import { Button, Skeleton } from "@mui/material";
import {
  Search,
  X,
  ArrowUp,
  ArrowLeft,
  Calendar,
  MapPin,
  Link2,
  BadgeCheck,
  Plus,
} from "lucide-react";
import Composer from "../components/Composer";
import PostCard from "../components/PostCard";
import EditProfileModal from "../components/EditProfileModal";
import { Avatar } from "../components/Identity";
import { api, errorText, imageSrc } from "../services/api";
import { useSession } from "../context/Session";

const FEED_FILTERS = [
  { key: "all", label: "For you", kind: "type", value: "all" },
  { key: "image", label: "Photos", kind: "type", value: "image" },
  { key: "video", label: "Videos", kind: "type", value: "video" },
  { key: "document", label: "Documents", kind: "type", value: "document" },
  { key: "ai", label: "AI", kind: "tag", value: "#ai" },
  { key: "webdev", label: "Web Dev", kind: "tag", value: "#webdev" },
  { key: "react", label: "React", kind: "tag", value: "#react" },
  { key: "frontend", label: "Frontend", kind: "tag", value: "#frontend" },
  { key: "shorts", label: "Shorts", kind: "tag", value: "#shorts" },
  { key: "ml", label: "Machine Learning", kind: "tag", value: "#machinelearning" },
  { key: "se", label: "Engineering", kind: "tag", value: "#softwareengineering" },
  { key: "arch", label: "Architecture", kind: "tag", value: "#architecture" },
  { key: "backend", label: "Backend", kind: "tag", value: "#backend" },
  { key: "ts", label: "TypeScript", kind: "tag", value: "#typescript" },
  { key: "design", label: "System Design", kind: "tag", value: "#systemdesign" },
  { key: "career", label: "Career", kind: "tag", value: "#career" },
  { key: "coding", label: "Coding Tips", kind: "tag", value: "#codingtips" },
  { key: "travel", label: "Travel", kind: "tag", value: "#travel" },
  { key: "nature", label: "Nature", kind: "tag", value: "#nature" },
  { key: "animation", label: "Animation", kind: "tag", value: "#animation" },
  { key: "text", label: "Text", kind: "type", value: "text" },
];

export default function Feed({ mode = "feed", composerRef }) {
  const { user, setUser, notify } = useSession();
  const params = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [profileTab, setProfileTab] = useState("posts");
  const tabsBarRef = useRef(null);
  const tabsDragRef = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });

  function handleTabsMouseDown(e) {
    const el = tabsBarRef.current;
    if (!el) return;
    tabsDragRef.current = {
      active: true,
      startX: e.pageX - el.offsetLeft,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
  }

  function handleTabsMouseMove(e) {
    const drag = tabsDragRef.current;
    const el = tabsBarRef.current;
    if (!drag.active || !el) return;
    const x = e.pageX - el.offsetLeft;
    const walk = x - drag.startX;
    if (Math.abs(walk) > 4) drag.moved = true;
    el.scrollLeft = drag.scrollLeft - walk;
  }

  function handleTabsMouseUp() {
    tabsDragRef.current.active = false;
  }

  function handleTabsWheel(e) {
    const el = tabsBarRef.current;
    if (!el || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    el.scrollLeft += e.deltaY;
    e.preventDefault();
  }

  const urlQuery = searchParams.get("q") || "";
  const [searchInput, setSearchInput] = useState(urlQuery);
  const [filter, setFilter] = useState("all");
  const [posts, setPosts] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError,setLoadError]=useState(false);
  const [retry,setRetry]=useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [profile, setProfile] = useState(null);
  const [showTop, setShowTop] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const loadMoreRef = useRef(null);
  const avatarInputRef = useRef(null);

  async function handleAvatarChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const form = new FormData();
      form.append("avatar", file);
      const res = await api.post("/users/me/avatar", form);
      const updated = res.data.data;
      setUser(updated);
      setProfile((p) => (p ? { ...p, avatarUrl: updated.avatarUrl } : p));
      setPosts((prev) =>
        prev.map((post) =>
          String(post.authorId) === String(updated._id)
            ? { ...post, authorAvatarUrl: updated.avatarUrl }
            : post,
        ),
      );
      notify("Profile photo updated!");
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  }

  async function handleRemoveAvatar() {
    setUploadingAvatar(true);
    try {
      const res = await api.delete("/users/me/avatar");
      const updated = res.data.data;
      setUser(updated);
      setProfile((p) => (p ? { ...p, avatarUrl: null } : p));
      setPosts((prev) =>
        prev.map((post) =>
          String(post.authorId) === String(updated._id)
            ? { ...post, authorAvatarUrl: null }
            : post,
        ),
      );
      notify("Profile photo removed.");
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setUploadingAvatar(false);
    }
  }

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 420);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const targetUsername =
    mode === "profile"
      ? params.username || user?.username
      : mode === "mine"
        ? user?.username
        : null;

  useEffect(() => {
    setSearchInput(urlQuery);
  }, [urlQuery]);

  // Debounce search input to URL param
  useEffect(() => {
    if (mode !== "feed") return;
    const id = setTimeout(() => {
      const next = searchInput.trim();
      if (next !== urlQuery) {
        setSearchParams(next ? { q: next } : {}, { replace: true });
      }
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput, mode]);

  useEffect(() => {
    let active = true;
    setLoadError(false);
    setLoading(true);
    setPosts([]);
    setNextCursor(null);
    setProfile(null);

    const qs = new URLSearchParams();
    if (mode === "feed" && filter !== "all") qs.set("type", filter);
    if (mode === "feed" && urlQuery) qs.set("q", urlQuery);
    const queryStr = qs.toString() ? `?${qs.toString()}` : "";

    const postsUrl =
      mode === "saved"
        ? "/posts/saved"
        : targetUsername
          ? `/users/${targetUsername}/posts`
          : `/posts${queryStr}`;

    const requests = [api.get(postsUrl)];
    if (mode === "profile" && targetUsername) {
      requests.push(api.get(`/users/${targetUsername}`));
    }

    Promise.all(requests)
      .then(([postsRes, profileRes]) => {
        if (!active) return;
        setPosts(postsRes.data.data);
        setNextCursor(postsRes.data.nextCursor);
        if (profileRes) setProfile(profileRes.data.data);
      })
      .catch((err) => {
        if(active){setLoadError(true);notify(errorText(err),"error");}
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [mode, targetUsername, filter, urlQuery,retry,user?._id]);

  async function loadMore() {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const base =
        mode === "saved"
          ? "/posts/saved"
          : targetUsername
            ? `/users/${targetUsername}/posts`
            : "/posts";
      const qs = new URLSearchParams({ cursor: nextCursor });
      if (mode === "feed" && filter !== "all") qs.set("type", filter);
      if (mode === "feed" && urlQuery) qs.set("q", urlQuery);
      const res = await api.get(`${base}?${qs.toString()}`);
      setPosts(prev=>Array.from(new Map([...prev,...res.data.data].map(p=>[p._id,p])).values()));
      setNextCursor(res.data.nextCursor);
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setLoadingMore(false);
    }
  }

  useEffect(() => {
    if (!nextCursor || loadingMore || !loadMoreRef.current) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      { rootMargin: "200px" },
    );
    obs.observe(loadMoreRef.current);
    return () => obs.disconnect();
  }, [nextCursor, loadingMore]);

  function handleCreated(newPost) {
    setPosts((prev) => [newPost, ...prev]);
  }

  function handleUpdate(updatedPost) {
    setPosts((prev) =>
      prev.map((p) => (p._id === updatedPost._id ? updatedPost : p)),
    );
  }

  function handleDelete(postId) {
    setPosts((prev) => prev.filter((p) => p._id !== postId));
  }

  function clearFilters() {
    setFilter("all");
    setSearchInput("");
    setSearchParams({}, { replace: true });
  }

  return (
    <div className="feed-column">
      {mode==="feed" && <div className="journal-heading"><h1>Community feed</h1><p>Field notes, photos and conversations from the community.</p></div>}
      {mode === "profile" && profile && (
        <section className="tw-profile-card">
          <div className="tw-profile-topbar">
            <button
              type="button"
              className="tw-profile-back"
              onClick={() => navigate(-1)}
              aria-label="Go back"
            >
              <ArrowLeft size={19} />
            </button>
            <div>
              <div className="tw-profile-topname">
                <strong>{profile.displayName || profile.username}</strong>
                <BadgeCheck size={16} className="tw-verified-badge" />
              </div>
              <small>{profile.postCount} posts</small>
            </div>
          </div>

          <div
            className="tw-profile-cover"
            style={
              profile.bannerUrl
                ? { backgroundImage: `url(${imageSrc(profile.bannerUrl)})` }
                : undefined
            }
          />

          <div className="tw-profile-body">
            <div className="tw-profile-avatar-row">
              <div className="tw-profile-avatar-border">
                <Avatar name={profile.username} size={104} src={profile.avatarUrl} />
              </div>
              {user && user.username === profile.username && (
                <button
                  type="button"
                  className="tw-edit-profile-btn"
                  onClick={() => setEditProfileOpen(true)}
                >
                  Edit profile
                </button>
              )}
            </div>

            <div className="tw-profile-identity">
              <div className="tw-profile-name-line">
                <h1>{profile.displayName || profile.username}</h1>
                <BadgeCheck size={18} className="tw-verified-badge" />
              </div>
              <span className="tw-profile-handle">@{profile.username}</span>

              {profile.bio && <p className="tw-profile-bio">{profile.bio}</p>}

              <div className="tw-profile-meta">
                {profile.location && (
                  <span>
                    <MapPin size={14} /> {profile.location}
                  </span>
                )}
                {profile.website && (
                  <a
                    href={
                      profile.website.startsWith("http")
                        ? profile.website
                        : `https://${profile.website}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tw-profile-website"
                  >
                    <Link2 size={14} /> {profile.website.replace(/^https?:\/\//, "")}
                  </a>
                )}
                <span>
                  <Calendar size={14} /> Joined{" "}
                  {new Date(profile.createdAt).toLocaleDateString(undefined, {
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </div>

              <div className="tw-profile-stats">
                <span>
                  <strong>{profile.postCount}</strong> Posts
                </span>
                <span>
                  <strong>{profile.likesReceived}</strong> Likes received
                </span>
              </div>
            </div>
          </div>

          <div className="tw-underline-tabs" style={{ borderRadius: 0, borderLeft: "none", borderRight: "none", borderBottom: "none" }}>
            {[
              { key: "posts", label: "Posts" },
              { key: "media", label: "Media" },
              { key: "docs", label: "Documents" },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                className={`tw-underline-tab ${profileTab === t.key ? "active" : ""}`}
                onClick={() => setProfileTab(t.key)}
              >
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          <EditProfileModal
            open={editProfileOpen}
            onClose={() => setEditProfileOpen(false)}
            profile={profile}
            onSaved={(updated) => {
              setProfile((p) => (p ? { ...p, ...updated } : p));
              setPosts((prev) =>
                prev.map((post) =>
                  String(post.authorId) === String(updated._id)
                    ? { ...post, authorAvatarUrl: updated.avatarUrl }
                    : post,
                ),
              );
            }}
          />
        </section>
      )}

      {mode === "mine" && (
        <div className="feed-section-header">
          <h1>My posts</h1>
          <p>Everything you have shared with the community.</p>
        </div>
      )}

      {mode === "saved" && (
        <div className="feed-section-header">
          <h1>Saved posts</h1>
          <p>Posts you have bookmarked to revisit anytime.</p>
        </div>
      )}

      {mode === "feed" && (
        <div className="tw-navbar-tabs-wrap">
          <div
            ref={tabsBarRef}
            className="tw-underline-tabs tw-draggable-tabs"
            role="tablist"
            aria-label="Feed topics"
            onMouseDown={handleTabsMouseDown}
            onMouseMove={handleTabsMouseMove}
            onMouseUp={handleTabsMouseUp}
            onMouseLeave={handleTabsMouseUp}
            onWheel={handleTabsWheel}
          >
            {FEED_FILTERS.map((f) => {
              const isActive =
                f.kind === "type"
                  ? filter === f.value && !urlQuery
                  : urlQuery.toLowerCase() === f.value;
              return (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`tw-underline-tab ${isActive ? "active" : ""}`}
                  onClick={() => {
                    if (tabsDragRef.current.moved) return;
                    if (f.kind === "type") {
                      setFilter(f.value);
                      setSearchInput("");
                      setSearchParams({}, { replace: true });
                    } else {
                      setFilter("all");
                      setSearchInput(f.value);
                      setSearchParams({ q: f.value }, { replace: true });
                    }
                  }}
                >
                  <span>{f.label}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className="tw-tabs-plus-btn"
            onClick={() => navigate("/explore")}
            aria-label="Explore more topics"
            title="Explore more topics"
          >
            <Plus size={18} />
          </button>
        </div>
      )}

      {(mode === "feed" || mode === "mine") && (
        <Composer onCreated={handleCreated} inputRef={composerRef} />
      )}

      {mode === "feed" && posts.length > 0 && (
        <div className="tw-show-posts-wrap">
          <button
            type="button"
            className="tw-show-posts-pill"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            <span className="tw-avatar-stack">
              {posts.slice(0, 3).map((p) => (
                <Avatar
                  key={p._id}
                  name={p.authorUsername}
                  size={22}
                  src={p.authorAvatarUrl}
                />
              ))}
            </span>
            <span>Showing {posts.length} posts</span>
          </button>
        </div>
      )}

      {mode === "feed" && urlQuery && (
        <div className="tw-active-search-bar">
          <span>
            Showing results for <strong>{urlQuery}</strong>
          </span>
          <button
            type="button"
            className="feed-search-clear-inline"
            onClick={clearFilters}
          >
            <X size={14} /> Clear
          </button>
        </div>
      )}

      {loading ? (
        <div className="feed-skeletons" aria-label="Loading posts">
          {[1, 2, 3].map((n) => (
            <div key={n} className="post-card">
              <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 14 }}>
                <Skeleton variant="circular" width={40} height={40} />
                <div style={{ flex: 1 }}>
                  <Skeleton variant="text" width="32%" height={20} />
                  <Skeleton variant="text" width="20%" height={16} />
                </div>
              </div>
              <Skeleton variant="text" width="92%" height={20} />
              <Skeleton variant="text" width="75%" height={20} />
              <Skeleton variant="rounded" width="100%" height={180} sx={{ mt: 1.5, borderRadius: "12px" }} />
            </div>
          ))}
        </div>
      ) : loadError ? <div className="empty-state"><h3>Couldn’t load posts</h3><Button onClick={()=>setRetry(n=>n+1)}>Try again</Button></div> : posts.length === 0 ? (
        <div className="empty-state">
          <h3>No matching posts</h3>
          <p>
            {mode === "mine"
              ? "You haven't published any posts yet. Share your first thought above!"
              : urlQuery || filter !== "all"
                ? "Try clearing your search or switching to All posts."
                : "Be the first to start a conversation."}
          </p>
          {(urlQuery || filter !== "all") && mode === "feed" && (
            <Button
              variant="outlined"
              size="small"
              onClick={clearFilters}
              sx={{ mt: 2, borderRadius: "999px" }}
            >
              Reset filters
            </Button>
          )}
        </div>
      ) : (
        <div className="feed-list">
          {(mode === "profile"
            ? posts.filter((p) =>
                profileTab === "media"
                  ? p.attachment?.kind === "image" || p.attachment?.kind === "video" || Boolean(p.imageUrl)
                  : profileTab === "docs"
                    ? p.attachment?.kind === "document"
                    : true,
              )
            : posts
          ).map((post) => (
            <PostCard
              key={post._id}
              post={post}
              onUpdate={handleUpdate}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {nextCursor && (
        <div className="load-more-wrap" ref={loadMoreRef}>
          <Button
            variant="outlined"
            onClick={loadMore}
            disabled={loadingMore}
            sx={{
              borderColor: "var(--border)",
              color: "var(--text)",
              textTransform: "none",
              fontWeight: 600,
              borderRadius: "999px",
              px: 3,
              py: 1,
            }}
          >
            {loadingMore ? "Loading…" : "Load more posts"}
          </Button>
        </div>
      )}

      {showTop && (
        <button
          type="button"
          className="scroll-top-btn"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Back to top"
        >
          <ArrowUp size={20} />
        </button>
      )}
    </div>
  );
}
