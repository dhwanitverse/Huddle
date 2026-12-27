import React, { useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { Alert, CircularProgress } from "@mui/material";
import { Eye, EyeOff, Sun, Moon, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Brand } from "../components/Identity";
import { api, errorText } from "../services/api";
import { useSession } from "../context/Session";

export default function ResetPassword() {
  const { setUser, notify, theme, toggleTheme } = useSession();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = (searchParams.get("token") || "").trim();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("Reset token is missing. Please request a new password reset link.");
      return;
    }
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await api.post("/auth/reset-password", { token, newPassword });
      setUser(null);
      setDone(true);
      notify("Password updated. You can now sign in.");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-stage">
      <div className="auth-card-frame">
        <div className="auth-left-col">
          <div className="auth-top-bar">
            <Brand to="/" />
            <button
              type="button"
              className="auth-icon-btn"
              onClick={toggleTheme}
              aria-label={
                theme === "dark"
                  ? "Switch to day mode"
                  : "Switch to night mode"
              }
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>

          <div className="auth-form-inner">
            <div className="auth-heading-block">
              <h1>{done ? "Password updated" : "Set a new password"}</h1>
              <p>
                {done
                  ? "Your password has been changed and previous sessions were signed out."
                  : "Choose a strong password with at least 8 characters."}
              </p>
            </div>

            {error && (
              <Alert severity="error" sx={{ mb: 2, borderRadius: "10px" }}>
                {error}
              </Alert>
            )}

            {done ? (
              <div className="auth-success-stack">
                <div className="auth-success-banner">
                  <CheckCircle2 size={20} />
                  <span>You&apos;re all set to sign in with your new password.</span>
                </div>
                <button
                  type="button"
                  className="auth-primary-cta"
                  onClick={() => navigate("/login", { replace: true })}
                >
                  Go to sign in
                </button>
              </div>
            ) : !token ? (
              <div className="auth-success-stack">
                <Alert severity="warning" sx={{ borderRadius: "10px" }}>
                  This password reset link is missing a token. Request a fresh link to continue.
                </Alert>
                <Link
                  to="/forgot-password"
                  className="auth-primary-cta"
                  style={{ textDecoration: "none" }}
                >
                  Request new reset link
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="auth-clean-form">
                <div className="auth-field">
                  <label htmlFor="reset-password">New password*</label>
                  <div className="auth-password-wrap">
                    <input
                      id="reset-password"
                      type={showPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      autoComplete="new-password"
                      minLength={8}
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
                  <label htmlFor="reset-confirm-password">Confirm password*</label>
                  <input
                    id="reset-confirm-password"
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="auth-primary-cta"
                  disabled={loading}
                >
                  {loading ? (
                    <CircularProgress size={20} color="inherit" />
                  ) : (
                    "Update password"
                  )}
                </button>
              </form>
            )}

            <p className="auth-switch-text">
              Need a new link? <Link to="/forgot-password">Forgot password</Link>
            </p>
          </div>

          <div className="auth-bottom-note">
            <Link to="/login" className="auth-mini-back">
              <ArrowLeft size={14} />
              <span>Back to sign in</span>
            </Link>
          </div>
        </div>

        <aside
          className="auth-right-col"
          aria-label="Designer working on her sketchbook in a sunlit studio"
        >
          <div className="auth-photo-scrim" />
          <div className="auth-photo-bottom">
            <h2>Pick up the conversation.</h2>
          </div>
        </aside>
      </div>
    </div>
  );
}
