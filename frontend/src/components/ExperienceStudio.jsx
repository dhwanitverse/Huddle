import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  SquarePen,
  Compass,
  MessageCircle,
  UserRound,
  Image as ImageIcon,
  Video,
  FileText,
  ChevronLeft,
  ChevronRight,
  Heart,
  Bookmark,
  Search,
  Send,
  ArrowRight,
  Play,
} from "lucide-react";
import { Avatar } from "./Identity";
import { ago, imageSrc } from "../services/api";
import "../styles/experience-studio.css";

const SCENES = [
  {
    id: "express",
    num: "01",
    label: "Express",
    url: "huddle.app/compose",
    title: "Make your perspective visible.",
    desc: "Write thoughts, attach photography, share videos or upload multi-page PDF slide decks from one calm composer.",
    cta: "Try publishing",
    to: "/signup",
    Icon: SquarePen,
  },
  {
    id: "discover",
    num: "02",
    label: "Discover",
    url: "huddle.app/feed",
    title: "Find something worth your attention.",
    desc: "Browse real public posts, switch topics effortlessly and bookmark discussions worth revisiting.",
    cta: "Explore the feed",
    to: "/feed",
    Icon: Compass,
  },
  {
    id: "connect",
    num: "03",
    label: "Connect",
    url: "huddle.app/chat",
    title: "Good conversations change everything.",
    desc: "Switch from public threads into a focused two-pane messaging workspace built for real conversations.",
    cta: "Start chatting",
    to: "/signup",
    Icon: MessageCircle,
  },
  {
    id: "belong",
    num: "04",
    label: "Belong",
    url: "huddle.app/profile",
    title: "Make this space yours.",
    desc: "Customize your 3:1 cover banner, avatar and biography with cleanly organized Posts, Media and Documents tabs.",
    cta: "Create your profile",
    to: "/signup",
    Icon: UserRound,
  },
];

const SAMPLE_SLIDES = [
  { title: "Q1 Architecture Notes", body: "Key decisions on feed pagination, MongoDB indexing and media delivery." },
  { title: "Media Pipeline Overview", body: "WebP optimization, MP4 validation and inline slide rendering." },
];

const BANNERS = [
  { id: "cobalt", label: "Cobalt", bg: "linear-gradient(125deg, #16224c, #4563ff)" },
  { id: "obsidian", label: "Obsidian", bg: "linear-gradient(125deg, #090b10, #232a38)" },
  { id: "slate", label: "Slate", bg: "linear-gradient(125deg, #1e293b, #475569)" },
];

function extractPostImage(post) {
  if (post?.attachment?.kind === "image" && post.attachment.url) {
    return imageSrc(post.attachment.url);
  }
  if (post?.imageUrl) return imageSrc(post.imageUrl);
  return null;
}

