import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Switch,
  Select,
  MenuItem,
} from "@mui/material";
import {
  Search,
  UserRound,
  Lock,
  ShieldCheck,
  Sparkles,
  MessageSquare,
  Compass,
  Bell,
  Radio,
  Trophy,
  Accessibility,
  Palette,
  Globe2,
  Database,
  Info,
  Sun,
  Moon,
  Download,
  LogOut,
  Trash2,
  KeyRound,
  ChevronRight,
  X,
} from "lucide-react";
import { Avatar } from "../components/Identity";
import { BRAND } from "../config/brand";
import { api, errorText } from "../services/api";
import { useSession } from "../context/Session";

const CATEGORIES = [
  { key: "account", label: "Account", icon: UserRound },
  { key: "security", label: "Security and access", icon: Lock },
  { key: "privacy", label: "Privacy and safety", icon: ShieldCheck },
  { key: "premium", label: "Premium", icon: Sparkles },
  { key: "chat", label: "Chat", icon: MessageSquare },
  { key: "explore", label: "Explore", icon: Compass },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "spaces", label: "Spaces", icon: Radio },
  { key: "sports", label: "Sports", icon: Trophy },
  { key: "accessibility", label: "Accessibility", icon: Accessibility },
  { key: "appearance", label: "Appearance", icon: Palette },
  { key: "languages", label: "Languages", icon: Globe2 },
  { key: "data", label: "Data usage", icon: Database },
  { key: "resources", label: "Additional resources", icon: Info },
];

function loadPrefs() {
  try {
    return JSON.parse(localStorage.getItem("huddle-prefs") || "{}");
  } catch {
    return {};
  }
}

