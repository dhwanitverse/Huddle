import React, { useRef, useState } from "react";
import {
  Routes,
  Route,
  NavLink,
  useNavigate,
  useLocation,
  Navigate,
  Link,
} from "react-router-dom";
import { Drawer, IconButton } from "@mui/material";
import {
  Home,
  PanelsTopLeft,
  SquarePen,
  UserRound,
  LogOut,
  LogIn,
  Bookmark,
  Bell,
  Heart,
  MessageCircle,
  X,
  Compass,
  Settings as SettingsIcon,
  MessageSquare,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { Brand, Avatar } from "./components/Identity";
import RightSidebar from "./components/RightSidebar";
import SiteLoader from "./components/SiteLoader";
import { useSession } from "./context/Session";
import { api, ago, errorText } from "./services/api";
import Landing from "./pages/Landing";
import AuthSlide from "./pages/AuthSlide";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Feed from "./pages/Feed";
import Explore from "./pages/Explore";
import Settings from "./pages/Settings";
import Chat from "./pages/Chat";
import Notifications from "./pages/Notifications";

function AppShell({ children, onCreatePost }) {
  const { user, setUser, notify } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const isChat = location.pathname === "/chat";
  const isSettings = location.pathname === "/settings";
  const isWide = isChat || isSettings;

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(
    () => localStorage.getItem("huddle-sidebar") !== "closed",
  );

  function toggleSidebar() {
    setSidebarOpen((prev) => {
      const next = !prev;
      localStorage.setItem("huddle-sidebar", next ? "open" : "closed");
      return next;
    });
  }

  async function openNotifications() {
    if (!user) {
      navigate("/login");
      return;
    }
    setNotifOpen(true);
    setLoadingNotifs(true);
    try {
      const res = await api.get("/notifications");
      setNotifs(res.data.data);
    } catch (e) {
      notify(errorText(e), "error");
    } finally {
      setLoadingNotifs(false);
    }
  }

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

  const effectiveSidebarOpen = isChat ? false : sidebarOpen;

  return (
    <div className="app-layout">
      <header className="mobile-header">
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            type="button"
            className="attach-btn"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>
          <Brand to="/feed" />
        </div>
        <div className="mobile-header-actions" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {user && <IconButton aria-label="Sign out" onClick={logout}><LogOut size={18}/></IconButton>}
          {user && (
            <button
              type="button"
              className="attach-btn"
              onClick={openNotifications}
              aria-label="Notifications"
            >
              <Bell size={18} />
            </button>
          )}
          <Link
            to="/settings"
            className="attach-btn"
            aria-label="Settings"
          >
            <SettingsIcon size={18} />
          </Link>
          {user ? (
            <Link to="/profile" className="mobile-avatar-link" aria-label="Profile">
              <Avatar name={user.username} size={32} src={user.avatarUrl} />
            </Link>
          ) : (
            <Link to="/login" className="mobile-signin-link">
              Sign in
            </Link>
          )}
        </div>
      </header>

      <div className={`three-col-shell ${isWide ? "chat-mode" : ""} ${effectiveSidebarOpen ? "" : "sidebar-collapsed"}`}>
        <aside className={`left-sidebar ${effectiveSidebarOpen ? "" : "collapsed"}`} aria-label="Primary navigation">
          <div className="left-sidebar-top">
            <div className="left-brand-wrap">
              <Brand to="/feed" />
            </div>

            <nav className="left-nav">
              <NavLink
                to="/feed"
                className={({ isActive }) => `left-nav-item ${isActive ? "active" : ""}`}
              >
                <Home size={20} />
                <span>Home</span>
              </NavLink>

              <NavLink
                to="/explore"
                className={({ isActive }) => `left-nav-item ${isActive ? "active" : ""}`}
              >
                <Compass size={20} />
                <span>Explore</span>
              </NavLink>

              <NavLink
                to={user ? "/notifications" : "/login"}
                className={({ isActive }) =>
                  `left-nav-item ${isActive && user ? "active" : ""}`
                }
              >
                <Bell size={20} />
                <span>Notifications</span>
              </NavLink>

              <NavLink
                to={user ? "/chat" : "/login"}
                className={({ isActive }) =>
                  `left-nav-item ${isActive && user ? "active" : ""}`
                }
              >
                <MessageSquare size={20} />
                <span>Chat</span>
              </NavLink>

              <NavLink
                to={user ? "/saved" : "/login"}
                className={({ isActive }) =>
                  `left-nav-item ${isActive && user ? "active" : ""}`
                }
              >
                <Bookmark size={20} />
                <span>Bookmarks</span>
              </NavLink>

              <NavLink
                to={user ? "/my-posts" : "/login"}
                className={({ isActive }) =>
                  `left-nav-item ${isActive && user ? "active" : ""}`
                }
              >
                <PanelsTopLeft size={20} />
                <span>My posts</span>
              </NavLink>

              <NavLink
                to={user ? "/profile" : "/login"}
                className={({ isActive }) =>
                  `left-nav-item ${isActive && user ? "active" : ""}`
                }
              >
                <UserRound size={20} />
                <span>Profile</span>
              </NavLink>

              <button
                type="button"
                className="tw-sidebar-post-btn"
                onClick={() => {
                  if (!user) {
                    navigate("/login");
                    return;
                  }
                  navigate("/feed");
                  setTimeout(() => onCreatePost?.(), 60);
                }}
              >
                <SquarePen size={18} />
                <span>Post</span>
              </button>
            </nav>
          </div>

          <div className="left-sidebar-bottom">
            <NavLink
              to="/settings"
              className={({ isActive }) => `left-nav-item ${isActive ? "active" : ""}`}
            >
              <SettingsIcon size={20} />
              <span>Settings</span>
            </NavLink>
            {user ? (
              <>
                <button type="button" className="left-nav-item left-nav-btn signout-btn" onClick={logout}>
                  <LogOut size={20} />
                  <span>Sign out</span>
                </button>
                <Link to="/profile" className="tw-account-chip">
                  <Avatar name={user.username} size={36} src={user.avatarUrl} />
                  <div className="tw-account-meta">
                    <strong>{user.username}</strong>
                    <span>@{user.username}</span>
                  </div>
                </Link>
              </>
            ) : (
              <Link to="/login" className="left-nav-item">
                <LogIn size={20} />
                <span>Sign in</span>
              </Link>
            )}
          </div>
        </aside>

        <main className="center-main">{children}</main>

        {!isWide && <RightSidebar />}
      </div>

      <Drawer
        anchor="left"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        PaperProps={{
          sx: {
            width: 280,
            maxWidth: "84vw",
            backgroundColor: "var(--surface)",
            color: "var(--text)",
            borderRight: "1px solid var(--border)",
            p: 2,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          },
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
            <Brand to="/feed" />
            <IconButton size="small" onClick={() => setDrawerOpen(false)} aria-label="Close menu">
              <X size={18} />
            </IconButton>
          </div>
          <nav className="left-nav" onClick={() => setDrawerOpen(false)}>
            <NavLink to="/feed" className={({ isActive }) => `left-nav-item ${isActive ? "active" : ""}`}>
              <Home size={20} />
              <span>Home</span>
            </NavLink>
            <NavLink to="/explore" className={({ isActive }) => `left-nav-item ${isActive ? "active" : ""}`}>
              <Compass size={20} />
              <span>Explore</span>
            </NavLink>
            <NavLink to={user ? "/notifications" : "/login"} className={({ isActive }) => `left-nav-item ${isActive && user ? "active" : ""}`}>
              <Bell size={20} />
              <span>Notifications</span>
            </NavLink>
            <NavLink to={user ? "/chat" : "/login"} className={({ isActive }) => `left-nav-item ${isActive && user ? "active" : ""}`}>
              <MessageSquare size={20} />
              <span>Chat</span>
            </NavLink>
            <NavLink to={user ? "/saved" : "/login"} className={({ isActive }) => `left-nav-item ${isActive && user ? "active" : ""}`}>
              <Bookmark size={20} />
              <span>Bookmarks</span>
            </NavLink>
            <NavLink to={user ? "/my-posts" : "/login"} className={({ isActive }) => `left-nav-item ${isActive && user ? "active" : ""}`}>
              <PanelsTopLeft size={20} />
              <span>My posts</span>
            </NavLink>
            <NavLink to={user ? "/profile" : "/login"} className={({ isActive }) => `left-nav-item ${isActive && user ? "active" : ""}`}>
              <UserRound size={20} />
              <span>Profile</span>
            </NavLink>
            <NavLink to="/settings" className={({ isActive }) => `left-nav-item ${isActive ? "active" : ""}`}>
              <SettingsIcon size={20} />
              <span>Settings</span>
            </NavLink>
          </nav>
        </div>

        <div className="left-sidebar-bottom" onClick={() => setDrawerOpen(false)}>
          {user ? (
            <>
              <button type="button" className="left-nav-item left-nav-btn signout-btn" onClick={logout}>
                <LogOut size={20} />
                <span>Sign out</span>
              </button>
              <Link to="/profile" className="tw-account-chip">
                <Avatar name={user.username} size={36} src={user.avatarUrl} />
                <div className="tw-account-meta">
                  <strong>{user.username}</strong>
                  <span>@{user.username}</span>
                </div>
              </Link>
            </>
          ) : (
            <Link to="/login" className="left-nav-item">
              <LogIn size={20} />
              <span>Sign in</span>
            </Link>
          )}
        </div>
      </Drawer>

      <Drawer
        anchor="right"
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        PaperProps={{
          sx: {
            width: 340,
            maxWidth: "90vw",
            backgroundColor: "var(--surface)",
            color: "var(--text)",
            borderLeft: "1px solid var(--border)",
          },
        }}
      >
        <div className="notif-header">
          <h3>Activity</h3>
          <IconButton size="small" onClick={() => setNotifOpen(false)} aria-label="Close activity">
            <X size={18} />
          </IconButton>
        </div>
        <div className="notif-body">
          {loadingNotifs ? (
            <p className="comments-muted" style={{ padding: 20 }}>Loading activity…</p>
          ) : notifs.length === 0 ? (
            <p className="comments-muted" style={{ padding: 20 }}>
              No recent likes or comments on your posts yet.
            </p>
          ) : (
            <ul className="notif-list">
              {notifs.map((n) => (
                <li key={n.id} className="notif-item">
                  <Avatar name={n.username} size={34} />
                  <div className="notif-content">
                    <p>
                      <Link
                        to={`/u/${n.username}`}
                        className="notif-user"
                        onClick={() => setNotifOpen(false)}
                      >
                        @{n.username}
                      </Link>{" "}
                      {n.kind === "like" ? "liked" : "commented on"} your post
                    </p>
                    {n.text && <span className="notif-quote">"{n.text}"</span>}
                    <div className="notif-meta">
                      {n.kind === "like" ? <Heart size={12} /> : <MessageCircle size={12} />}
                      <span>{ago(n.createdAt)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Drawer>

      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <NavLink to="/feed" className={({ isActive }) => (isActive ? "active" : "")}>
          <Home size={20} />
          <span>Home</span>
        </NavLink>
        <NavLink to="/explore" className={({ isActive }) => (isActive ? "active" : "")}>
          <Compass size={20} />
          <span>Explore</span>
        </NavLink>
        <NavLink
          to={user ? "/saved" : "/login"}
          className={({ isActive }) => (isActive && user ? "active" : "")}
        >
          <Bookmark size={20} />
          <span>Bookmarks</span>
        </NavLink>
        <NavLink
          to={user ? "/profile" : "/login"}
          className={({ isActive }) => (isActive && user ? "active" : "")}
        >
          <UserRound size={20} />
          <span>Profile</span>
        </NavLink>
      </nav>
    </div>
  );
}

function Protected({ children }) {
  const { user, ready } = useSession();
  if (!ready) return null;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  const composerRef = useRef(null);
  const [siteReady, setSiteReady] = useState(false);
  const focusComposer = () => {
    composerRef.current?.focus();
    composerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <>
      <SiteLoader onReady={() => setSiteReady(true)} />
      <Routes>
        <Route path="/" element={<Landing loaderReady={siteReady} />} />
      <Route path="/login" element={<AuthSlide />} />
      <Route path="/signup" element={<AuthSlide />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route
        path="/feed"
        element={
          <AppShell onCreatePost={focusComposer}>
            <Feed mode="feed" composerRef={composerRef} />
          </AppShell>
        }
      />
      <Route
        path="/explore"
        element={
          <AppShell onCreatePost={focusComposer}>
            <Explore />
          </AppShell>
        }
      />
      <Route
        path="/settings"
        element={
          <AppShell onCreatePost={focusComposer}>
            <Settings />
          </AppShell>
        }
      />
      <Route
        path="/chat"
        element={
          <Protected>
            <AppShell onCreatePost={focusComposer}>
              <Chat />
            </AppShell>
          </Protected>
        }
      />
      <Route
        path="/notifications"
        element={
          <Protected>
            <AppShell onCreatePost={focusComposer}>
              <Notifications />
            </AppShell>
          </Protected>
        }
      />
      <Route
        path="/saved"
        element={
          <Protected>
            <AppShell onCreatePost={focusComposer}>
              <Feed mode="saved" />
            </AppShell>
          </Protected>
        }
      />
      <Route
        path="/my-posts"
        element={
          <Protected>
            <AppShell onCreatePost={focusComposer}>
              <Feed mode="mine" composerRef={composerRef} />
            </AppShell>
          </Protected>
        }
      />
      <Route
        path="/profile"
        element={
          <Protected>
            <AppShell onCreatePost={focusComposer}>
              <Feed mode="profile" />
            </AppShell>
          </Protected>
        }
      />
      <Route
        path="/u/:username"
        element={
          <AppShell onCreatePost={focusComposer}>
            <Feed mode="profile" />
          </AppShell>
        }
      />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
