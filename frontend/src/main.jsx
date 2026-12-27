import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import { Session } from "./context/Session";
import { BRAND } from "./config/brand";
import App from "./App";
import "./styles/base.css";
import "./styles/feed.css";

document.title = BRAND.name + " · Community";
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <Session>
      <App />
    </Session>
  </BrowserRouter>,
);
