import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  ArrowRight,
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
  Lock,
  MailCheck,
  ShieldCheck,
  Download,
  Cpu,
  Sparkles,
  Code2,
  Palette,
  Camera,
  GraduationCap,
  Coffee,
  Gamepad2,
  Lightbulb,
  MessagesSquare,
} from "lucide-react";
import { Brand, Avatar } from "../components/Identity";
import { api, ago, imageSrc } from "../services/api";
import { useSession } from "../context/Session";
import "../styles/landing.css";

const CATEGORIES = [
  { label: "Technology", query: "Technology", icon: Cpu },
  { label: "Artificial Intelligence", query: "AI", icon: Sparkles },
  { label: "Web Development", query: "Web", icon: Code2 },
  { label: "Design", query: "Design", icon: Palette },
  { label: "Photography", query: "Photography", icon: Camera },
  { label: "Education", query: "Education", icon: GraduationCap },
  { label: "Lifestyle", query: "Lifestyle", icon: Coffee },
  { label: "Gaming", query: "Gaming", icon: Gamepad2 },
  { label: "Creativity", query: "Creative", icon: Lightbulb },
  { label: "General Discussions", query: "", icon: MessagesSquare },
];

const STEPS = [
  {
    num: "01",
    title: "Create your profile",
    desc: "Express yourself and introduce yourself to the community.",
  },
  {
    num: "02",
    title: "Discover your interests",
    desc: "Explore people, conversations and content that matter to you.",
  },
  {
    num: "03",
    title: "Start connecting",
    desc: "Share your thoughts, interact with posts and build meaningful connections.",
  },
];

function extractHashtags(text = "") {
  const matches = text.match(/#[a-zA-Z0-9_]+/g) || [];
  return [...new Set(matches)].slice(0, 3);
}

function CountUp({ target }) {
  const ref = useRef(null);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof target !== "number") return;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setDisplay(target);
      return;
    }

    let started = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || started) return;
        started = true;
        const duration = 900;
        const start = performance.now();

        const tick = (now) => {
          const progress = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - progress, 3);
          setDisplay(Math.round(target * eased));
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        observer.disconnect();
      },
      { threshold: 0.3 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [target]);

  return <span ref={ref}>{display.toLocaleString()}</span>;
}

function Reveal({ children, className = "" }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`hl-reveal ${visible ? "is-visible" : ""} ${className}`}>
      {children}
    </div>
  );
}

function mediaUrlForPost(post) {
  if (post?.attachment?.kind === "image" && post.attachment.url) {
    return imageSrc(post.attachment.url);
  }
  if (post?.imageUrl) {
    return imageSrc(post.imageUrl);
  }
  return null;
}

