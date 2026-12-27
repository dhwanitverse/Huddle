import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  ArrowUp,
  Sun,
  Moon,
  Menu,
  X,
  Heart,
  MessageCircle,
  Bookmark,
  Image as ImageIcon,
  Video,
  FileText,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  MailCheck,
  Lock,
  Download,
  Trash2,
  KeyRound,
  Play,
  Home,
  Compass,
  UserRound,
  SquarePen,
  Send,
} from "lucide-react";
import { Brand, Avatar } from "../components/Identity";
import ArchitecturalHeader from "../components/ArchitecturalHeader";
import InfinityHero from "../components/InfinityHero";
import ExperienceStudio from "../components/ExperienceStudio";
import { api, ago, imageSrc } from "../services/api";
import { useSession } from "../context/Session";
import "../styles/flagship.css";

const HERO_GALLERY_IMAGES = [
  "/hero-staircase.jpg",
  "/hero-portrait.jpg",
  "/hero-glass.jpg",
  "/hero-ceramics.jpg",
  "/huddle-portrait.jpg",
  "/hero-flower.jpg",
  "/hero-cafe.jpg",
  "/auth-login.jpg",
  "/auth-signup.jpg",
  "/auth-signup-people.jpg",
];

const DISCOVERY_TABS = [
  { key: "For You", label: "For You" },
  { key: "Technology", label: "Technology" },
  { key: "AI", label: "AI" },
  { key: "Design", label: "Design" },
  { key: "Photography", label: "Photography" },
  { key: "Web", label: "Development" },
];

const STORY_SCENES = [
  {
    id: "express",
    num: "01 — EXPRESS",
    title: "Make your perspective visible.",
    desc: "Rich composer supporting text, photos, MP4/WebM video and multi-page PDF slide decks.",
  },
  {
    id: "discover",
    num: "02 — DISCOVER",
    title: "Find something worth your attention.",
    desc: "Curated topics, hashtags and real conversations across the Huddle community.",
  },
  {
    id: "connect",
    num: "03 — CONNECT",
    title: "Good conversations change everything.",
    desc: "Two-pane direct messaging interface built for focused, private member chats.",
  },
  {
    id: "belong",
    num: "04 — BELONG",
    title: "A little corner of the internet that feels like you.",
    desc: "Personalized profile with a cropped 3:1 cover banner, avatar, bio and organized tabs.",
  },
];

const INTEREST_ATLAS = [
  {
    label: "Artificial Intelligence",
    q: "AI",
    desc: "Models, prompts and thoughtful debates on what comes next.",
    img: "/topic-ai.jpg",
    featured: true,
  },
  {
    label: "Photography",
    q: "Photography",
    desc: "Light, framing, monochrome studies and everyday captures.",
    img: "/hero-flower.jpg",
    featured: true,
  },
  {
    label: "Design",
    q: "Design",
    desc: "Typography, editorial systems and visual craft.",
    img: "/hero-staircase.jpg",
  },
  {
    label: "Technology",
    q: "Technology",
    desc: "Tools, hardware and ideas shaping the modern web.",
    img: "/topic-tech.jpg",
  },
  {
    label: "Web Development",
    q: "Web",
    desc: "React, Node, APIs and lessons from shipping real apps.",
    img: "/topic-webdev.jpg",
  },
  {
    label: "Lifestyle",
    q: "Lifestyle",
    desc: "Calm spaces, creative routines and favorite rituals.",
    img: "/hero-cafe.jpg",
  },
  {
    label: "Creativity",
    q: "Creative",
    desc: "Sketchbooks, ceramics, writing and side projects.",
    img: "/hero-ceramics.jpg",
  },
  {
    label: "Education",
    q: "Education",
    desc: "Shared notes, PDF slide decks and open learning.",
    img: "/huddle-portrait.jpg",
  },
  {
    label: "Gaming",
    q: "Gaming",
    desc: "Worlds, mechanics and late-night community threads.",
    img: "/auth-signup.jpg",
  },
];

