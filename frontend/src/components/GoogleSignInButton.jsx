import React, { useEffect, useRef } from "react";
import { api, errorText } from "../services/api";
import { useSession } from "../context/Session";

const GOOGLE_SCRIPT_ID = "google-identity-services";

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
  const { setUser, theme, notify } = useSession();
  const containerRef = useRef(null);
  const callbacksRef = useRef({ onSuccess, onError });
  callbacksRef.current = { onSuccess, onError };

  useEffect(() => {
    if (!clientId || !containerRef.current) return;
    let cancelled = false;

    loadGoogleScript()
      .then((google) => {
        if (cancelled || !google?.accounts?.id || !containerRef.current) return;

        google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response) => {
            if (!response?.credential) {
              callbacksRef.current.onError?.("Google Sign-In did not return a credential.");
              return;
            }
            try {
              const res = await api.post("/auth/google", {
                credential: response.credential,
              });
              setUser(res.data.data);
              notify("Signed in with Google.");
              callbacksRef.current.onSuccess?.(res.data.data);
            } catch (err) {
              callbacksRef.current.onError?.(errorText(err));
            }
          },
        });

        containerRef.current.innerHTML = "";
        const width = Math.min(360, Math.max(240, containerRef.current.offsetWidth || 320));
        google.accounts.id.renderButton(containerRef.current, {
          type: "standard",
          theme: theme === "dark" ? "filled_black" : "outline",
          size: "large",
          text,
          shape: "pill",
          logo_alignment: "center",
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
  }, [clientId, theme, text, setUser, notify]);

  if (!clientId) return null;

  return (
    <div
      className={`auth-google-slot ${disabled ? "disabled" : ""}`}
      ref={containerRef}
      aria-label="Continue with Google"
    />
  );
}