export default function Landing() {
  const { user, ready, theme, toggleTheme } = useSession();

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [stats, setStats] = useState(null);
  const [posts, setPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsError, setPostsError] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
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
        if (!active) return;
        const rows = Array.isArray(res.data?.data) ? res.data.data : [];
        setPosts(rows);
      })
      .catch(() => {
        if (active) setPostsError(true);
      })
      .finally(() => {
        if (active) setPostsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const showcase = useMemo(() => {
    const withImage = posts.find((p) => mediaUrlForPost(p) && p.text);
    const primary = withImage || posts[0] || null;
    const secondary = posts.find((p) => p._id !== primary?._id && p.text) || null;
    const reply = posts.find((p) => p._id !== primary?._id && p._id !== secondary?._id) || secondary;
    return { primary, secondary, reply };
  }, [posts]);

  const communityPosts = useMemo(() => posts.slice(0, 6), [posts]);

  if (ready && user) {
    return <Navigate to="/feed" replace />;
  }

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="hl-page" id="top">
      {/* Sticky Navigation Bar */}
      <header className={`hl-nav ${scrolled ? "is-scrolled" : ""}`}>
        <div className="hl-nav-inner">
          <Brand to="/" />

          <nav className="hl-nav-links" aria-label="Primary navigation">
            <a href="#top">Home</a>
            <Link to="/explore">Explore</Link>
            <a href="#community">Community</a>
            <a href="#features">Features</a>
          </nav>

          <div className="hl-nav-actions">
            <button
              type="button"
              className="hl-icon-btn"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
              }
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <Link to="/login" className="hl-btn-ghost">
              Log in
            </Link>
            <Link to="/signup" className="hl-btn-primary">
              Get started
            </Link>
            <button
              type="button"
              className="hl-icon-btn hl-mobile-toggle"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        <div className={`hl-mobile-menu ${menuOpen ? "is-open" : ""}`}>
          <a href="#top" onClick={closeMenu}>Home</a>
          <Link to="/explore" onClick={closeMenu}>Explore</Link>
          <a href="#community" onClick={closeMenu}>Community</a>
          <a href="#features" onClick={closeMenu}>Features</a>
          <div className="hl-mobile-menu-actions">
            <Link to="/login" className="hl-btn-secondary" onClick={closeMenu}>
              Log in
            </Link>
            <Link to="/signup" className="hl-btn-primary" onClick={closeMenu}>
              Get started
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Full-Width Hero Section */}
        <section className="hl-hero">
          <div className="hl-hero-glow" aria-hidden="true" />
          <div className="hl-container hl-hero-grid">
            <div>
              <div className="hl-hero-label">
                <span className="hl-hero-dot" aria-hidden="true" />
                <span>A new way to connect.</span>
              </div>

              <h1 className="hl-hero-title">
                Where ideas <span>meet people.</span>
              </h1>

              <p className="hl-hero-desc">
                Discover new perspectives, share what matters, and connect with a
                community that inspires you. Your conversations, creativity and
                connections — all in one place.
              </p>

              <div className="hl-hero-ctas">
                <Link to="/signup" className="hl-btn-primary hl-btn-lg">
                  <span>Join Huddle</span>
                  <ArrowRight size={17} />
                </Link>
                <Link to="/feed" className="hl-btn-secondary hl-btn-lg">
                  Explore Community
                </Link>
              </div>
            </div>

            {/* Layered Social Product Showcase */}
            <div className="hl-showcase" aria-label="Live Huddle community previews">
              {postsLoading ? (
                <div className="hl-showcase-skeleton" aria-hidden="true">
                  <div className="hl-shimmer" style={{ width: "55%", height: 18, marginBottom: 18 }} />
                  <div className="hl-shimmer" style={{ width: "100%", height: 130, marginBottom: 14 }} />
                  <div className="hl-shimmer" style={{ width: "80%", height: 14, marginBottom: 8 }} />
                  <div className="hl-shimmer" style={{ width: "45%", height: 14 }} />
                </div>
              ) : showcase.primary ? (
                <>
                  {showcase.secondary && (
                    <article className="hl-float-card hl-showcase-back" aria-hidden="true">
                      <div className="hl-mini-head">
                        <Avatar
                          name={showcase.secondary.authorUsername}
                          size={30}
                          src={showcase.secondary.authorAvatarUrl}
                        />
                        <div className="hl-mini-meta">
                          <strong>@{showcase.secondary.authorUsername}</strong>
                          <span>{ago(showcase.secondary.createdAt)}</span>
                        </div>
                      </div>
                      <p className="hl-mini-text">
                        {showcase.secondary.text || "Shared a new update on Huddle."}
                      </p>
                      <div className="hl-mini-actions">
                        <span>
                          <Heart size={13} /> {showcase.secondary.likeCount ?? 0}
                        </span>
                        <span>
                          <MessageCircle size={13} /> {showcase.secondary.commentCount ?? 0}
                        </span>
                      </div>
                    </article>
                  )}

                  <article className="hl-float-card hl-showcase-main">
                    <div className="hl-mini-head">
                      <Avatar
                        name={showcase.primary.authorUsername}
                        size={36}
                        src={showcase.primary.authorAvatarUrl}
                      />
                      <div className="hl-mini-meta">
                        <strong>@{showcase.primary.authorUsername}</strong>
                        <span>{ago(showcase.primary.createdAt)}</span>
                      </div>
                    </div>
                    {showcase.primary.text && (
                      <p className="hl-mini-text">{showcase.primary.text}</p>
                    )}
                    {mediaUrlForPost(showcase.primary) && (
                      <img
                        src={mediaUrlForPost(showcase.primary)}
                        alt={`Post by @${showcase.primary.authorUsername}`}
                        className="hl-mini-media"
                        loading="eager"
                      />
                    )}
                    <div className="hl-mini-actions">
                      <span>
                        <Heart size={14} /> {showcase.primary.likeCount ?? 0}
                      </span>
                      <span>
                        <MessageCircle size={14} /> {showcase.primary.commentCount ?? 0}
                      </span>
                      <span>
                        <Bookmark size={14} /> Save
                      </span>
                    </div>
                  </article>

                  {showcase.reply && (
                    <div className="hl-float-card hl-showcase-reply" aria-hidden="true">
                      <div className="hl-mini-head" style={{ marginBottom: 6 }}>
                        <Avatar
                          name={showcase.reply.authorUsername}
                          size={24}
                          src={showcase.reply.authorAvatarUrl}
                        />
                        <div className="hl-mini-meta">
                          <strong>@{showcase.reply.authorUsername}</strong>
                          <span>Active in the thread</span>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <article className="hl-float-card hl-showcase-main">
                  <div className="hl-mini-head">
                    <Avatar name="Huddle" size={36} />
                    <div className="hl-mini-meta">
                      <strong>Huddle</strong>
                      <span>Live community feed</span>
                    </div>
                  </div>
                  <p className="hl-mini-text">
                    Publish text, photos, short videos, and PDF slides. Start a thread
                    and connect with thoughtful builders worldwide.
                  </p>
                  <div className="hl-mini-actions">
                    <span><ImageIcon size={14} /> Photos</span>
                    <span><Video size={14} /> Video</span>
                    <span><FileText size={14} /> Slides</span>
                  </div>
                </article>
              )}
            </div>
          </div>
        </section>

        {/* Live Community Statistics */}
        {stats && (
          <section className="hl-stats-band" aria-label="Live community statistics">
            <div className="hl-container hl-stats-row">
              <div className="hl-stat-item">
                <span className="hl-stat-value">
                  <CountUp target={stats.memberCount ?? 0} />
                </span>
                <span className="hl-stat-label">Community members</span>
              </div>
              <div className="hl-stat-item">
                <span className="hl-stat-value">
                  <CountUp target={stats.totalPosts ?? 0} />
                </span>
                <span className="hl-stat-label">Posts shared</span>
              </div>
              <div className="hl-stat-item">
                <span className="hl-stat-value">
                  <CountUp target={stats.totalComments ?? 0} />
                </span>
                <span className="hl-stat-label">Conversations through comments</span>
              </div>
              <div className="hl-stat-item">
                <span className="hl-stat-value">
                  <CountUp target={stats.totalLikes ?? 0} />
                </span>
                <span className="hl-stat-label">Likes and interactions</span>
              </div>
            </div>
          </section>
        )}

        {/* Discover the Community */}
        <section className="hl-section" id="community">
          <div className="hl-container">
            <Reveal className="hl-section-head is-center">
              <span className="hl-section-eyebrow">Community</span>
              <h2>Good conversations start here.</h2>
              <p>
                Explore what people are sharing, discussing and creating on Huddle.
              </p>
            </Reveal>

            {postsLoading ? (
              <div className="hl-masonry">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="hl-post-tile">
                    <div className="hl-shimmer" style={{ width: "45%", height: 16 }} />
                    <div className="hl-shimmer" style={{ width: "100%", height: 74 }} />
                    <div className="hl-shimmer" style={{ width: "60%", height: 14 }} />
                  </div>
                ))}
              </div>
            ) : postsError ? (
              <div className="hl-empty-box">
                Unable to load community posts right now. Visit the feed to retry.
              </div>
            ) : communityPosts.length === 0 ? (
              <div className="hl-empty-box">
                No public posts yet. Join Huddle and start the first conversation.
              </div>
            ) : (
              <div className="hl-masonry">
                {communityPosts.map((post) => {
                  const media = mediaUrlForPost(post);
                  const tags = extractHashtags(post.text);
                  return (
                    <article key={post._id} className="hl-post-tile">
                      <Link to={`/u/${post.authorUsername}`} className="hl-mini-head" style={{ marginBottom: 0 }}>
                        <Avatar
                          name={post.authorUsername}
                          size={34}
                          src={post.authorAvatarUrl}
                        />
                        <div className="hl-mini-meta">
                          <strong>@{post.authorUsername}</strong>
                          <span>{ago(post.createdAt)}</span>
                        </div>
                      </Link>

                      {post.text && (
                        <p className="hl-post-tile-text">
                          {post.text.length > 220 ? `${post.text.slice(0, 220)}…` : post.text}
                        </p>
                      )}

                      {media && (
                        <img
                          src={media}
                          alt={`Post media by @${post.authorUsername}`}
                          className="hl-post-tile-img"
                          loading="lazy"
                        />
                      )}

                      {tags.length > 0 && (
                        <div className="hl-post-tile-tags">
                          {tags.map((tag) => (
                            <Link
                              key={tag}
                              to={`/feed?q=${encodeURIComponent(tag.slice(1))}`}
                              className="hl-tag-chip"
                            >
                              {tag}
                            </Link>
                          ))}
                        </div>
                      )}

                      <div className="hl-post-tile-footer">
                        <div>
                          <span>
                            <Heart size={13} /> {post.likeCount ?? 0}
                          </span>
                          <span>
                            <MessageCircle size={13} /> {post.commentCount ?? 0}
                          </span>
                        </div>
                        <Link to="/feed" style={{ color: "var(--hl-accent)", fontWeight: 500 }}>
                          Read thread
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <div className="hl-community-cta">
              <Link to="/feed" className="hl-btn-primary hl-btn-lg">
                <span>Explore the community</span>
                <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </section>

        {/* Platform Features Bento Grid */}
        <section className="hl-section hl-section-alt" id="features">
          <div className="hl-container">
            <Reveal className="hl-section-head">
              <span className="hl-section-eyebrow">Features</span>
              <h2>Everything you need to stay connected.</h2>
              <p>
                Thoughtful tools designed to keep your conversations fast, calm and
                focused on the people behind every post.
              </p>
            </Reveal>

            <div className="hl-bento">
              <article className="hl-bento-card hl-bento-wide">
                <div className="hl-bento-copy">
                  <h3>Share your perspective</h3>
                  <p>
                    Publish text, photos, videos and PDF slide decks with instant
                    previews and clean swipeable carousels.
                  </p>
                </div>
                <div className="hl-bento-visual hl-mock-composer" aria-hidden="true">
                  <div className="hl-mock-input">What&apos;s happening in your world?</div>
                  <div className="hl-mock-pills">
                    <span className="hl-mock-pill"><ImageIcon size={13} /> Photo</span>
                    <span className="hl-mock-pill"><Video size={13} /> Video</span>
                    <span className="hl-mock-pill"><FileText size={13} /> PDF Slides</span>
                    <span className="hl-mock-publish">Post</span>
                  </div>
                </div>
              </article>

              <article className="hl-bento-card">
                <div className="hl-bento-copy">
                  <h3>Meaningful conversations</h3>
                  <p>
                    Connect with other members through private direct messaging in a
                    focused two-pane workspace.
                  </p>
                </div>
                <div className="hl-bento-visual hl-mock-chat" aria-hidden="true">
                  <div className="hl-bubble in">Loved your architecture notes!</div>
                  <div className="hl-bubble out">Thanks — happy to share the deck.</div>
                </div>
              </article>

              <article className="hl-bento-card">
                <div className="hl-bento-copy">
                  <h3>Discover something new</h3>
                  <p>
                    Explore trending topics, hashtags and community posts curated
                    around your interests.
                  </p>
                </div>
                <div className="hl-bento-visual" aria-hidden="true">
                  <div className="hl-mock-pills">
                    <span className="hl-tag-chip">#Design</span>
                    <span className="hl-tag-chip">#WebDev</span>
                    <span className="hl-tag-chip">#AI</span>
                    <span className="hl-tag-chip">#Photography</span>
                    <span className="hl-tag-chip">#Startups</span>
                  </div>
                </div>
              </article>

              <article className="hl-bento-card">
                <div className="hl-bento-copy">
                  <h3>Make it yours</h3>
                  <p>
                    Customize your profile, avatar, 3:1 cropped banner and personal
                    information anytime.
                  </p>
                </div>
                <div className="hl-bento-visual" aria-hidden="true">
                  <div className="hl-mock-banner" />
                  <div className="hl-mock-profile-row">
                    <div className="hl-mock-avatar">H.</div>
                    <div className="hl-mini-meta">
                      <strong>Your Name</strong>
                      <span>@yourhandle</span>
                    </div>
                  </div>
                </div>
              </article>

              <article className="hl-bento-card">
                <div className="hl-bento-copy">
                  <h3>Save what matters</h3>
                  <p>
                    Bookmark interesting posts, guides and discussions to revisit
                    whenever you need them.
                  </p>
                </div>
                <div className="hl-bento-visual" aria-hidden="true">
                  <div className="hl-sec-item">
                    <Bookmark size={15} />
                    <span>Saved for later</span>
                  </div>
                </div>
              </article>

              <article className="hl-bento-card hl-bento-wide">
                <div className="hl-bento-copy">
                  <h3>Privacy comes first</h3>
                  <p>
                    Protected from day one with modern authentication, encrypted token
                    flows and transparent control over your data.
                  </p>
                </div>
                <div className="hl-bento-visual hl-mock-security-grid" aria-hidden="true">
                  <div className="hl-sec-item">
                    <ShieldCheck size={15} />
                    <span>Google Sign-In &amp; HttpOnly sessions</span>
                  </div>
                  <div className="hl-sec-item">
                    <MailCheck size={15} />
                    <span>15-min email password recovery</span>
                  </div>
                  <div className="hl-sec-item">
                    <Lock size={15} />
                    <span>Private member messaging</span>
                  </div>
                  <div className="hl-sec-item">
                    <Download size={15} />
                    <span>Full account archive export</span>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* How Huddle Works */}
        <section className="hl-section">
          <div className="hl-container">
            <Reveal className="hl-section-head">
              <span className="hl-section-eyebrow">How it works</span>
              <h2>Get started in three simple steps.</h2>
            </Reveal>

            <div className="hl-steps">
              {STEPS.map((step) => (
                <article key={step.num} className="hl-step">
                  <span className="hl-step-num">{step.num}</span>
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Community Categories */}
        <section className="hl-section hl-section-alt">
          <div className="hl-container">
            <Reveal className="hl-section-head is-center">
              <span className="hl-section-eyebrow">Topics</span>
              <h2>Explore communities by interest.</h2>
              <p>Jump straight into the conversations that matter most to you.</p>
            </Reveal>

            <div className="hl-categories">
              {CATEGORIES.map(({ label, query, icon: Icon }) => (
                <Link
                  key={label}
                  to={query ? `/feed?q=${encodeURIComponent(query)}` : "/feed"}
                  className="hl-cat-tile"
                >
                  <span className="hl-cat-icon" aria-hidden="true">
                    <Icon size={16} />
                  </span>
                  <span>{label}</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Final Call to Action */}
        <section className="hl-cta-band">
          <div className="hl-cta-glow" aria-hidden="true" />
          <div className="hl-container hl-cta-inner">
            <h2>Your next great conversation starts here.</h2>
            <p>
              Join Huddle and become part of a community built around ideas,
              creativity and meaningful connections.
            </p>
            <div className="hl-cta-actions">
              <Link to="/signup" className="hl-btn-primary hl-btn-lg">
                <span>Get started for free</span>
                <ArrowRight size={17} />
              </Link>
              <Link to="/feed" className="hl-btn-secondary hl-btn-lg">
                Explore Huddle
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Professional Footer */}
      <footer className="hl-footer">
        <div className="hl-container">
          <div className="hl-footer-grid">
            <div className="hl-footer-brand">
              <Brand to="/" />
              <p>A place for ideas, conversations and connections.</p>
            </div>

            <div className="hl-footer-col">
              <h4>Platform</h4>
              <ul>
                <li><a href="#top">Home</a></li>
                <li><Link to="/explore">Explore</Link></li>
                <li><Link to="/feed">Community</Link></li>
                <li><a href="#features">Features</a></li>
              </ul>
            </div>

            <div className="hl-footer-col">
              <h4>Account</h4>
              <ul>
                <li><Link to="/login">Log in</Link></li>
                <li><Link to="/signup">Create account</Link></li>
                <li><Link to="/forgot-password">Forgot password</Link></li>
              </ul>
            </div>

            <div className="hl-footer-col">
              <h4>Resources</h4>
              <ul>
                <li><Link to="/settings">Help &amp; Settings</Link></li>
                <li><Link to="/settings">Privacy policy</Link></li>
                <li><Link to="/settings">Terms of service</Link></li>
              </ul>
            </div>
          </div>

          <div className="hl-footer-bottom">
            <span>© {new Date().getFullYear()} Huddle. All rights reserved.</span>
            <button
              type="button"
              className="hl-icon-btn"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
              }
            >
              {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