const OWNERSHIP_ITEMS = [
  {
    id: "auth",
    label: "Authentication",
    icon: ShieldCheck,
    title: "Session-backed authentication",
    desc: "Passwords are hashed with bcrypt, and logins issue HttpOnly JWT cookies with session versioning so password changes immediately revoke older sessions.",
    badge: "Implemented in auth.js",
    summary: "POST /api/auth/login · 7-day HttpOnly cookie",
  },
  {
    id: "google",
    label: "Google Sign-In",
    icon: KeyRound,
    title: "Verified Google Sign-In",
    desc: "Sign in or create an account with Google Identity Services. Tokens are verified server-side and automatically link to matching email accounts.",
    badge: "Google Identity Services",
    summary: "POST /api/auth/google · Server-verified ID token",
  },
  {
    id: "recovery",
    label: "Password Recovery",
    icon: MailCheck,
    title: "15-minute email reset links",
    desc: "Forgotten passwords generate a cryptographically random token stored only as a SHA-256 hash. Links expire in 15 minutes and work only once.",
    badge: "Brevo Email API",
    summary: "POST /api/auth/forgot-password · Single-use token",
  },
  {
    id: "chat",
    label: "Private Messaging",
    icon: Lock,
    title: "Scoped member conversations",
    desc: "Direct messages are only returned to the two participating accounts. Unauthenticated requests and third-party observers never see your chats.",
    badge: "Server-enforced access",
    summary: "GET / POST /api/chat/:username · Auth required",
  },
  {
    id: "export",
    label: "Account Data Export",
    icon: Download,
    title: "Full paginated archive download",
    desc: "Download a JSON export from Settings containing your public profile and every page of your authored posts whenever you want a local copy.",
    badge: "Available in Settings",
    summary: "Profile metadata + complete paginated post history",
  },
  {
    id: "delete",
    label: "Account Deletion",
    icon: Trash2,
    title: "Direct account removal",
    desc: "You can permanently delete your account from Settings. Confirmation clears your session and removes your profile from public endpoints.",
    badge: "Available in Settings",
    summary: "DELETE /api/users/me · Demonstration only here",
  },
];

const MINI_SLIDES = [
  { title: "Q1 Architecture Notes", sub: "Page 1 of 2 · Embedded slide preview" },
  { title: "Key System Decisions", sub: "Page 2 of 2 · Swipe or use controls" },
];

const BANNER_THEMES = [
  { id: "cobalt", label: "Cobalt", bg: "linear-gradient(125deg, #16224c, #4563ff)" },
  { id: "obsidian", label: "Obsidian", bg: "linear-gradient(125deg, #0a0c10, #232a38)" },
  { id: "slate", label: "Slate", bg: "linear-gradient(125deg, #1e293b, #475569)" },
];

function extractMedia(post) {
  if (post?.attachment?.kind === "image" && post.attachment.url) {
    return imageSrc(post.attachment.url);
  }
  if (post?.imageUrl) return imageSrc(post.imageUrl);
  return null;
}

function contentMatchedCover(post) {
  const hay = `${post?.text || ""} ${post?.attachment?.name || ""}`.toLowerCase();
  if (/(#webdev|#react|#frontend|#backend|#api|bundle|vite|javascript|typescript|css|html|code|node|performance|architecture)/.test(hay)) {
    return "/topic-webdev.jpg";
  }
  if (/(#ai|#machinelearning|transformer|attention|llm|model|neural|inference|prompt)/.test(hay)) {
    return "/topic-ai.jpg";
  }
  if (/(#design|typography|layout|interface|minimal|grid|brand|editorial)/.test(hay)) {
    return "/hero-staircase.jpg";
  }
  if (/(photo|fog|forest|fern|lake|horizon|light|monochrome|portrait|camera)/.test(hay)) {
    return "/hero-flower.jpg";
  }
  if (/(ceramic|sketch|craft|studio|art|drawing|creative)/.test(hay)) {
    return "/hero-ceramics.jpg";
  }
  if (/(coffee|cafe|morning|routine|lifestyle|space)/.test(hay)) {
    return "/hero-cafe.jpg";
  }
  return "/topic-tech.jpg";
}

function CountUp({ target }) {
  const ref = useRef(null);
  const [val, setVal] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof target !== "number") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setVal(target);
      return;
    }
    let done = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || done) return;
        done = true;
        const start = performance.now();
        const dur = 850;
        const frame = (now) => {
          const t = Math.min(1, (now - start) / dur);
          setVal(Math.round(target * (1 - Math.pow(1 - t, 3))));
          if (t < 1) requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
        io.disconnect();
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [target]);

  return <span ref={ref}>{val.toLocaleString()}</span>;
}

function Reveal({ children, className = "" }) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.1 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={`hf-reveal ${inView ? "is-in" : ""} ${className}`}>
      {children}
    </div>
  );
}