export default function ExperienceStudio({ posts = [] }) {
  const [active, setActive] = useState(0);

  // Scene 01 state
  const [draft, setDraft] = useState(
    "Morning light hit the studio just right today. Sharing a few frames and notes from the new project.",
  );
  const [attach, setAttach] = useState("photo");
  const [slideIdx, setSlideIdx] = useState(0);
  const [demoNotice, setDemoNotice] = useState(false);

  // Scene 02 state
  const [feedTopic, setFeedTopic] = useState("All");
  const [savedIds, setSavedIds] = useState({});

  // Scene 03 state
  const [peer, setPeer] = useState("maya_lin");
  const [msgText, setMsgText] = useState("");
  const [threads, setThreads] = useState({
    maya_lin: [
      { from: "in", text: "Loved the architecture notes you shared earlier!", time: "2m ago" },
      { from: "out", text: "Thanks Maya — glad the slide carousel made it easy to read.", time: "1m ago" },
    ],
    arjun_dev: [
      { from: "in", text: "Are you free to review the new landing hero later?", time: "14m ago" },
      { from: "out", text: "Yes, send over the preview link whenever you're ready.", time: "9m ago" },
    ],
  });

  // Scene 04 state
  const [bannerId, setBannerId] = useState("cobalt");
  const [profileTab, setProfileTab] = useState("posts");

  const featuredPost = useMemo(() => {
    const withImg = posts.find((p) => extractPostImage(p));
    if (feedTopic === "All") return withImg || posts[0] || null;
    const key = feedTopic.toLowerCase();
    return (
      posts.find((p) => (p.text || "").toLowerCase().includes(key)) ||
      withImg ||
      posts[0] ||
      null
    );
  }, [posts, feedTopic]);

  const activeScene = SCENES[active];
  const activeBanner = BANNERS.find((b) => b.id === bannerId) || BANNERS[0];

  const handleKeyDown = (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setActive((i) => (i + 1) % SCENES.length);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setActive((i) => (i - 1 + SCENES.length) % SCENES.length);
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(SCENES.length - 1);
    }
  };

  const handleSendSample = (e) => {
    e.preventDefault();
    const text = msgText.trim();
    if (!text) return;
    setThreads((prev) => ({
      ...prev,
      [peer]: [...(prev[peer] || []), { from: "out", text, time: "Just now" }],
    }));
    setMsgText("");
  };

  return (
    <section className="hx-section" id="experience">
      <div className="hx-atmosphere" aria-hidden="true" />
      <svg className="hx-orbital" viewBox="0 0 1280 620" aria-hidden="true">
        <ellipse cx="640" cy="310" rx="590" ry="260" />
        <ellipse cx="640" cy="310" rx="440" ry="190" transform="rotate(-6 640 310)" />
      </svg>

      <div className="hx-inner">
        <header className="hx-header">
          <p className="hx-eyebrow">The Huddle Experience</p>
          <h2>Social, without the ordinary.</h2>
          <p>Four experiences. One beautifully connected world.</p>
        </header>

        {/* Horizontal Segmented Scene Navigation */}
        <div className="hx-track-wrap">
          <div
            className="hx-track"
            role="tablist"
            aria-label="Huddle Experience Studio scenes"
            onKeyDown={handleKeyDown}
          >
            <div
              className="hx-indicator"
              style={{ transform: `translateX(${active * 100}%)` }}
              aria-hidden="true"
            />
            {SCENES.map(({ id, label, Icon }, idx) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active === idx}
                tabIndex={active === idx ? 0 : -1}
                className={`hx-tab ${active === idx ? "is-active" : ""}`}
                onClick={() => setActive(idx)}
              >
                <Icon size={15} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Single Central Application Frame */}
        <div className="hx-window">
          <div className="hx-chrome">
            <div className="hx-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <span className="hx-url">{activeScene.url}</span>
            <span className="hx-chrome-note">
              {active === 1 && featuredPost ? "Live feed sample" : "Interactive demo"}
            </span>
          </div>

          <div className="hx-app">
            <div className="hx-rail" aria-label="Studio preview navigation">
              <div className="hx-brand-dot">
                H<span>.</span>
              </div>
              {SCENES.map(({ id, label, Icon }, idx) => (
                <button
                  key={id}
                  type="button"
                  className={`hx-rail-btn ${active === idx ? "is-active" : ""}`}
                  aria-label={`Switch to ${label}`}
                  onClick={() => setActive(idx)}
                >
                  <Icon size={18} />
                </button>
              ))}
            </div>

            <div className="hx-stage">
              {active === 0 && (
                <div className="hx-scene hx-compose-grid" key="express">
                  <div className="hx-compose-left">
                    <div className="hf-person-row">
                      <Avatar name="you" size={36} />
                      <div className="hf-person-meta">
                        <strong>@you</strong>
                        <span>Draft post · Local demo</span>
                      </div>
                      <span style={{ marginLeft: "auto", fontSize: "0.74rem", color: "var(--hf-muted)" }}>
                        {draft.length} / 2000
                      </span>
                    </div>

                    <textarea
                      className="hx-textarea"
                      value={draft}
                      onChange={(e) => {
                        setDraft(e.target.value.slice(0, 2000));
                        setDemoNotice(false);
                      }}
                      aria-label="Sample post composer"
                    />

                    <div className="hx-toolbar">
                      {[
                        { id: "photo", label: "Photo", Icon: ImageIcon },
                        { id: "video", label: "Video", Icon: Video },
                        { id: "pdf", label: "PDF", Icon: FileText },
                      ].map(({ id, label, Icon }) => (
                        <button
                          key={id}
                          type="button"
                          className={`hx-chip-btn ${attach === id ? "is-active" : ""}`}
                          onClick={() => setAttach(id)}
                        >
                          <Icon size={14} />
                          <span>{label}</span>
                        </button>
                      ))}
                      <button
                        type="button"
                        className="hx-publish-btn"
                        onClick={() => setDemoNotice(true)}
                      >
                        Publish
                      </button>
                    </div>

                    {demoNotice && (
                      <div className="hx-demo-notice">
                        <span>Demo mode — nothing is posted to the live feed.</span>
                        <Link to="/signup" style={{ color: "var(--hf-highlight)", fontWeight: 600, whiteSpace: "nowrap" }}>
                          Join to publish →
                        </Link>
                      </div>
                    )}
                  </div>

                  <div className="hx-preview-pane">
                    {attach === "photo" ? (
                      <img
                        src="/hero-ceramics.jpg"
                        alt="Sample photography attachment"
                        className="hx-preview-img"
                        loading="lazy"
                      />
                    ) : attach === "video" ? (
                      <div style={{ padding: 28, textAlign: "center", color: "var(--hf-muted)" }}>
                        <Play size={36} style={{ color: "var(--hf-highlight)", marginBottom: 10 }} />
                        <strong style={{ display: "block", color: "var(--hf-text)", marginBottom: 4 }}>
                          MP4 / WebM preview
                        </strong>
                        <span style={{ fontSize: "0.84rem" }}>
                          Videos autoplay muted in the feed when scrolled into view.
                        </span>
                      </div>
                    ) : (
                      <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
                        <div>
                          <span className="hx-chrome-note" style={{ color: "var(--hf-highlight)" }}>
                            PDF Slide {slideIdx + 1} / {SAMPLE_SLIDES.length}
                          </span>
                          <h4 style={{ margin: "8px 0 6px", fontSize: "1.15rem" }}>
                            {SAMPLE_SLIDES[slideIdx].title}
                          </h4>
                          <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--hf-muted)", lineHeight: 1.55 }}>
                            {SAMPLE_SLIDES[slideIdx].body}
                          </p>
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                          <button
                            type="button"
                            className="hf-icon-btn"
                            aria-label="Previous slide"
                            disabled={slideIdx === 0}
                            onClick={() => setSlideIdx(0)}
                          >
                            <ChevronLeft size={16} />
                          </button>
                          <button
                            type="button"
                            className="hf-icon-btn"
                            aria-label="Next slide"
                            disabled={slideIdx === SAMPLE_SLIDES.length - 1}
                            onClick={() => setSlideIdx(1)}
                          >
                            <ChevronRight size={16} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {active === 1 && (
                <div className="hx-scene hx-discover-grid" key="discover">
                  <div className="hx-discover-main">
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {["All", "Design", "AI", "Photography"].map((t) => (
                        <button
                          key={t}
                          type="button"
                          className={`hx-chip-btn ${feedTopic === t ? "is-active" : ""}`}
                          onClick={() => setFeedTopic(t)}
                        >
                          {t}
                        </button>
                      ))}
                    </div>

                    {featuredPost ? (
                      <article className="hf-scene-box">
                        <div className="hf-person-row" style={{ marginBottom: 10 }}>
                          <Avatar
                            name={featuredPost.authorUsername}
                            size={34}
                            src={featuredPost.authorAvatarUrl}
                          />
                          <div className="hf-person-meta">
                            <strong>@{featuredPost.authorUsername}</strong>
                            <span>{ago(featuredPost.createdAt)}</span>
                          </div>
                        </div>
                        {featuredPost.text && (
                          <p className="hf-node-text" style={{ marginTop: 0, marginBottom: 12 }}>
                            {featuredPost.text}
                          </p>
                        )}
                        {extractPostImage(featuredPost) && (
                          <img
                            src={extractPostImage(featuredPost)}
                            alt={`Post by @${featuredPost.authorUsername}`}
                            className="hx-discover-img"
                            loading="lazy"
                          />
                        )}
                        <div className="hf-node-foot">
                          <span><Heart size={14} /> {featuredPost.likeCount ?? 0}</span>
                          <span><MessageCircle size={14} /> {featuredPost.commentCount ?? 0}</span>
                          <button
                            type="button"
                            className={`hf-pt-like-btn ${savedIds[featuredPost._id] ? "is-liked" : ""}`}
                            style={{ color: savedIds[featuredPost._id] ? "var(--hf-highlight)" : undefined }}
                            onClick={() =>
                              setSavedIds((prev) => ({
                                ...prev,
                                [featuredPost._id]: !prev[featuredPost._id],
                              }))
                            }
                          >
                            <Bookmark
                              size={14}
                              fill={savedIds[featuredPost._id] ? "currentColor" : "none"}
                            />
                            {savedIds[featuredPost._id] ? "Saved" : "Save"}
                          </button>
                        </div>
                      </article>
                    ) : (
                      <div className="hf-scene-box" style={{ textAlign: "center", color: "var(--hf-muted)" }}>
                        No public posts yet.
                      </div>
                    )}
                  </div>

                  <aside className="hx-discover-side">
                    <span className="hx-chrome-note" style={{ marginBottom: 4 }}>
                      Popular topics
                    </span>
                    {["Technology", "Design", "AI", "Photography", "Web"].map((topic) => (
                      <Link
                        key={topic}
                        to={`/feed?q=${encodeURIComponent(topic)}`}
                        className="hx-trend-item"
                      >
                        <span>#{topic}</span>
                        <ArrowRight size={14} />
                      </Link>
                    ))}
                  </aside>
                </div>
              )}

              {active === 2 && (
                <div className="hx-scene hx-chat-layout" key="connect">
                  <div className="hx-chat-peers">
                    <div className="hx-search-mock" aria-hidden="true">
                      <Search size={13} />
                      <span>Search chats</span>
                    </div>
                    {[
                      { id: "maya_lin", note: "Loved the architecture notes…" },
                      { id: "arjun_dev", note: "Are you free to review…" },
                    ].map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`hx-peer-btn ${peer === item.id ? "is-active" : ""}`}
                        onClick={() => setPeer(item.id)}
                      >
                        <Avatar name={item.id} size={32} />
                        <div className="hf-person-meta">
                          <strong>@{item.id}</strong>
                          <span>{item.note}</span>
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="hx-chat-thread">
                    <div>
                      <div className="hf-person-row" style={{ paddingBottom: 12, marginBottom: 14, borderBottom: "1px solid var(--hf-border)" }}>
                        <Avatar name={peer} size={34} />
                        <div className="hf-person-meta">
                          <strong>@{peer}</strong>
                          <span>Sample conversation</span>
                        </div>
                      </div>

                      {(threads[peer] || []).map((m, idx) => (
                        <div key={idx} className={`hf-chat-bubble ${m.from}`}>
                          <div>{m.text}</div>
                          <span style={{ display: "block", fontSize: "0.66rem", opacity: 0.65, marginTop: 4 }}>
                            {m.time}
                          </span>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={handleSendSample} className="hf-pt-chat-form">
                      <input
                        type="text"
                        className="hf-pt-chat-input"
                        value={msgText}
                        onChange={(e) => setMsgText(e.target.value)}
                        placeholder={`Write a sample message to @${peer}…`}
                        aria-label="Sample message input"
                      />
                      <button type="submit" className="hf-pt-chat-send" aria-label="Send sample message">
                        <Send size={15} />
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {active === 3 && (
                <div className="hx-scene" key="belong">
                  <div className="hx-profile-banner" style={{ background: activeBanner.bg }} />
                  <div className="hx-profile-head">
                    <div className="hx-profile-avatar">H.</div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      {BANNERS.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          className={`hf-swatch ${bannerId === b.id ? "is-active" : ""}`}
                          style={{ background: b.bg }}
                          aria-label={`Preview ${b.label} banner`}
                          onClick={() => setBannerId(b.id)}
                        />
                      ))}
                    </div>
                  </div>
                  <div style={{ padding: "0 18px" }}>
                    <strong style={{ display: "block", fontSize: "1.15rem" }}>Your Name</strong>
                    <span style={{ fontSize: "0.84rem", color: "var(--hf-muted)" }}>
                      @yourhandle · Creative builder sharing notes, photos &amp; slides
                    </span>

                    <div className="hf-pt-profile-tabs" role="tablist" aria-label="Sample profile tabs">
                      {["posts", "media", "saved"].map((t) => (
                        <button
                          key={t}
                          type="button"
                          role="tab"
                          aria-selected={profileTab === t}
                          className={`hf-pt-profile-tab ${profileTab === t ? "is-active" : ""}`}
                          onClick={() => setProfileTab(t)}
                        >
                          {t.charAt(0).toUpperCase() + t.slice(1)}
                        </button>
                      ))}
                    </div>

                    {profileTab === "media" ? (
                      <div className="hx-profile-media-grid">
                        <img src="/hero-staircase.jpg" alt="Sample media 1" loading="lazy" />
                        <img src="/hero-glass.jpg" alt="Sample media 2" loading="lazy" />
                        <img src="/hero-cafe.jpg" alt="Sample media 3" loading="lazy" />
                      </div>
                    ) : (
                      <p style={{ margin: "16px 0 0", fontSize: "0.88rem", color: "var(--hf-muted)" }}>
                        {profileTab === "posts"
                          ? "All of your published text threads, videos and documents appear cleanly in reverse chronological order."
                          : "Your bookmarked posts stay private and ready to revisit anytime."}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Dynamic Scene Description Below Stage */}
        <div className="hx-caption" key={activeScene.id}>
          <span className="hx-caption-num">
            {activeScene.num} — {activeScene.label}
          </span>
          <h3>{activeScene.title}</h3>
          <p>{activeScene.desc}</p>
          <Link to={activeScene.to} className="hf-btn-outline" style={{ height: 42, fontSize: "0.88rem" }}>
            <span>{activeScene.cta}</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
}
