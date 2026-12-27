import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Button,
  TextField,
  IconButton,
  InputAdornment,
  Alert,
} from "@mui/material";
import { Eye, EyeOff } from "lucide-react";
import { api, errorText } from "../services/api";
import { useSession } from "../context/Session";
export default function Auth({ signup = false }) {
  const [show, setShow] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const { setUser, notify } = useSession(),
    nav = useNavigate();
  async function submit(e) {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(e.currentTarget));
    setError("");
    if (signup && values.password !== values.confirm)
      return setError("Your passwords must match.");
    setBusy(true);
    try {
      const { data } = await api.post(
        "/auth/" + (signup ? "register" : "login"),
        values,
      );
      if (signup) {
        notify("Account created. Sign in to publish your first post.");
        nav("/login");
      } else {
        setUser(data.data);
        nav("/");
      }
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="card auth">
      <h1>{signup ? "Join Huddle" : "Welcome back"}</h1>
      <p>
        {signup
          ? "Create your account to join the conversation."
          : "Sign in to your Huddle account."}
      </p>
      <form onSubmit={submit}>
        {signup && (
          <TextField
            label="Username"
            name="username"
            required
            autoComplete="username"
            helperText="3–24 letters, numbers, or underscores"
            slotProps={{ htmlInput: { pattern: "[A-Za-z0-9_]{3,24}" } }}
          />
        )}
        <TextField
          required
          type="email"
          name="email"
          label="Email address"
          autoComplete="email"
        />
        <TextField
          required
          label="Password"
          name="password"
          autoComplete={signup ? "new-password" : "current-password"}
          type={show ? "text" : "password"}
          helperText={signup ? "At least 8 characters, up to 72 bytes." : ""}
          slotProps={{
            htmlInput: { minLength: signup ? 8 : 1 },
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    aria-label={show ? "Hide password" : "Show password"}
                    onClick={() => setShow(!show)}
                  >
                    {show ? <EyeOff /> : <Eye />}
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />
        {signup && (
          <TextField
            required
            label="Confirm password"
            name="confirm"
            type={show ? "text" : "password"}
            autoComplete="new-password"
          />
        )}
        {error && <Alert severity="error">{error}</Alert>}
        <Button disabled={busy} variant="contained" type="submit">
          {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
        </Button>
      </form>
      <p>
        {signup ? "Already a member?" : "New to Huddle?"}{" "}
        <Link to={signup ? "/login" : "/signup"}>
          {signup ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </section>
  );
}