function TheaterVisual({ scene, samplePost }) {
  const [draft, setDraft] = useState(
    "Just uploaded our updated design notes — curious which layout direction feels strongest.",
  );
  const [attach, setAttach] = useState("photo");
  const [liked, setLiked] = useState(false);
  const [chatPeer, setChatPeer] = useState("maya_lin");
  const [msgInput, setMsgInput] = useState("");
  const [chatLogs, setChatLogs] = useState({
    maya_lin: [
      { from: "in", text: "Hey! Loved the notes in your latest thread." },
      { from: "out", text: "Appreciate that — glad they were helpful!" },
    ],
    arjun_dev: [
      { from: "in", text: "Are you sharing the slide deck after the review?" },
      { from: "out", text: "Yep, uploading it as a PDF post later today." },
    ],
  });
  const [profileTab, setProfileTab] = useState("posts");

  const sendDemoMessage = (e) => {
    e.preventDefault();
    const text = msgInput.trim();
    if (!text) return;
    setChatLogs((prev) => ({
      ...prev,
      [chatPeer]: [...(prev[chatPeer] || []), { from: "out", text }],
    }));
    setMsgInput("");
  };

  if (scene === 0) {
    return (
      <div className="hf-scene hf-scene-box" key="express">
        <div className="hf-person-row" style={{ marginBottom: 12 }}>
          <Avatar name="you" size={34} />
          <div className="hf-person-meta">
            <strong>@you</strong>
            <span>Interactive composer demo</span>
          </div>
          <span style={{ marginLeft: "auto", fontSize: "0.74rem", color: "var(--hf-muted)" }}>
            {draft.length} / 2000
          </span>
        </div>
        <textarea
          className="hf-pt-textarea"
          value={draft}
          onChange={(e) => setDraft(e.target.value.slice(0, 2000))}
          aria-label="Try composing a sample post"
        />
        <div className="hf-scene-bar">
          {[
            { id: "photo", label: "Photo", Icon: ImageIcon },
            { id: "video", label: "Video", Icon: Video },
            { id: "pdf", label: "PDF", Icon: FileText },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className={`hf-pt-attach-btn ${attach === id ? "is-active" : ""}`}
              onClick={() => setAttach(id)}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
          <span className="hf-scene-send">Publish</span>
        </div>
      </div>
    );
  }
  if (scene === 1) {
    const media = extractMedia(samplePost);
    const baseLikes = samplePost?.likeCount ?? 0;
    return (
      <div className="hf-scene hf-scene-box" key="discover">
        <div className="hf-person-row" style={{ marginBottom: 10 }}>
          <Avatar
            name={samplePost?.authorUsername || "creator"}
            size={36}
            src={samplePost?.authorAvatarUrl}
          />
          <div className="hf-person-meta">
            <strong>@{samplePost?.authorUsername || "huddle_member"}</strong>
            <span>{samplePost ? ago(samplePost.createdAt) : "Live feed sample"}</span>
          </div>
        </div>
        <p className="hf-node-text" style={{ marginTop: 0 }}>
          {samplePost?.text || "Explore real conversations across design, code, photography and culture."}
        </p>
        {media && (
          <img
            src={media}
            alt="Community post preview"
            className="hf-eco-img"
            style={{ height: 195, marginBottom: 0 }}
            loading="lazy"
          />
        )}
        <div className="hf-node-foot">
          <button
            type="button"
            className={`hf-pt-like-btn ${liked ? "is-liked" : ""}`}
            onClick={() => setLiked((v) => !v)}
          >
            <Heart size={14} fill={liked ? "currentColor" : "none"} />
            {baseLikes + (liked ? 1 : 0)}
          </button>
          <span><MessageCircle size={14} /> {samplePost?.commentCount ?? 0}</span>
          <span><Bookmark size={14} /> Save</span>
        </div>
      </div>
    );
  }
  if (scene === 2) {
    const activeMsgs = chatLogs[chatPeer] || [];
    return (
      <div className="hf-scene hf-chat-shell-mini" key="connect">
        <div className="hf-chat-list-mini">
          {["maya_lin", "arjun_dev"].map((peer) => (
            <button
              key={peer}
              type="button"
              className={`hf-chat-partner ${chatPeer === peer ? "is-active" : ""}`}
              style={{ border: chatPeer === peer ? "1px solid var(--hf-border)" : "1px solid transparent", background: chatPeer === peer ? "var(--hf-elevated)" : "transparent", color: "var(--hf-text)", cursor: "pointer", width: "100%", textAlign: "left" }}
              onClick={() => setChatPeer(peer)}
            >
              <Avatar name={peer} size={26} />
              <span>@{peer}</span>
            </button>
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", minHeight: 240 }}>
          <div>
            {activeMsgs.map((m, i) => (
              <div key={i} className={`hf-chat-bubble ${m.from}`}>
                {m.text}
              </div>
            ))}
          </div>
          <form onSubmit={sendDemoMessage} className="hf-pt-chat-form">
            <input
              type="text"
              className="hf-pt-chat-input"
              value={msgInput}
              onChange={(e) => setMsgInput(e.target.value)}
              placeholder={`Message @${chatPeer}…`}
              aria-label="Send sample message"
            />
            <button type="submit" className="hf-pt-chat-send" aria-label="Send">
              <Send size={14} />
            </button>
          </form>
        </div>
      </div>
    );
  }
  return (
    <div className="hf-scene hf-scene-box" key="belong">
      <div className="hf-profile-banner" style={{ height: 112 }} />
      <div className="hf-profile-mock">
        <div className="hf-profile-ring">H.</div>
        <span className="hf-scene-chip">Edit profile</span>
      </div>
      <div style={{ padding: "0 14px 4px" }}>
        <strong style={{ display: "block", fontSize: "1.08rem" }}>Your Name</strong>
        <span style={{ fontSize: "0.82rem", color: "var(--hf-muted)" }}>
          @yourhandle · Designer &amp; curious builder
        </span>
        <div className="hf-pt-profile-tabs" role="tablist" aria-label="Profile tabs preview">
          {["posts", "media", "documents"].map((t) => (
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
        <p style={{ margin: "12px 0 0", fontSize: "0.84rem", color: "var(--hf-muted)" }}>
          {profileTab === "posts"
            ? "Your latest thoughts, threads and updates appear here."
            : profileTab === "media"
              ? "All uploaded photos and videos collected in a clean visual grid."
              : "Shared PDF slide decks and downloadable files organized in one place."}
        </p>
      </div>
    </div>
  );
}

export default function Landing() {
  const { user, ready, theme, toggleTheme } = useSession();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTopic = searchParams.get("topic") || "For You";
  const [activeTab, setActiveTab] = useState(
    DISCOVERY_TABS.some((t) => t.key === initialTopic) ? initialTopic : "For You",
  );
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeNav, setActiveNav] = useState("community");
  const [showTop, setShowTop] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [stats, setStats] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [activeScene, setActiveScene] = useState(0);
  const [labMode, setLabMode] = useState("pdf");
  const [miniSlide, setMiniSlide] = useState(0);
  const [savedDemo, setSavedDemo] = useState(false);
  const [bannerTheme, setBannerTheme] = useState("cobalt");
  const [activeOwnership, setActiveOwnership] = useState("auth");

  const ecoRef = useRef(null);
  const activeBanner = BANNER_THEMES.find((b) => b.id === bannerTheme) || BANNER_THEMES[0];
  const ownership = OWNERSHIP_ITEMS.find((o) => o.id === activeOwnership) || OWNERSHIP_ITEMS[0];

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 36);
      setShowTop(y > 420);
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(1, Math.max(0, y / max)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const ids = ["community", "experience", "discover"];
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveNav(entry.target.id);
        });
      },
      { rootMargin: "-40% 0px -45% 0px", threshold: 0.01 },
    );
    ids.forEach((id) => {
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
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    let active = true;
    api
      .get("/community/stats")
      .then((res) => {
        if (active) setStats(res.data?.data || null);
      })
      .catch(() => {});

    api
      .get("/posts")
      .then((res) => {
        if (active) setPosts(Array.isArray(res.data?.data) ? res.data.data : []);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleTabChange = (key) => {
    setActiveTab(key);
    if (key === "For You") {
      searchParams.delete("topic");
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ topic: key }, { replace: true });
    }
  };

  const curated = useMemo(() => {
    const photoPost =
      posts.find((p) => extractMedia(p) && p.text) ||
      posts.find((p) => extractMedia(p)) ||
      posts[0] ||
      null;
    const editorial = posts.slice(0, 5);
    const uniqueAuthors = [];
    const seen = new Set();
    for (const p of posts) {
      if (p.authorUsername && !seen.has(p.authorUsername)) {
        seen.add(p.authorUsername);
        uniqueAuthors.push({ username: p.authorUsername, avatarUrl: p.authorAvatarUrl });
      }
      if (uniqueAuthors.length >= 6) break;
    }
    return { photoPost, editorial, uniqueAuthors };
  }, [posts]);

  const filteredPosts = useMemo(() => {
    if (activeTab === "For You") return curated.editorial;
    const key = activeTab.toLowerCase();
    const matched = posts.filter((p) => (p.text || "").toLowerCase().includes(key));
    return matched.length > 0 ? matched.slice(0, 5) : curated.editorial;
  }, [activeTab, posts, curated.editorial]);

  const handleEcoMove = (e) => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const el = ecoRef.current;
    if (!el || window.innerWidth <= 768) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 18;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 14;
    el.style.setProperty("--px", `${x.toFixed(1)}px`);
    el.style.setProperty("--py", `${y.toFixed(1)}px`);
  };

  const resetEcoMove = () => {
    const el = ecoRef.current;
    if (!el) return;
    el.style.setProperty("--px", "0px");
    el.style.setProperty("--py", "0px");
  };

  if (ready && user) {
    return <Navigate to="/feed" replace />;
  }

  const closeMenu = () => setMenuOpen(false);
  const totalInteractions = (stats?.totalLikes ?? 0) + (stats?.totalComments ?? 0);

  return (
    <div className="hf-root" id="top">
      {/* Huddle — The Architectural Header */}
      <ArchitecturalHeader />

      <main>
        {/* Project Infinity — The Living Social Canvas Hero */}
        <InfinityHero stats={stats} authors={curated.uniqueAuthors} />

        {/* Live Community Pulse */}
        {stats && (
          <section className="hf-activity" aria-label="Live community activity">
            <div className="hf-wrap hf-activity-inner">
              {curated.uniqueAuthors.length > 0 && (
                <div className="hf-avatar-stack" aria-hidden="true">
                  {curated.uniqueAuthors.map((a) => (
                    <Avatar key={a.username} name={a.username} size={32} src={a.avatarUrl} />
                  ))}
                </div>
              )}

              <div className="hf-activity-metrics">
                <div className="hf-metric">
                  <strong><CountUp target={stats.memberCount ?? 0} /></strong>
                  <span>members</span>
                </div>
                <span className="hf-metric-sep" aria-hidden="true" />
                <div className="hf-metric">
                  <strong><CountUp target={stats.totalPosts ?? 0} /></strong>
                  <span>posts shared</span>
                </div>
                <span className="hf-metric-sep" aria-hidden="true" />
                <div className="hf-metric">
                  <strong><CountUp target={totalInteractions} /></strong>
                  <span>interactions</span>
                </div>
              </div>

              <div className="hf-activity-topics">
                {["Design", "AI", "Photography"].map((topic) => (
                  <Link
                    key={topic}
                    to={`/feed?q=${encodeURIComponent(topic)}`}
                    className="hf-topic-pill"
                  >
                    #{topic}
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* 02 & 03 — The Community Editorial Spread */}
        <section className="hc-section" id="community">
          <div className="hf-wrap">
            <Reveal className="hc-head">
              <div>
                <p className="hf-eyebrow" style={{ marginBottom: 14 }}>The world inside Huddle</p>
                <h2>
                  Different perspectives.
                  <br />
                  Endless discoveries.
                </h2>
              </div>
              <div className="hc-head-right">
                <p>
                  A curated collection of ideas, photography and conversations from the
                  people who make Huddle what it is.
                </p>
                <Link
                  to={activeTab === "For You" ? "/feed" : `/feed?q=${encodeURIComponent(activeTab)}`}
                  className="hc-explore-link"
                >
                  <span>Explore the Community</span>
                  <ArrowRight size={16} />
                </Link>
              </div>
            </Reveal>

            <div className="hf-rail-wrap" role="tablist" aria-label="Filter community preview">
              {DISCOVERY_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab.key}
                  className={`hf-rail-tab ${activeTab === tab.key ? "is-active" : ""}`}
                  onClick={() => handleTabChange(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="hc-spread">
                <div className="hf-skeleton hc-lead" />
                <div className="hf-skeleton" style={{ gridColumn: "span 5", height: 460 }} />
              </div>
            ) : error ? (
              <div className="hf-empty-state">
                Could not load community posts right now. Open the feed to retry.
              </div>
            ) : filteredPosts.length === 0 ? (
              <div className="hf-empty-state">
                No public posts yet. Join Huddle and start the first conversation.
              </div>
            ) : (() => {
              const leadPost =
                filteredPosts.find((p) => extractMedia(p)) || filteredPosts[0];
              const remaining = filteredPosts.filter((p) => p._id !== leadPost?._id);
              const sidePosts = remaining.slice(0, 3);
              const trioPosts = remaining.slice(3, 6);
              const leadMedia = extractMedia(leadPost);

              return (
                <>
                  <div className="hc-spread">
                    <article
                      className="hc-lead"
                      onClick={() => navigate("/feed")}
                    >
                      <img
                        className="hc-lead-bg"
                        src={leadMedia || contentMatchedCover(leadPost)}
                        alt={`Post by @${leadPost.authorUsername}`}
                        loading="lazy"
                      />
                      <div className="hc-lead-scrim" aria-hidden="true" />
                      <div className="hc-lead-body">
                        <Link
                          to={`/u/${leadPost.authorUsername}`}
                          className="hf-person-row"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Avatar name={leadPost.authorUsername} size={36} src={leadPost.authorAvatarUrl} />
                          <div className="hf-person-meta">
                            <strong style={{ color: "#f6f7f9" }}>@{leadPost.authorUsername}</strong>
                            <span style={{ color: "rgba(246,247,249,0.75)" }}>{ago(leadPost.createdAt)}</span>
                          </div>
                        </Link>
                        {leadPost.text && (
                          <p>
                            {leadPost.text.length > 200
                              ? `${leadPost.text.slice(0, 200)}…`
                              : leadPost.text}
                          </p>
                        )}
                        <div className="hc-lead-meta">
                          <div className="hf-ed-counts">
                            <span><Heart size={14} /> {leadPost.likeCount ?? 0}</span>
                            <span><MessageCircle size={14} /> {leadPost.commentCount ?? 0}</span>
                          </div>
                        </div>
                      </div>
                    </article>

                    <div className="hc-side-list">
                      {sidePosts.map((post) => {
                        const thumb = extractMedia(post);
                        const isVideo = post?.attachment?.kind === "video";
                        const isPdf = post?.attachment?.kind === "document";
                        return (
                          <article
                            key={post._id}
                            className={`hc-side-row ${thumb ? "" : "is-text-only"}`}
                            onClick={() => navigate("/feed")}
                          >
                            <div className="hc-side-copy">
                              <Link
                                to={`/u/${post.authorUsername}`}
                                className="hf-person-row"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Avatar name={post.authorUsername} size={24} src={post.authorAvatarUrl} />
                                <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--hf-muted)" }}>
                                  @{post.authorUsername} · {ago(post.createdAt)}
                                </span>
                              </Link>
                              <p>
                                {post.text ||
                                  (isVideo
                                    ? "Shared a video clip."
                                    : isPdf
                                      ? "Shared a PDF slide deck."
                                      : "Shared a new update.")}
                              </p>
                              <div className="hc-side-foot">
                                <span><Heart size={12} /> {post.likeCount ?? 0}</span>
                                <span><MessageCircle size={12} /> {post.commentCount ?? 0}</span>
                                {isVideo && <span><Play size={12} /> Video</span>}
                                {isPdf && <span><FileText size={12} /> Slides</span>}
                              </div>
                            </div>
                            {thumb && (
                              <img
                                src={thumb}
                                alt={`Post by @${post.authorUsername}`}
                                className="hc-side-thumb"
                                loading="lazy"
                              />
                            )}
                          </article>
                        );
                      })}
                    </div>
                  </div>

                  {trioPosts.length > 0 && (
                    <div className="hc-bottom-trio">
                      {trioPosts.map((post) => (
                        <article
                          key={post._id}
                          className="hc-trio-item"
                          onClick={() => navigate("/feed")}
                        >
                          <Link
                            to={`/u/${post.authorUsername}`}
                            className="hf-person-row"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Avatar name={post.authorUsername} size={24} src={post.authorAvatarUrl} />
                            <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--hf-muted)" }}>
                              @{post.authorUsername} · {ago(post.createdAt)}
                            </span>
                          </Link>
                          <p>
                            {(post.text || "").length > 130
                              ? `${post.text.slice(0, 130)}…`
                              : post.text || "Shared media on Huddle."}
                          </p>
                          <div className="hc-side-foot">
                            <span><Heart size={12} /> {post.likeCount ?? 0}</span>
                            <span><MessageCircle size={12} /> {post.commentCount ?? 0}</span>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </section>

        {/* 04 — The Huddle Experience Studio */}
        <ExperienceStudio posts={posts} />

        {/* 05 — The Interactive Feature Lab */}
        <section className="hf-section">
          <div className="hf-wrap">
            <Reveal className="hf-sec-head">
              <p className="hf-eyebrow" style={{ marginBottom: 14 }}>Feature lab</p>
              <h2>Small details. A better social experience.</h2>
              <p>Try safe, local previews of the interactions inside Huddle.</p>
            </Reveal>

            <div className="hf-bento">
              <article className="hf-bento-tile hf-span-7">
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                  <div>
                    <h3>Rich media publishing</h3>
                    <p>Switch between supported post formats in one unified composer.</p>
                  </div>
                  <div className="hf-lab-tabs" role="tablist" aria-label="Media format demo">
                    {["text", "photo", "pdf"].map((m) => (
                      <button
                        key={m}
                        type="button"
                        role="tab"
                        aria-selected={labMode === m}
                        className={`hf-lab-tab ${labMode === m ? "is-active" : ""}`}
                        onClick={() => setLabMode(m)}
                      >
                        {m.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                {labMode === "pdf" ? (
                  <div className="hf-mini-slide">
                    <div>
                      <strong style={{ display: "block", fontSize: "0.96rem" }}>
                        {MINI_SLIDES[miniSlide].title}
                      </strong>
                      <span style={{ fontSize: "0.8rem", color: "var(--hf-muted)" }}>
                        {MINI_SLIDES[miniSlide].sub}
                      </span>
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        type="button"
                        className="hf-icon-btn"
                        aria-label="Previous sample slide"
                        onClick={() => setMiniSlide(0)}
                        disabled={miniSlide === 0}
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <button
                        type="button"
                        className="hf-icon-btn"
                        aria-label="Next sample slide"
                        onClick={() => setMiniSlide(1)}
                        disabled={miniSlide === 1}
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                ) : labMode === "photo" ? (
                  <img
                    src="/hero-ceramics.jpg"
                    alt="Sample photography post"
                    style={{ width: "100%", height: 170, objectFit: "cover", borderRadius: 12 }}
                    loading="lazy"
                  />
                ) : (
                  <div className="hf-scene-box">
                    <p style={{ margin: 0, fontSize: "0.95rem", lineHeight: 1.55 }}>
                      “Good interfaces feel quiet until the moment you need them.”
                    </p>
                  </div>
                )}
              </article>

              <article className="hf-bento-tile hf-span-5">
                <div>
                  <h3>Saved posts</h3>
                  <p>Bookmark a sample post and see it appear in your saved tray.</p>
                </div>
                <div>
                  <button
                    type="button"
                    className={`hf-bookmark-btn ${savedDemo ? "is-saved" : ""}`}
                    onClick={() => setSavedDemo((v) => !v)}
                  >
                    <Bookmark size={16} fill={savedDemo ? "currentColor" : "none"} />
                    <span>{savedDemo ? "Saved locally" : "Bookmark sample"}</span>
                  </button>
                  <div className="hf-saved-list">
                    {savedDemo
                      ? "1 saved item: Q1 Architecture Notes"
                      : "Your saved collection is empty."}
                  </div>
                </div>
              </article>

              <article className="hf-bento-tile hf-span-6">
                <div>
                  <h3>Private conversations</h3>
                  <p>Clean one-on-one message threads built directly into Huddle.</p>
                </div>
                <div className="hf-scene-box">
                  <div className="hf-chat-bubble in">Did you see the updated feed layout?</div>
                  <div className="hf-chat-bubble out" style={{ marginBottom: 0 }}>
                    Yes — much calmer to browse now.
                  </div>
                </div>
              </article>

              <article className="hf-bento-tile hf-span-6">
                <div>
                  <h3>Personalized profiles</h3>
                  <p>Preview banner tones with your avatar and bio before joining.</p>
                </div>
                <div className="hf-scene-box">
                  <div className="hf-profile-banner" style={{ background: activeBanner.bg, height: 64 }} />
                  <div className="hf-profile-mock" style={{ paddingBottom: 0 }}>
                    <div className="hf-profile-ring" style={{ width: 46, height: 46 }}>H.</div>
                    <div className="hf-swatch-row" aria-label="Banner preview swatches">
                      {BANNER_THEMES.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          className={`hf-swatch ${bannerTheme === b.id ? "is-active" : ""}`}
                          style={{ background: b.bg }}
                          aria-label={`Preview ${b.label} banner`}
                          onClick={() => setBannerTheme(b.id)}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* 06 — The Interest Atlas */}
        <section className="hf-section hf-section-elevated" id="discover">
          <div className="hf-wrap">
            <Reveal className="hf-sec-head is-wide">
              <p className="hf-eyebrow" style={{ marginBottom: 14 }}>Interest atlas</p>
              <h2>There&apos;s a world for every curiosity.</h2>
              <p>Jump straight into the conversations that match what you love.</p>
            </Reveal>

            <div className="hf-folio-grid">
              {INTEREST_ATLAS.map((item, idx) => (
                <Link
                  key={item.label}
                  to={`/feed?q=${encodeURIComponent(item.q)}`}
                  className={`hf-folio-item hf-fi-${idx + 1}`}
                >
                  <div className="hf-folio-frame">
                    <img src={item.img} alt={item.label} loading="lazy" />
                  </div>
                  <div className="hf-folio-caption">
                    <strong>{item.label}</strong>
                    <span>{item.desc}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 07 — The Manifesto Experience */}
        <section className="hf-statement">
          <div className="hf-statement-glow" aria-hidden="true" />
          <svg className="hf-orbital-svg" viewBox="0 0 860 480" aria-hidden="true">
            <ellipse cx="430" cy="240" rx="380" ry="150" />
            <ellipse cx="430" cy="240" rx="280" ry="110" transform="rotate(-10 430 240)" />
            <ellipse cx="430" cy="240" rx="190" ry="75" transform="rotate(14 430 240)" />
          </svg>
          <div className="hf-wrap hf-statement-inner">
            <Reveal>
              <h2>
                <span>The internet</span>
                <span className="is-dim">is bigger than</span>
                <span>your algorithm.</span>
              </h2>
              <p>
                Find your people. Find your perspective. Find your Huddle.
              </p>
            </Reveal>
          </div>
        </section>

        {/* 08 — The Digital Ownership Center */}
        <section className="hf-section hf-section-elevated">
          <div className="hf-wrap">
            <Reveal className="hf-sec-head">
              <p className="hf-eyebrow" style={{ marginBottom: 14 }}>Digital ownership</p>
              <h2>Your digital world belongs to you.</h2>
              <p>
                Straightforward controls that put your account, identity and information
                in your hands.
              </p>
            </Reveal>

            <div className="hf-ownership-shell">
              <div className="hf-ownership-nav" role="tablist" aria-label="Account controls">
                {OWNERSHIP_ITEMS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={activeOwnership === id}
                    className={`hf-ownership-btn ${activeOwnership === id ? "is-active" : ""}`}
                    onClick={() => setActiveOwnership(id)}
                  >
                    <Icon size={16} />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              <div className="hf-ownership-panel" key={ownership.id}>
                <span className="hf-eyebrow" style={{ marginBottom: 0 }}>{ownership.badge}</span>
                <h3>{ownership.title}</h3>
                <p>{ownership.desc}</p>
                <div className="hf-ownership-card">
                  <span>{ownership.summary}</span>
                  <Link to="/settings" style={{ color: "var(--hf-highlight)", fontWeight: 600, whiteSpace: "nowrap" }}>
                    Open settings →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 10 — The Final Connection */}
        <section className="hf-closing">
          <div className="hf-closing-orbit" aria-hidden="true" />
          <svg className="hf-orbital-svg" viewBox="0 0 860 480" aria-hidden="true">
            <ellipse cx="430" cy="240" rx="340" ry="145" />
            <ellipse cx="430" cy="240" rx="240" ry="100" transform="rotate(12 430 240)" />
          </svg>
          <div className="hf-wrap hf-closing-inner">
            {curated.uniqueAuthors.length > 0 && (
              <div className="hf-closing-avatars" aria-hidden="true">
                {curated.uniqueAuthors.map((a) => (
                  <Avatar key={a.username} name={a.username} size={42} src={a.avatarUrl} />
                ))}
              </div>
            )}
            <h2>
              Your next great
              <br />
              conversation
              <br />
              starts here.
            </h2>
            <p>Bring your ideas. Bring your curiosity. Bring yourself.</p>
            <div className="hf-hero-ctas" style={{ justifyContent: "center" }}>
              <Link to="/signup" className="hf-btn-primary hf-btn-lg">
                <span>Join Huddle</span>
                <ArrowRight size={17} />
              </Link>
              <Link to="/feed" className="hf-btn-outline">
                Explore the community
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Preserved SOTKE-style Architectural Monolith Footer */}
      <footer className="hf-footer">
        <div className="hf-wrap">
          <div className="hf-footer-top">
            <div className="hf-footer-brand">
              <div className="hf-footer-wordmark">
                Huddle<span>.</span>
              </div>
              <p>The internet, made human. A calm space for ideas, creativity and real conversations.</p>
            </div>

            <div className="hf-footer-col">
              <h4>Platform</h4>
              <ul>
                <li><a href="#discover">Discover</a></li>
                <li><a href="#experience">Experience</a></li>
                <li><Link to="/explore">Explore</Link></li>
              </ul>
            </div>

            <div className="hf-footer-col">
              <h4>Community</h4>
              <ul>
                <li><a href="#community">Showcase</a></li>
                <li><Link to="/feed">Public feed</Link></li>
                <li><Link to="/settings">Privacy &amp; Settings</Link></li>
              </ul>
            </div>

            <div className="hf-footer-col">
              <h4>Account</h4>
              <ul>
                <li><Link to="/login">Sign in</Link></li>
                <li><Link to="/signup">Join Huddle</Link></li>
                <li><Link to="/forgot-password">Forgot password</Link></li>
              </ul>
            </div>
          </div>

          <div className="hf-footer-bottom">
            <span>© {new Date().getFullYear()} Huddle. All rights reserved.</span>
            <div className="hf-footer-controls">
              <button
                type="button"
                className="hf-icon-btn"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              >
                {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
              </button>
              <button
                type="button"
                className="hf-top-btn"
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              >
                <ArrowUp size={14} />
                <span>Back to top</span>
              </button>
            </div>
          </div>

          <div className="hf-footer-mega" aria-hidden="true">
            HUDDLE<span>.</span>
          </div>
        </div>
      </footer>

      {/* Preserved Floating Back-to-Top Button */}
      <button
        type="button"
        className={`hf-floating-top ${showTop ? "is-visible" : ""}`}
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="Scroll back to top"
      >
        <ArrowUp size={18} />
      </button>
    </div>
  );
}
