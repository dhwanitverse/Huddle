import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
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
  Cpu,
  Sparkles,
  Palette,
  Camera,
  Gamepad2,
  Code2,
  GraduationCap,
  Coffee,
  Lightbulb,
} from "lucide-react";
import { Brand, Avatar } from "../components/Identity";
import { api, ago, imageSrc } from "../services/api";
import { useSession } from "../context/Session";
import "../styles/flagship.css";

const INTERESTS = [
  { label: "Artificial Intelligence", q: "AI", icon: Sparkles },
  { label: "Technology", q: "Technology", icon: Cpu },
  { label: "Web Development", q: "Web", icon: Code2 },
  { label: "Design", q: "Design", icon: Palette },
  { label: "Photography", q: "Photography", icon: Camera },
  { label: "Gaming", q: "Gaming", icon: Gamepad2 },
  { label: "Education", q: "Education", icon: GraduationCap },
  { label: "Lifestyle", q: "Lifestyle", icon: Coffee },
  { label: "Creativity", q: "Creative", icon: Lightbulb },
];

const STORY_SCENES = [
  {
    id: "express",
    num: "SCENE 01 — EXPRESS",
    title: "Your thoughts deserve more than a character limit.",
    desc: "Rich post composer with image, video and PDF slide publishing plus emoji interactions.",
  },
  {
    id: "discover",
    num: "SCENE 02 — DISCOVER",
    title: "Find something worth your attention.",
    desc: "Move effortlessly through community discussions, interest-based content and creator discovery.",
  },
  {
    id: "connect",
    num: "SCENE 03 — CONNECT",
    title: "Turn conversations into connections.",
    desc: "Private direct messaging with focused conversation previews inside a calm two-pane workspace.",
  },
  {
    id: "belong",
    num: "SCENE 04 — BELONG",
    title: "Make the internet feel a little more like you.",
    desc: "Personalized profile with a cropped 3:1 cover banner, avatar, biography, posts and saved bookmarks.",
  },
];

const MINI_SLIDES = [
  { title: "Q1 Design Notes", sub: "Slide 1 of 2 · Swipe preview" },
  { title: "Key Takeaways", sub: "Slide 2 of 2 · Built for PDFs" },
];

function extractMedia(post) {
  if (post?.attachment?.kind === "image" && post.attachment.url) {
    return imageSrc(post.attachment.url);
  }
  if (post?.imageUrl) return imageSrc(post.imageUrl);
  return null;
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

function StoryVisual({ scene, samplePost }) {
  if (scene === 0) {
    return (
      <div className="hf-scene hf-scene-box" key="express">
        <div className="hf-scene-input">
          Just shipped our new photography series — curious what everyone thinks about the warm afternoon light.
        </div>
        <div className="hf-scene-bar">
          <span className="hf-scene-chip"><ImageIcon size={14} /> Photo</span>
          <span className="hf-scene-chip"><Video size={14} /> Video</span>
          <span className="hf-scene-chip"><FileText size={14} /> PDF</span>
          <span className="hf-scene-send">Publish</span>
        </div>
      </div>
    );
  }
  if (scene === 1) {
    const media = extractMedia(samplePost);
    return (
      <div className="hf-scene hf-scene-box" key="discover">
        <div className="hf-person-row" style={{ marginBottom: 10 }}>
          <Avatar
            name={samplePost?.authorUsername || "creator"}
            size={34}
            src={samplePost?.authorAvatarUrl}
          />
          <div className="hf-person-meta">
            <strong>@{samplePost?.authorUsername || "huddle_member"}</strong>
            <span>{samplePost ? ago(samplePost.createdAt) : "Live feed preview"}</span>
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
            style={{ height: 155, marginBottom: 0 }}
            loading="lazy"
          />
        )}
        <div className="hf-node-foot">
          <span><Heart size={14} /> {samplePost?.likeCount ?? 0}</span>
          <span><MessageCircle size={14} /> {samplePost?.commentCount ?? 0}</span>
          <span><Bookmark size={14} /> Save</span>
        </div>
      </div>
    );
  }
  if (scene === 2) {
    return (
      <div className="hf-scene hf-scene-box" key="connect">
        <div className="hf-chat-bubble in">Hey! Loved the notes in your latest thread.</div>
        <div className="hf-chat-bubble out">Appreciate that — glad they were helpful!</div>
        <div className="hf-chat-bubble in">Are you posting the full slide deck next week?</div>
      </div>
    );
  }
  return (
    <div className="hf-scene hf-scene-box" key="identity">
      <div className="hf-profile-banner" />
      <div className="hf-profile-mock">
        <div className="hf-profile-ring">H.</div>
        <span className="hf-scene-chip">Edit profile</span>
      </div>
      <div style={{ padding: "0 14px 8px" }}>
        <strong style={{ display: "block", fontSize: "0.98rem" }}>Your Name</strong>
        <span style={{ fontSize: "0.8rem", color: "var(--hf-muted)" }}>
          @yourhandle · Designer &amp; curious builder
        </span>
      </div>
    </div>
  );
}

