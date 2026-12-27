import React, { useEffect, useRef, useState } from "react";
import { api, errorText } from "../services/api";
import { useSession } from "../context/Session";

const GOOGLE_SCRIPT_ID = "google-identity-services";
let initializedClientId = null;
let activeCallback = null;

function loadGoogleScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve(window.google);
      return;
    }
    const existing = document.getElementById(GOOGLE_SCRIPT_ID);
    if (existing) {
      existing.addEventListener("load", () => resolve(window.google), { once: true });
      existing.addEventListener("error", reject, { once: true });
      return;
    }
    const script = document.createElement("script");
    script.id = GOOGLE_SCRIPT_ID;
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = () => reject(new Error("Unable to load Google Sign-In."));
    document.head.appendChild(script);
  });
}

export default function GoogleSignInButton({
  text = "continue_with",
  onSuccess,
  onError,
  disabled = false,
}) {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
  const { setUser, notify, theme } = useSession();
  const btnRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const callbacksRef = useRef({ onSuccess, onError });
  callbacksRef.current = { onSuccess, onError };

  useEffect(() => {
    if (!clientId || !btnRef.current) return;
    let cancelled = false;

    loadGoogleScript()
      .then((google) => {
        if (cancelled || !google?.accounts?.id || !btnRef.current) return;

        activeCallback = async (response) => {
          if (!response?.credential) {
            callbacksRef.current.onError?.("Google Sign-In did not return a credential.");
            return;
          }
          setBusy(true);
          try {
            const res = await api.post("/auth/google", {
              credential: response.credential,
            });
            const signedIn = res.data.data;
            setUser(signedIn);
            const greetName = signedIn?.displayName?.trim() || `@${signedIn?.username}`;
            notify(`Welcome, ${greetName}!`);
            callbacksRef.current.onSuccess?.(signedIn);
          } catch (err) {
            callbacksRef.current.onError?.(errorText(err));
          } finally {
            setBusy(false);
          }
        };

        if (initializedClientId !== clientId) {
          google.accounts.id.initialize({
            client_id: clientId,
            callback: (response) => activeCallback?.(response),
          });
          initializedClientId = clientId;
        }

        btnRef.current.innerHTML = "";
        const rawWidth = Math.floor(btnRef.current.getBoundingClientRect().width);
        const width = Math.min(360, Math.max(220, rawWidth || 320));
        google.accounts.id.renderButton(btnRef.current, {
          type: "standard",
          theme: theme === "dark" ? "filled_black" : "outline",
          size: "large",
          text,
          shape: "pill",
          logo_alignment: "left",
          width,
        });
      })
      .catch(() => {
        if (!cancelled) {
          callbacksRef.current.onError?.("Could not load Google Sign-In script.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [clientId, text, theme, setUser, notify]);

  if (!clientId) return null;

  return (
    <div
      className={`auth-google-wrap auth-google-native ${disabled || busy ? "disabled" : ""}`}
    >
      <div ref={btnRef} className="auth-google-slot" />
      {busy && <div className="auth-google-busy">Signing in…</div>}
    </div>
  );
}
