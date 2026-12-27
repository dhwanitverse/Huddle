import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Snackbar, Alert, ThemeProvider, createTheme, CssBaseline } from "@mui/material";
import { api, errorText } from "../services/api";

const Context = createContext(null);
export const useSession = () => useContext(Context);

export function Session({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem("huddle-theme") || "light");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("huddle-theme", theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === "light" ? "dark" : "light"));
  const notify = (message, severity = "success") => setNotice({ message, severity });

  const muiTheme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: theme,
          primary: { main: theme === "dark" ? "#559574" : "#285a49" },
          background: {
            default: theme === "dark" ? "#09090b" : "#fafafa",
            paper: theme === "dark" ? "#18181b" : "#ffffff",
          },
          text: {
            primary: theme === "dark" ? "#fafafa" : "#18181b",
            secondary: theme === "dark" ? "#a1a1aa" : "#71717a",
          },
        },
        typography: {
          fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
          button: { textTransform: "none", fontWeight: 600 },
        },
        shape: { borderRadius: 12 },
        components: {
          MuiButton: { defaultProps: { disableElevation: true } },
          MuiOutlinedInput: {
            styleOverrides: {
              root: {
                borderRadius: 10,
                backgroundColor: theme === "dark" ? "#0f0f12" : "#ffffff",
                "& .MuiOutlinedInput-notchedOutline": {
                  borderColor: theme === "dark" ? "#3f3f46" : "#e4e4e7",
                },
                "&:hover .MuiOutlinedInput-notchedOutline": {
                  borderColor: theme === "dark" ? "#559574" : "#a1a1aa",
                },
                "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                  borderColor: theme === "dark" ? "#559574" : "#285a49",
                  borderWidth: 1.5,
                },
              },
            },
          },
        },
      }),
    [theme],
  );

  useEffect(() => {
    const token = api.interceptors.response.use(
      (r) => r,
      (e) => {
        if (e.response?.status === 401) setUser(null);
        return Promise.reject(e);
      },
    );
    api
      .get("/auth/me")
      .then((r) => setUser(r.data.data))
      .catch((e) => {
        if (e.response?.status !== 401) notify(errorText(e), "error");
      })
      .finally(() => setReady(true));
    return () => api.interceptors.response.eject(token);
  }, []);

  return (
    <Context.Provider value={{ user, setUser, ready, notify, theme, toggleTheme }}>
      <ThemeProvider theme={muiTheme}>
        <CssBaseline />
        {children}
        <Snackbar
          open={!!notice}
          autoHideDuration={4500}
          onClose={() => setNotice(null)}
        >
          {notice ? (
            <Alert severity={notice.severity} variant="filled" sx={{ borderRadius: "10px" }}>
              {notice.message}
            </Alert>
          ) : undefined}
        </Snackbar>
      </ThemeProvider>
    </Context.Provider>
  );
}
