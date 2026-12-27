import React, { useState } from "react";
import { Link, useNavigate, Navigate } from "react-router-dom";
import { Alert, CircularProgress } from "@mui/material";
import { Eye, EyeOff, Sun, Moon, ArrowLeft } from "lucide-react";
import { Brand } from "../components/Identity";
import GoogleSignInButton from "../components/GoogleSignInButton";
import { BRAND } from "../config/brand";
import { api, errorText } from "../services/api";
import { useSession } from "../context/Session";

export default function Signup() {
  const { user, setUser, ready, notify, theme, toggleTheme } = useSession();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (ready && user) {
    return <Navigate to="/feed" replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const cleanUsername = username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
      setError(
        "Username must be 3–24 characters using only lowercase letters, numbers, or underscores.",
      );
      return;
    }
    if (!email.trim()) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmation) {
      setError("Passwords must match.");
      return;
    }
    setLoading(true);
    try {
      await api.post("/auth/register", {
        username: cleanUsername,
        email: email.trim(),
        password,
      });
      notify("Account created. Sign in to Huddle.");
      navigate("/login", { replace: true });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-stage">
      <div className="auth-card-frame">
        {/* Left: Clean Form Panel */}
        <div className="auth-left-col">
          <div className="auth-top-bar">
            <Brand to="/" />
            <button
              type="button"
              className="auth-icon-btn"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to day mode" : "Switch to night mode"}
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>

          <div className="auth-form-inner">
            <div className="auth-heading-block">
              <h1>Create account</h1>
              <p>Join our 100% free community network.</p>
            </div>

            <GoogleSignInButton
              text="signup_with"
              disabled={loading}
              onSuccess={() => navigate("/feed", { replace: true })}
              onError={(msg) => setError(msg)}
            />

            {import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() && (
              <div className="auth-or-divider">
                <span>OR</span>
              </div>
            )}

            {error && (
              <Alert severity="error" sx={{ mb: 2, borderRadius: "10px" }}>
                {error}
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="auth-clean-form">
              <div className="auth-field">
                <label htmlFor="signup-username">Username*</label>
                <input
                  id="signup-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  autoComplete="username"
                  required
                />
              </div>

              <div className="auth-field">
                <label htmlFor="signup-email">Email address</label>
                <input
                  id="signup-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  autoComplete="email"
                  required
                />
              </div>

              <div className="auth-field">
                <label htmlFor="signup-password">Password*</label>
                <div className="auth-password-wrap">
                  <input
                    id="signup-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a password"
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="auth-eye-btn"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="confirm-password">Confirm password</label>
                <input id="confirm-password" autoComplete="new-password" type={showPassword ? "text" : "password"} required value={confirmation} onChange={e => setConfirmation(e.target.value)} />
              </div>
              <button type="submit" className="auth-primary-cta" disabled={loading}>
                {loading ? <CircularProgress size={20} color="inherit" /> : "Create account"}
              </button>
            </form>

            <p className="auth-switch-text">
              Already have an account? <Link to="/login">Log in</Link>
            </p>
          </div>

          <div className="auth-bottom-note">
            <Link to="/" className="auth-mini-back">
              <ArrowLeft size={14} />
              <span>Back to home</span>
            </Link>
          </div>
        </div>

        <aside className="auth-right-col" aria-label="Designer working on her sketchbook in a sunlit studio">
          <div className="auth-photo-scrim" />
          <div className="auth-photo-bottom">
            <span className="auth-photo-eyebrow">Join Huddle</span>
            <h2>Find your creative community.</h2>
            <p className="auth-photo-sub">
              Publish posts, follow curated topics, customize your profile, and connect directly with builders.
            </p>
            <div className="auth-photo-tags">
              <span>Free Forever</span>
              <span>21+ Topics</span>
              <span>Instant Feed</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
