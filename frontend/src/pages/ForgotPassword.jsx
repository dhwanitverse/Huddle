import React, { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Alert, CircularProgress } from "@mui/material";
import { Sun, Moon, ArrowLeft, MailCheck } from "lucide-react";
import { Brand } from "../components/Identity";
import { BRAND } from "../config/brand";
import { api, errorText } from "../services/api";
import { useSession } from "../context/Session";

export default function ForgotPassword() {
  const { user, ready, theme, toggleTheme } = useSession();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState("");

  if (ready && user) {
    return <Navigate to="/feed" replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const trimmed = email.trim();
    if (!trimmed) {
      setError("Please enter your email address.");
      return;
    }
    setLoading(true);
    try {
      const res = await api.post("/auth/forgot-password", { email: trimmed });
      setSubmitted(true);
      setMessage(
        res.data?.data?.message ||
          "If an account with that email exists, we've sent a password reset link.",
      );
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
              <h1>{submitted ? "Check your email" : "Forgot password?"}</h1>
              <p>
                {submitted
                  ? message
                  : `Enter the email associated with your ${BRAND.name} account and we'll send a reset link.`}
              </p>
            </div>

            {error && (
              <Alert severity="error" sx={{ mb: 2, borderRadius: "10px" }}>
                {error}
              </Alert>
            )}

            {submitted ? (
              <div className="auth-success-stack">
                <div className="auth-success-banner">
                  <MailCheck size={20} />
                  <span>
                    The link expires in 15 minutes and can only be used once. Check your spam folder if you don&apos;t see it right away.
                  </span>
                </div>

                <button
                  type="button"
                  className="auth-primary-cta"
                  onClick={() => {
                    setSubmitted(false);
                    setError("");
                  }}
                >
                  Send another link
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="auth-clean-form">
                <div className="auth-field">
                  <label htmlFor="forgot-email">Email address</label>
                  <input
                    id="forgot-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your registered email"
                    autoComplete="email"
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
                    "Send reset link"
                  )}
                </button>
              </form>
            )}

            <p className="auth-switch-text">
              Remembered your password? <Link to="/login">Back to sign in</Link>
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
            <span className="auth-photo-eyebrow">Account Recovery</span>
            <h2>Pick up the conversation.</h2>
            <p className="auth-photo-sub">
              Secure, single-use reset links delivered straight to your inbox — expiring in 15 minutes.
            </p>
            <div className="auth-photo-tags">
              <span>Encrypted Tokens</span>
              <span>15-Min Expiry</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
