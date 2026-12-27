import React, { useMemo, useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { Alert, CircularProgress } from "@mui/material";
import {
  Eye,
  EyeOff,
  Sun,
  Moon,
  ArrowLeft,
  CheckCircle2,
  Check,
  Circle,
} from "lucide-react";
import { Brand } from "../components/Identity";
import { api, errorText } from "../services/api";
import { useSession } from "../context/Session";

const PASSWORD_RULES = [
  { key: "length", label: "At least 8 characters", test: (v) => v.length >= 8 },
  { key: "lower", label: "One lowercase letter", test: (v) => /[a-z]/.test(v) },
  { key: "upper", label: "One uppercase letter", test: (v) => /[A-Z]/.test(v) },
  { key: "number", label: "One number", test: (v) => /\d/.test(v) },
  {
    key: "special",
    label: "One special character",
    test: (v) => /[^A-Za-z0-9]/.test(v),
  },
];

function strengthMeta(score) {
  if (score <= 1) return { label: "Weak", level: "weak" };
  if (score <= 3) return { label: "Fair", level: "fair" };
  if (score === 4) return { label: "Good", level: "good" };
  return { label: "Strong", level: "strong" };
}

export default function ResetPassword() {
  const { setUser, notify, theme, toggleTheme } = useSession();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = (searchParams.get("token") || "").trim();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const checks = useMemo(
    () => PASSWORD_RULES.map((rule) => ({ ...rule, passed: rule.test(newPassword) })),
    [newPassword],
  );
  const score = checks.filter((c) => c.passed).length;
  const strength = strengthMeta(score);
  const isStrong = score === PASSWORD_RULES.length;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("Reset token is missing. Please request a new password reset link.");
      return;
    }
    if (!isStrong) {
      setError("Please satisfy all password strength requirements.");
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
                  : "Choose a strong password to protect your Huddle account."}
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
                      placeholder="Create a strong password"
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

                  {newPassword.length > 0 && (
                    <div className="auth-strength-box" aria-live="polite">
                      <div className="auth-strength-header">
                        <span>Password strength</span>
                        <strong className={`auth-strength-text ${strength.level}`}>
                          {strength.label}
                        </strong>
                      </div>
                      <div className="auth-strength-bar">
                        <div
                          className={`auth-strength-fill ${strength.level}`}
                          style={{ width: `${(score / PASSWORD_RULES.length) * 100}%` }}
                        />
                      </div>
                      <ul className="auth-strength-list">
                        {checks.map((item) => (
                          <li
                            key={item.key}
                            className={item.passed ? "passed" : ""}
                          >
                            {item.passed ? <Check size={13} /> : <Circle size={13} />}
                            <span>{item.label}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="auth-field">
                  <label htmlFor="reset-confirm-password">Confirm password*</label>
                  <div className="auth-password-wrap">
                    <input
                      id="reset-confirm-password"
                      type={showConfirm ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your new password"
                      autoComplete="new-password"
                      required
                    />
                    <button
                      type="button"
                      className="auth-eye-btn"
                      onClick={() => setShowConfirm((v) => !v)}
                      aria-label={
                        showConfirm ? "Hide confirm password" : "Show confirm password"
                      }
                    >
                      {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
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
            <span className="auth-photo-eyebrow">Account Security</span>
            <h2>Pick up the conversation.</h2>
            <p className="auth-photo-sub">
              Choose a strong password to keep your Huddle account and conversations protected.
            </p>
            <div className="auth-photo-tags">
              <span>Session Protection</span>
              <span>Safe &amp; Private</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