export default function Landing() {
  const { user, ready, theme, toggleTheme } = useSession();

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [stats, setStats] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [activeScene, setActiveScene] = useState(0);
  const [miniSlide, setMiniSlide] = useState(0);
  const [savedDemo, setSavedDemo] = useState(false);

  const ecoRef = useRef(null);
  const stepRefs = useRef([]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.dataset.scene);
            if (!Number.isNaN(idx)) setActiveScene(idx);
          }
        });
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0.1 },
    );
    stepRefs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const curated = useMemo(() => {
    const photoPost = posts.find((p) => extractMedia(p) && p.text) || posts.find((p) => extractMedia(p)) || posts[0] || null;
    const secondary = posts.find((p) => p._id !== photoPost?._id && p.text) || null;
    const bubble = posts.find((p) => p._id !== photoPost?._id && p._id !== secondary?._id) || secondary;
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
    return { photoPost, secondary, bubble, editorial, uniqueAuthors };
  }, [posts]);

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
      {/* 03 — Floating Navigation */}
      <header className={`hf-nav-shell ${scrolled ? "is-scrolled" : ""}`}>
        <div className="hf-nav-bar">
          <Brand to="/" />

          <nav className="hf-nav-links" aria-label="Main navigation">
            <a href="#discover">Discover</a>
            <a href="#community">Community</a>
            <a href="#experience">Experience</a>
          </nav>

          <div className="hf-nav-actions">
            <button
              type="button"
              className="hf-icon-btn"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <Link to="/login" className="hf-btn-text">
              Sign in
            </Link>
            <Link to="/signup" className="hf-btn-primary">
              Join Huddle
            </Link>
            <button
              type="button"
              className="hf-icon-btn hf-mobile-btn"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        <div className={`hf-mobile-drawer ${menuOpen ? "is-open" : ""}`}>
          <a href="#discover" onClick={closeMenu}>Discover</a>
          <a href="#community" onClick={closeMenu}>Community</a>
          <a href="#experience" onClick={closeMenu}>Experience</a>
          <Link to="/feed" onClick={closeMenu}>Explore feed</Link>
          <div className="hf-mobile-drawer-cta">
            <Link to="/login" className="hf-btn-outline" onClick={closeMenu}>Sign in</Link>
            <Link to="/signup" className="hf-btn-primary" onClick={closeMenu}>Join Huddle</Link>
          </div>
        </div>
      </header>

      <main>
        {/* 04 — Cinematic Hero */}
        <section className="hf-hero">
          <div className="hf-hero-atmosphere" aria-hidden="true" />
          <div className="hf-wrap hf-hero-grid">
            <div>
              <p className="hf-eyebrow hf-stagger-1">The human side of the internet</p>
              <h1 className="hf-hero-title hf-stagger-2">
                Different minds.
                <br />
                Infinite perspectives.
                <br />
                <span className="hf-hero-accent">One Huddle.</span>
              </h1>
              <p className="hf-hero-sub hf-stagger-3">
                A new space for the things you love, the ideas you believe in, and the
                people you haven&apos;t met yet.
              </p>
              <div className="hf-hero-ctas hf-stagger-4">
                <Link to="/signup" className="hf-btn-primary hf-btn-lg">
                  <span>Find your people</span>
                  <ArrowRight size={17} />
                </Link>
                <Link to="/feed" className="hf-btn-outline">
                  Discover Huddle
                </Link>
              </div>
            </div>

            <div
              className="hf-ecosystem hf-stagger-3"
              ref={ecoRef}
              onMouseMove={handleEcoMove}
              onMouseLeave={resetEcoMove}
              aria-label="Interactive Huddle community ecosystem preview"
            >
              <svg className="hf-eco-lines" viewBox="0 0 560 480" aria-hidden="true">
                <path d="M 110 110 Q 220 140 270 210" />
                <path d="M 430 95 Q 360 155 310 215" />
                <path d="M 120 390 Q 210 340 265 290" />
              </svg>

              {curated.photoPost ? (
                <>
                  {curated.secondary && (
                    <article className="hf-eco-node hf-eco-secondary" aria-hidden="true">
                      <div className="hf-person-row">
                        <Avatar
                          name={curated.secondary.authorUsername}
                          size={28}
                          src={curated.secondary.authorAvatarUrl}
                        />
                        <div className="hf-person-meta">
                          <strong>@{curated.secondary.authorUsername}</strong>
                          <span>{ago(curated.secondary.createdAt)}</span>
                        </div>
                      </div>
                      <p className="hf-node-text">{curated.secondary.text}</p>
                    </article>
                  )}

                  <article className="hf-eco-node hf-eco-primary">
                    <div className="hf-person-row">
                      <Avatar
                        name={curated.photoPost.authorUsername}
                        size={36}
                        src={curated.photoPost.authorAvatarUrl}
                      />
                      <div className="hf-person-meta">
                        <strong>@{curated.photoPost.authorUsername}</strong>
                        <span>{ago(curated.photoPost.createdAt)}</span>
                      </div>
                    </div>
                    {curated.photoPost.text && (
                      <p className="hf-node-text">{curated.photoPost.text}</p>
                    )}
                    {extractMedia(curated.photoPost) && (
                      <img
                        src={extractMedia(curated.photoPost)}
                        alt={`Shared by @${curated.photoPost.authorUsername}`}
                        className="hf-eco-img"
                        loading="eager"
                      />
                    )}
                    <div className="hf-node-foot">
                      <span><Heart size={14} /> {curated.photoPost.likeCount ?? 0}</span>
                      <span><MessageCircle size={14} /> {curated.photoPost.commentCount ?? 0}</span>
                      <span><Bookmark size={14} /> Save</span>
                    </div>
                  </article>

                  <div className="hf-eco-node hf-eco-reaction" aria-hidden="true">
                    <Heart size={14} fill="currentColor" />
                    <span>Live community activity</span>
                  </div>

                  {curated.bubble && (
                    <div className="hf-eco-node hf-eco-bubble" aria-hidden="true">
                      <div className="hf-person-row">
                        <Avatar
                          name={curated.bubble.authorUsername}
                          size={24}
                          src={curated.bubble.authorAvatarUrl}
                        />
                        <div className="hf-person-meta">
                          <strong>@{curated.bubble.authorUsername}</strong>
                          <span>Joined the conversation</span>
                        </div>
                      </div>
                    </div>
                  )}

                  <span className="hf-eco-caption">Real public posts from Huddle</span>
                </>
              ) : (
                <div className="hf-eco-node hf-eco-primary">
                  <div className="hf-person-row">
                    <Avatar name="Huddle" size={36} />
                    <div className="hf-person-meta">
                      <strong>Huddle</strong>
                      <span>Illustrative preview</span>
                    </div>
                  </div>
                  <p className="hf-node-text">
                    Share thoughts, photography, videos and PDF slide decks in one human-centered community feed.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 05 — Community Activity Strip */}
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

        {/* 06 — Living Community Showcase */}
        <section className="hf-section" id="community">
          <div className="hf-wrap">
            <Reveal className="hf-sec-head is-wide">
              <p className="hf-eyebrow" style={{ marginBottom: 14 }}>The community is alive</p>
              <h2>See the world differently.</h2>
              <p>
                Every person brings a different perspective. Discover the stories, ideas
                and conversations that make Huddle worth exploring.
              </p>
            </Reveal>

            <div className="hf-editorial-grid">
              {loading ? (
                <>
                  <div className="hf-skeleton hf-ed-feature" />
                  <div className="hf-skeleton hf-ed-half" />
                  <div className="hf-skeleton hf-ed-half" />
                </>
              ) : error ? (
                <div className="hf-empty-state">
                  Could not load community posts right now. Open the feed to try again.
                </div>
              ) : curated.editorial.length === 0 ? (
                <div className="hf-empty-state">
                  No public posts yet. Be the first person to share something on Huddle.
                </div>
              ) : (
                curated.editorial.map((post, idx) => {
                  const media = extractMedia(post);
                  const cls =
                    idx === 0
                      ? "hf-ed-feature"
                      : idx <= 2
                        ? "hf-ed-half"
                        : "hf-ed-third";
                  return (
                    <article key={post._id} className={`hf-ed-card ${cls}`}>
                      <div>
                        <Link to={`/u/${post.authorUsername}`} className="hf-person-row" style={{ marginBottom: 12 }}>
                          <Avatar name={post.authorUsername} size={34} src={post.authorAvatarUrl} />
                          <div className="hf-person-meta">
                            <strong>@{post.authorUsername}</strong>
                            <span>{ago(post.createdAt)}</span>
                          </div>
                        </Link>
                        {post.text && (
                          <p className="hf-ed-text">
                            {post.text.length > (idx === 0 ? 220 : 140)
                              ? `${post.text.slice(0, idx === 0 ? 220 : 140)}…`
                              : post.text}
                          </p>
                        )}
                      </div>

                      {media && (
                        <img
                          src={media}
                          alt={`Post by @${post.authorUsername}`}
                          className={idx === 0 ? "hf-ed-media" : "hf-ed-media-sm"}
                          loading="lazy"
                        />
                      )}

                      <div className="hf-ed-foot">
                        <div className="hf-ed-counts">
                          <span><Heart size={14} /> {post.likeCount ?? 0}</span>
                          <span><MessageCircle size={14} /> {post.commentCount ?? 0}</span>
                        </div>
                        <Link to="/feed" style={{ color: "var(--hf-highlight)", fontWeight: 600 }}>
                          Open feed →
                        </Link>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* 07 — Immersive Product Storytelling */}
        <section className="hf-section hf-section-elevated" id="experience">
          <div className="hf-wrap">
            <Reveal className="hf-sec-head">
              <h2>Social, reimagined around you.</h2>
              <p>Every part of Huddle is crafted to feel immediate, expressive and calm.</p>
            </Reveal>

            <div className="hf-story-grid">
              <div className="hf-story-steps">
                {STORY_SCENES.map((s, idx) => (
                  <div
                    key={s.id}
                    data-scene={idx}
                    ref={(el) => {
                      stepRefs.current[idx] = el;
                    }}
                    className={`hf-story-step ${activeScene === idx ? "is-active" : ""}`}
                    onClick={() => setActiveScene(idx)}
                  >
                    <span className="hf-story-num">{s.num}</span>
                    <h3>{s.title}</h3>
                    <p>{s.desc}</p>
                  </div>
                ))}
              </div>

              <div className="hf-story-stage-wrap">
                <div className="hf-story-stage">
                  <span className="hf-story-label">
                    {activeScene === 1 && curated.photoPost
                      ? "Live feed sample"
                      : "Illustrative interface preview"}
                  </span>
                  <StoryVisual scene={activeScene} samplePost={curated.photoPost} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 08 — Editorial Feature Architecture */}
        <section className="hf-section">
          <div className="hf-wrap">
            <Reveal className="hf-sec-head">
              <h2>Everything feels more connected.</h2>
              <p>Thoughtful interactions designed for real people and everyday creativity.</p>
            </Reveal>

            <div className="hf-bento">
              <article className="hf-bento-tile hf-span-7">
                <div>
                  <h3>Rich media publishing</h3>
                  <p>Post text, photos, MP4/WebM video and swipeable PDF slide decks right in the feed.</p>
                </div>
                <div className="hf-mini-slide">
                  <div>
                    <strong style={{ display: "block", fontSize: "0.94rem" }}>
                      {MINI_SLIDES[miniSlide].title}
                    </strong>
                    <span style={{ fontSize: "0.78rem", color: "var(--hf-muted)" }}>
                      {MINI_SLIDES[miniSlide].sub}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button
                      type="button"
                      className="hf-icon-btn"
                      aria-label="Previous preview slide"
                      onClick={() => setMiniSlide(0)}
                      disabled={miniSlide === 0}
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      type="button"
                      className="hf-icon-btn"
                      aria-label="Next preview slide"
                      onClick={() => setMiniSlide(1)}
                      disabled={miniSlide === 1}
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              </article>

              <article className="hf-bento-tile hf-span-5">
                <div>
                  <h3>Saved posts</h3>
                  <p>Bookmark threads and guides you want to return to later.</p>
                </div>
                <div>
                  <button
                    type="button"
                    className={`hf-bookmark-btn ${savedDemo ? "is-saved" : ""}`}
                    onClick={() => setSavedDemo((v) => !v)}
                  >
                    <Bookmark size={16} fill={savedDemo ? "currentColor" : "none"} />
                    <span>{savedDemo ? "Saved to Bookmarks" : "Try bookmarking"}</span>
                  </button>
                </div>
              </article>

              <article className="hf-bento-tile hf-span-4">
                <div>
                  <h3>Private conversations</h3>
                  <p>Move beyond public comments with dedicated direct messaging.</p>
                </div>
                <div className="hf-chat-bubble in" style={{ marginBottom: 0 }}>
                  See you in the design thread!
                </div>
              </article>

              <article className="hf-bento-tile hf-span-8">
                <div>
                  <h3>Personalized profiles &amp; discovery</h3>
                  <p>
                    Customize your avatar, bio and cropped 3:1 banner, and explore topics that
                    spark your curiosity.
                  </p>
                </div>
                <div className="hf-activity-topics">
                  {["#Technology", "#Design", "#Photography", "#WebDev", "#AI"].map((t) => (
                    <Link
                      key={t}
                      to={`/feed?q=${encodeURIComponent(t.slice(1))}`}
                      className="hf-topic-pill"
                    >
                      {t}
                    </Link>
                  ))}
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* 09 — Discover Your Interests */}
        <section className="hf-section hf-section-elevated" id="discover">
          <div className="hf-wrap">
            <Reveal className="hf-sec-head is-wide">
              <h2>Curiosity looks good on you.</h2>
              <p>Jump straight into the topics that matter most to you.</p>
            </Reveal>

            <div className="hf-interests">
              {INTERESTS.map(({ label, q, icon: Icon }) => (
                <Link
                  key={label}
                  to={`/feed?q=${encodeURIComponent(q)}`}
                  className="hf-interest-card"
                >
                  <span className="hf-interest-left">
                    <span className="hf-interest-icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <span>{label}</span>
                  </span>
                  <ArrowRight size={16} style={{ color: "var(--hf-muted)" }} />
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 10 — Quiet Brand Statement */}
        <section className="hf-statement">
          <div className="hf-statement-glow" aria-hidden="true" />
          <div className="hf-wrap hf-statement-inner">
            <Reveal>
              <h2>
                <span>The internet is bigger</span>
                <span className="is-dim">than your algorithm.</span>
              </h2>
              <p>
                Find your people. Find your perspective. Find your Huddle.
              </p>
            </Reveal>
          </div>
        </section>

        {/* 11 — Privacy and Trust */}
        <section className="hf-section hf-section-elevated">
          <div className="hf-wrap hf-trust-grid">
            <Reveal className="hf-sec-head" style={{ marginBottom: 0 }}>
              <h2>Your world. Your rules.</h2>
              <p>
                Built with straightforward account controls and modern authentication
                — only promising what Huddle actually implements.
              </p>
            </Reveal>

            <div className="hf-trust-list">
              <div className="hf-trust-item">
                <ShieldCheck size={18} />
                <strong>Secure authentication</strong>
                <span>Hashed passwords and HttpOnly session cookies with session versioning.</span>
              </div>
              <div className="hf-trust-item">
                <KeyRound size={18} />
                <strong>Google Sign-In</strong>
                <span>One-tap sign-in verified server-side via Google Identity Services.</span>
              </div>
              <div className="hf-trust-item">
                <MailCheck size={18} />
                <strong>Email password recovery</strong>
                <span>Single-use hashed reset links expiring after 15 minutes.</span>
              </div>
              <div className="hf-trust-item">
                <Lock size={18} />
                <strong>Private messaging</strong>
                <span>Conversations are scoped strictly to participating members.</span>
              </div>
              <div className="hf-trust-item">
                <Download size={18} />
                <strong>Account data export</strong>
                <span>Download a full JSON archive of your profile and authored posts.</span>
              </div>
              <div className="hf-trust-item">
                <Trash2 size={18} />
                <strong>Account deletion controls</strong>
                <span>Delete your account anytime directly from Settings.</span>
              </div>
            </div>
          </div>
        </section>

        {/* 12 — Final Conversion Experience */}
        <section className="hf-closing">
          <div className="hf-closing-orbit" aria-hidden="true" />
          <div className="hf-wrap hf-closing-inner">
            {curated.uniqueAuthors.length > 0 && (
              <div className="hf-closing-avatars" aria-hidden="true">
                {curated.uniqueAuthors.map((a) => (
                  <Avatar key={a.username} name={a.username} size={42} src={a.avatarUrl} />
                ))}
              </div>
            )}
            <h2>
              The next great conversation
              <br />
              starts with you.
            </h2>
            <p>Bring your ideas, your curiosity and your perspective. There is a place for all of it on Huddle.</p>
            <div className="hf-hero-ctas" style={{ justifyContent: "center" }}>
              <Link to="/signup" className="hf-btn-primary hf-btn-lg">
                <span>Join Huddle — It&apos;s free</span>
                <ArrowRight size={17} />
              </Link>
              <Link to="/feed" className="hf-btn-outline">
                Explore the community
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 13 — Editorial Footer */}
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
            Huddle.
          </div>
        </div>
      </footer>
    </div>
  );
}