export default function Settings() {
  const { user, setUser, notify, theme, toggleTheme } = useSession();
  const navigate = useNavigate();
  const [active, setActive] = useState("account");
  const [query, setQuery] = useState("");
  const [exporting, setExporting] = useState(false);

  // Local persisted preferences
  const [prefs, setPrefs] = useState(() => ({
    language: "English",
    dataSaver: false,
    reducedMotion: false,
    notifLikes: true,
    notifComments: true,
    chatStarters: true,
    showTrends: true,
    sportsUpdates: false,
    spacesReminders: false,
    privateDms: false,
    ...loadPrefs(),
  }));

  function updatePref(key, value) {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      localStorage.setItem("huddle-prefs", JSON.stringify(next));
      return next;
    });
    notify("Preference saved.");
  }

  // Change password dialog
  const [pwOpen, setPwOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  // Delete account dialog
  const [delOpen, setDelOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function logout() {
    try {
      await api.post("/auth/logout");
      setUser(null);
      notify("Signed out.");
      navigate("/login");
    } catch (e) {
      notify(errorText(e), "error");
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    if (newPassword.length < 8) {
      notify("New password must be at least 8 characters.", "error");
      return;
    }
    setSavingPw(true);
    try {
      await api.post("/auth/change-password", { currentPassword, newPassword });
      setPwOpen(false);
      setCurrentPassword("");
      setNewPassword("");
      notify("Password updated successfully.");
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setSavingPw(false);
    }
  }

  async function handleDeleteAccount() {
    setDeleting(true);
    try {
      await api.delete("/users/me");
      setUser(null);
      setDelOpen(false);
      notify("Your account has been deleted.");
      navigate("/");
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setDeleting(false);
    }
  }

  async function downloadArchive() {
    if (!user) {
      navigate("/login");
      return;
    }
    setExporting(true);
    try {
      const [profileRes, postsRes] = await Promise.all([
        api.get(`/users/${user.username}`),
        api.get(`/users/${user.username}/posts`),
      ]);
      const posts = [...postsRes.data.data];
      const cursors = new Set();
      let cursor = postsRes.data.nextCursor;
      while (cursor) {
        if (cursors.has(cursor)) throw new Error("Archive pagination interrupted.");
        cursors.add(cursor);
        const page = await api.get(`/users/${user.username}/posts`, { params: { cursor } });
        posts.push(...page.data.data);
        cursor = page.data.nextCursor;
      }
      const payload = {
        exportedAt: new Date().toISOString(),
        app: BRAND.name,
        profile: profileRes.data.data,
        posts,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${user.username}-huddle-data.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify("Your data archive has been downloaded.");
    } catch (e) {
      notify(errorText(e), "error");
    } finally {
      setExporting(false);
    }
  }

  const q = query.trim().toLowerCase();
  const visibleCats = CATEGORIES.filter((c) =>
    c.label.toLowerCase().includes(q),
  );
  const currentCat = CATEGORIES.find((c) => c.key === active) || CATEGORIES[0];

  return (
    <div className="tw-settings-shell">
      {/* Left pane: Search + Categories */}
      <aside className="tw-settings-nav" aria-label="Settings navigation">
        <div className="tw-settings-search-wrap">
          <div className="feed-search-wrap">
            <Search size={15} className="feed-search-icon" />
            <input
              type="text"
              className="feed-search-input tw-right-search"
              placeholder="Search settings"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search settings"
            />
          </div>
        </div>

        <nav className="tw-settings-list">
          {visibleCats.map((cat) => {
            const Icon = cat.icon;
            return (
              <button
                key={cat.key}
                type="button"
                className={`tw-settings-item ${active === cat.key ? "active" : ""}`}
                onClick={() => setActive(cat.key)}
              >
                <span className="tw-settings-item-left">
                  <Icon size={18} />
                  <span>{cat.label}</span>
                </span>
                {cat.key === "account" && user && (
                  <small className="tw-settings-handle">@{user.username}</small>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Right pane: Detail content */}
      <section className="tw-settings-detail">
        <div className="tw-settings-detail-header">
          <div style={{ width: 32 }} />
          <h1>{currentCat.label}</h1>
          <button
            type="button"
            className="tw-profile-back"
            onClick={() => navigate("/feed")}
            aria-label="Close settings"
          >
            <X size={18} />
          </button>
        </div>

        <div className="tw-settings-detail-body">
          {active === "account" && (
            <>
              <p className="tw-settings-desc">
                See information about your account, change your password, download an archive of your data, or delete your account.
              </p>

              {user ? (
                <div className="tw-settings-rows">
                  <Link to="/profile" className="tw-settings-row">
                    <div className="tw-settings-row-icon">
                      <Avatar name={user.username} size={34} src={user.avatarUrl} />
                    </div>
                    <div className="tw-settings-row-copy">
                      <strong>Account information</strong>
                      <span>
                        {user.displayName ? `${user.displayName} · ` : ""}@{user.username} · Edit profile, banner &amp; bio
                      </span>
                    </div>
                    <ChevronRight size={18} className="tw-settings-chev" />
                  </Link>

                  <button
                    type="button"
                    className="tw-settings-row"
                    onClick={() => setPwOpen(true)}
                  >
                    <div className="tw-settings-row-icon">
                      <KeyRound size={19} />
                    </div>
                    <div className="tw-settings-row-copy">
                      <strong>Change your password</strong>
                      <span>Change your password at any time.</span>
                    </div>
                    <ChevronRight size={18} className="tw-settings-chev" />
                  </button>

                  <button
                    type="button"
                    className="tw-settings-row"
                    onClick={downloadArchive}
                    disabled={exporting}
                  >
                    <div className="tw-settings-row-icon">
                      <Download size={19} />
                    </div>
                    <div className="tw-settings-row-copy">
                      <strong>{exporting ? "Preparing archive…" : "Download an archive of your data"}</strong>
                      <span>Get insights into the information stored for your account.</span>
                    </div>
                    <ChevronRight size={18} className="tw-settings-chev" />
                  </button>

                  <button
                    type="button"
                    className="tw-settings-row"
                    onClick={logout}
                  >
                    <div className="tw-settings-row-icon">
                      <LogOut size={19} />
                    </div>
                    <div className="tw-settings-row-copy">
                      <strong>Sign out</strong>
                      <span>Sign out of @{user.username} on this device.</span>
                    </div>
                    <ChevronRight size={18} className="tw-settings-chev" />
                  </button>

                  <button
                    type="button"
                    className="tw-settings-row danger"
                    onClick={() => setDelOpen(true)}
                  >
                    <div className="tw-settings-row-icon">
                      <Trash2 size={19} />
                    </div>
                    <div className="tw-settings-row-copy">
                      <strong>Delete your account</strong>
                      <span>Permanently remove your account and all your posts.</span>
                    </div>
                    <ChevronRight size={18} className="tw-settings-chev" />
                  </button>
                </div>
              ) : (
                <div className="empty-state">
                  <h3>Not signed in</h3>
                  <p>Sign in to manage your account, password, and data.</p>
                  <Link
                    to="/login"
                    className="sidebar-pill-link primary"
                    style={{ display: "inline-block", marginTop: 14, padding: "9px 22px" }}
                  >
                    Sign in
                  </Link>
                </div>
              )}
            </>
          )}

          {active === "security" && (
            <>
              <p className="tw-settings-desc">
                Manage your account&apos;s security and keep track of your active session.
              </p>
              <div className="tw-settings-rows">
                <div className="tw-settings-row static">
                  <div className="tw-settings-row-icon">
                    <Lock size={19} />
                  </div>
                  <div className="tw-settings-row-copy">
                    <strong>Active session</strong>
                    <span>Signed in using a secure HTTP-only JWT cookie (HS256, 7-day expiry).</span>
                  </div>
                </div>
                {user && (
                  <button
                    type="button"
                    className="tw-settings-row"
                    onClick={() => setPwOpen(true)}
                  >
                    <div className="tw-settings-row-icon">
                      <KeyRound size={19} />
                    </div>
                    <div className="tw-settings-row-copy">
                      <strong>Password protection</strong>
                      <span>Update your bcrypt-hashed password.</span>
                    </div>
                    <ChevronRight size={18} className="tw-settings-chev" />
                  </button>
                )}
              </div>
            </>
          )}

          {active === "privacy" && (
            <>
              <p className="tw-settings-desc">
                Manage what information you see and share on {BRAND.name}.
              </p>
              <div className="tw-settings-rows">
                <div className="tw-settings-row static">
                  <div className="tw-settings-row-icon">
                    <ShieldCheck size={19} />
                  </div>
                  <div className="tw-settings-row-copy">
                    <strong>Zero third-party trackers</strong>
                    <span>{BRAND.name} does not use ad pixels or sell your activity data.</span>
                  </div>
                </div>
                <div className="tw-settings-row static">
                  <div className="tw-settings-row-icon">
                    <MessageSquare size={19} />
                  </div>
                  <div className="tw-settings-row-copy">
                    <strong>Private direct messages</strong>
                    <span>Limit who can start new chats with you.</span>
                  </div>
                  <Switch
                    checked={Boolean(prefs.privateDms)}
                    onChange={(e) => updatePref("privateDms", e.target.checked)}
                  />
                </div>
              </div>
            </>
          )}

          {active === "premium" && (
            <>
              <p className="tw-settings-desc">
                Everything on {BRAND.name} is completely free for all community members.
              </p>
              <div className="sidebar-card">
                <div className="sidebar-card-header">
                  <Sparkles size={18} color="var(--accent)" />
                  <h3 className="sidebar-card-title">{BRAND.name} Community — Free</h3>
                </div>
                <p className="sidebar-card-desc">
                  Verified badge, unlimited text/photo/video/PDF posts, inline document carousel, custom banner cropping, bookmarks, and direct chat are all included at no cost.
                </p>
                <Link
                  to="/profile"
                  className="sidebar-pill-link primary"
                  style={{ display: "inline-block", padding: "8px 18px" }}
                >
                  Customize your profile
                </Link>
              </div>
            </>
          )}

          {active === "chat" && (
            <>
              <p className="tw-settings-desc">
                Manage your direct messaging experience on {BRAND.name}.
              </p>
              <div className="tw-settings-rows">
                <div className="tw-settings-row static">
                  <div className="tw-settings-row-icon">
                    <MessageSquare size={19} />
                  </div>
                  <div className="tw-settings-row-copy">
                    <strong>Quick-reply starter pills</strong>
                    <span>Show "Say hi / Hey! / What&apos;s up?" buttons in new chats.</span>
                  </div>
                  <Switch
                    checked={Boolean(prefs.chatStarters)}
                    onChange={(e) => updatePref("chatStarters", e.target.checked)}
                  />
                </div>
                <Link to="/chat" className="tw-settings-row">
                  <div className="tw-settings-row-icon">
                    <MessageSquare size={19} />
                  </div>
                  <div className="tw-settings-row-copy">
                    <strong>Open Chat inbox</strong>
                    <span>View your active conversations and suggested members.</span>
                  </div>
                  <ChevronRight size={18} className="tw-settings-chev" />
                </Link>
              </div>
            </>
          )}

          {active === "explore" && (
            <>
              <p className="tw-settings-desc">
                Control what appears in your Explore feed and trending widgets.
              </p>
              <div className="tw-settings-rows">
                <div className="tw-settings-row static">
                  <div className="tw-settings-row-icon">
                    <Compass size={19} />
                  </div>
                  <div className="tw-settings-row-copy">
                    <strong>Show trending hashtags</strong>
                    <span>Display real-time trending topics from community posts.</span>
                  </div>
                  <Switch
                    checked={Boolean(prefs.showTrends)}
                    onChange={(e) => updatePref("showTrends", e.target.checked)}
                  />
                </div>
                <Link to="/explore" className="tw-settings-row">
                  <div className="tw-settings-row-icon">
                    <Compass size={19} />
                  </div>
                  <div className="tw-settings-row-copy">
                    <strong>Open Explore</strong>
                    <span>Browse trending tags, creators, and latest photos.</span>
                  </div>
                  <ChevronRight size={18} className="tw-settings-chev" />
                </Link>
              </div>
            </>
          )}

          {active === "notifications" && (
            <>
              <p className="tw-settings-desc">
                Select which interactions appear in your Notifications page.
              </p>
              <div className="tw-settings-rows">
                <div className="tw-settings-row static">
                  <div className="tw-settings-row-icon">
                    <Bell size={19} />
                  </div>
                  <div className="tw-settings-row-copy">
                    <strong>Likes</strong>
                    <span>Get notified when someone likes your posts.</span>
                  </div>
                  <Switch
                    checked={Boolean(prefs.notifLikes)}
                    onChange={(e) => updatePref("notifLikes", e.target.checked)}
                  />
                </div>
                <div className="tw-settings-row static">
                  <div className="tw-settings-row-icon">
                    <MessageSquare size={19} />
                  </div>
                  <div className="tw-settings-row-copy">
                    <strong>Comments</strong>
                    <span>Get notified when someone replies to your posts.</span>
                  </div>
                  <Switch
                    checked={Boolean(prefs.notifComments)}
                    onChange={(e) => updatePref("notifComments", e.target.checked)}
                  />
                </div>
                <Link to="/notifications" className="tw-settings-row">
                  <div className="tw-settings-row-icon">
                    <Bell size={19} />
                  </div>
                  <div className="tw-settings-row-copy">
                    <strong>Open Notifications</strong>
                    <span>Filter by All, Likes, and Comments.</span>
                  </div>
                  <ChevronRight size={18} className="tw-settings-chev" />
                </Link>
              </div>
            </>
          )}

          {active === "spaces" && (
            <>
              <p className="tw-settings-desc">
                Live audio rooms and community hangouts.
              </p>
              <div className="tw-settings-rows">
                <div className="tw-settings-row static">
                  <div className="tw-settings-row-icon">
                    <Radio size={19} />
                  </div>
                  <div className="tw-settings-row-copy">
                    <strong>Spaces reminders</strong>
                    <span>Notify me when live community audio spaces launch.</span>
                  </div>
                  <Switch
                    checked={Boolean(prefs.spacesReminders)}
                    onChange={(e) => updatePref("spacesReminders", e.target.checked)}
                  />
                </div>
              </div>
            </>
          )}

          {active === "sports" && (
            <>
              <p className="tw-settings-desc">
                Personalize sports topics in your feed and Explore page.
              </p>
              <div className="tw-settings-rows">
                <div className="tw-settings-row static">
                  <div className="tw-settings-row-icon">
                    <Trophy size={19} />
                  </div>
                  <div className="tw-settings-row-copy">
                    <strong>Sports highlights</strong>
                    <span>Show sports-related posts and tags when available.</span>
                  </div>
                  <Switch
                    checked={Boolean(prefs.sportsUpdates)}
                    onChange={(e) => updatePref("sportsUpdates", e.target.checked)}
                  />
                </div>
              </div>
            </>
          )}

          {active === "accessibility" && (
            <>
              <p className="tw-settings-desc">
                Manage motion and visual comfort settings on {BRAND.name}.
              </p>
              <div className="tw-settings-rows">
                <div className="tw-settings-row static">
                  <div className="tw-settings-row-icon">
                    <Accessibility size={19} />
                  </div>
                  <div className="tw-settings-row-copy">
                    <strong>Reduce motion</strong>
                    <span>Minimize animations such as heart-pop and slide transitions.</span>
                  </div>
                  <Switch
                    checked={Boolean(prefs.reducedMotion)}
                    onChange={(e) => updatePref("reducedMotion", e.target.checked)}
                  />
                </div>
              </div>
            </>
          )}

          {active === "appearance" && (
            <>
              <p className="tw-settings-desc">
                Customize how {BRAND.name} looks on your device. Your preference is saved automatically.
              </p>
              <div className="tw-settings-rows">
                <div className="tw-settings-row static">
                  <div className="tw-settings-row-icon">
                    {theme === "dark" ? <Moon size={19} /> : <Sun size={19} />}
                  </div>
                  <div className="tw-settings-row-copy">
                    <strong>Theme mode</strong>
                    <span>
                      Currently using {theme === "dark" ? "Night (dark)" : "Day (light)"} mode.
                    </span>
                  </div>
                  <div className="settings-theme-group" role="group" aria-label="Theme mode">
                    <button
                      type="button"
                      className={`settings-theme-btn ${theme === "light" ? "active" : ""}`}
                      onClick={() => theme === "dark" && toggleTheme()}
                    >
                      <Sun size={14} />
                      <span>Day</span>
                    </button>
                    <button
                      type="button"
                      className={`settings-theme-btn ${theme === "dark" ? "active" : ""}`}
                      onClick={() => theme === "light" && toggleTheme()}
                    >
                      <Moon size={14} />
                      <span>Night</span>
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {active === "languages" && (
            <>
              <p className="tw-settings-desc">
                Choose your preferred display language for {BRAND.name}.
              </p>
              <div className="tw-settings-rows">
                <div className="tw-settings-row static">
                  <div className="tw-settings-row-icon">
                    <Globe2 size={19} />
                  </div>
                  <div className="tw-settings-row-copy">
                    <strong>Display language</strong>
                    <span>Currently set to {prefs.language}.</span>
                  </div>
                  <Select
                    size="small"
                    value={prefs.language}
                    onChange={(e) => updatePref("language", e.target.value)}
                    sx={{
                      minWidth: 160,
                      borderRadius: "999px",
                      fontSize: "0.875rem",
                    }}
                    MenuProps={{
                      PaperProps: {
                        sx: {
                          mt: 0.75,
                          borderRadius: "12px",
                          backgroundColor: "var(--surface)",
                          color: "var(--text)",
                          border: "1px solid var(--border)",
                          boxShadow: "var(--shadow-md)",
                        },
                      },
                    }}
                  >
                    <MenuItem value="English">English</MenuItem>
                    <MenuItem value="Hindi">हिन्दी (Hindi)</MenuItem>
                    <MenuItem value="Spanish">Español</MenuItem>
                    <MenuItem value="French">Français</MenuItem>
                  </Select>
                </div>
              </div>
            </>
          )}

          {active === "data" && (
            <>
              <p className="tw-settings-desc">
                Limit how {BRAND.name} uses network data on your device.
              </p>
              <div className="tw-settings-rows">
                <div className="tw-settings-row static">
                  <div className="tw-settings-row-icon">
                    <Database size={19} />
                  </div>
                  <div className="tw-settings-row-copy">
                    <strong>Data saver</strong>
                    <span>Reduce automatic video preloading on slower connections.</span>
                  </div>
                  <Switch
                    checked={Boolean(prefs.dataSaver)}
                    onChange={(e) => updatePref("dataSaver", e.target.checked)}
                  />
                </div>
              </div>
            </>
          )}

          {active === "resources" && (
            <>
              <p className="tw-settings-desc">
                Information and resources about {BRAND.name}.
              </p>
              <div className="tw-settings-rows">
                <div className="tw-settings-row static">
                  <div className="tw-settings-row-icon">
                    <Info size={19} />
                  </div>
                  <div className="tw-settings-row-copy">
                    <strong>About {BRAND.name}</strong>
                    <span>{BRAND.description}</span>
                  </div>
                </div>
                <div className="tw-settings-row static">
                  <div className="tw-settings-row-icon">
                    <Database size={19} />
                  </div>
                  <div className="tw-settings-row-copy">
                    <strong>Tech stack</strong>
                    <span>React, Material UI, Node.js, Express, and MongoDB (users &amp; posts).</span>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Change Password Modal */}
      <Dialog
        open={pwOpen}
        onClose={() => !savingPw && setPwOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: "16px", backgroundColor: "var(--surface)", color: "var(--text)" } }}
      >
        <form onSubmit={handleChangePassword}>
          <DialogTitle>Change your password</DialogTitle>
          <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
            <div className="ep-field">
              <label htmlFor="cur-pw">Current password</label>
              <input
                id="cur-pw"
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div className="ep-field">
              <label htmlFor="new-pw">New password (min 8 chars)</label>
              <input
                id="new-pw"
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setPwOpen(false)} disabled={savingPw}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={savingPw}>
              {savingPw ? "Saving…" : "Update password"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      {/* Delete Account Modal */}
      <Dialog
        open={delOpen}
        onClose={() => !deleting && setDelOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: "16px", backgroundColor: "var(--surface)", color: "var(--text)" } }}
      >
        <DialogTitle>Delete your account?</DialogTitle>
        <DialogContent>
          <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.9rem" }}>
            This permanently deletes <strong>@{user?.username}</strong> and all of your posts. This action cannot be undone.
          </p>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDelOpen(false)} disabled={deleting}>
            Cancel
          </Button>
          <Button variant="contained" color="error" onClick={handleDeleteAccount} disabled={deleting}>
            {deleting ? "Deleting…" : "Delete account"}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}
