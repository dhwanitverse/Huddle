import React, { useState } from "react";
import { Link, useNavigate, Navigate } from "react-router-dom";
import { Alert, CircularProgress } from "@mui/material";
import { Eye, EyeOff, Sun, Moon, ArrowLeft } from "lucide-react";
import { Brand } from "../components/Identity";
import GoogleSignInButton from "../components/GoogleSignInButton";
import { BRAND } from "../config/brand";
import { api, errorText } from "../services/api";
import { useSession } from "../context/Session";

export default function Login() {
  const { user, setUser, ready, notify, theme, toggleTheme } = useSession();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (ready && user) {
    return <Navigate to="/feed" replace />;
  }

  async function handleSubmit(e, credentials) {
    e.preventDefault();
    setError("");
    const login = credentials || { email: email.trim(), password };
    if (!login.email || !login.password) {
      setError("Please enter both your email and password.");
      return;
    }
    setLoading(true);
    try {
      const res = await api.post("/auth/login", login);
      setUser(res.data.data);
      notify(`Welcome back to ${BRAND.name}!`);
      navigate("/feed", { replace: true });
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
              <h1>Log in</h1>
              <p>Welcome back to {BRAND.name}&apos;s free community network.</p>
            </div>

            <GoogleSignInButton
              text="continue_with"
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
                <label htmlFor="login-email">Email address</label>
                <input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  autoComplete="email"
                  required
                />
              </div>

              <div className="auth-field">
                <label htmlFor="login-password">Password*</label>
                <div className="auth-password-wrap">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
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
                <div className="auth-forgot-row">
                  <Link to="/forgot-password" className="auth-forgot-link">
                    Forgot Password?
                  </Link>
                </div>
              </div>

              <button type="submit" className="auth-primary-cta" disabled={loading}>
                {loading ? <CircularProgress size={20} color="inherit" /> : "Sign in"}
              </button>
            </form>

            <p className="auth-switch-text">
              Don&apos;t have an account?{" "}
              <Link to="/signup">Create account</Link>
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
            <span className="auth-photo-eyebrow">Huddle Community</span>
            <h2>Pick up the conversation.</h2>
            <p className="auth-photo-sub">
              Share ideas, photos, short videos, and PDF slides in one calm, focused feed.
            </p>
            <div className="auth-photo-tags">
              <span>Photos &amp; Video</span>
              <span>PDF Slides</span>
              <span>Direct Chat</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
