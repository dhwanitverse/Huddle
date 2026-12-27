import React from "react";
import { Link } from "react-router-dom";
import { BRAND } from "../config/brand";
import { imageSrc } from "../services/api";

const AVATAR_COLORS = [
  "#65548d",
  "#35637c",
  "#3e725b",
  "#96602b",
  "#9b476d",
  "#76548b",
  "#38716d",
  "#90525b",
];

function colorFor(name = "u") {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export function Brand({ to = "/", size = "md" }) {
  return (
    <Link to={to} className={`brand brand-${size}`} aria-label={BRAND.name}>
      <span className="brand-wordmark">
        <span className="brand-full">{BRAND.name}</span>
        <span className="brand-short" aria-hidden="true">H</span>
        <span className="brand-dot" aria-hidden="true">.</span>
      </span>
    </Link>
  );
}

export function Avatar({ name = "?", size = 36, src }) {
  if (src) {
    return (
      <img
        src={imageSrc(src)}
        alt={`@${name}`}
        className="avatar avatar-img"
        referrerPolicy="no-referrer"
        style={{ width: size, height: size, objectFit: "cover" }}
      />
    );
  }
  const initial = (name || "?").split("_").map(part=>part[0]).slice(0,2).join("").toUpperCase();
  const bg = colorFor(name);
  return (
    <span
      className="avatar"
      style={{
        width: size,
        height: size,
        backgroundColor: bg,
        fontSize: Math.round(size * 0.42),
      }}
      aria-hidden="true"
    >
      {initial}
    </span>
  );
}
