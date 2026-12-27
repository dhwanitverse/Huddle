import jwt from "jsonwebtoken";
import { User } from "../models/index.js";
export const fail = (status, message) =>
  Object.assign(Error(message), { status });
export const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.COOKIE_SAME_SITE === "none" ? "none" : "lax",
  path: "/api",
});
export async function session(req, res, next) {
  const token = req.headers.cookie?.match(/(?:^|;\s*)huddle=([^;]+)/)?.[1];
  if (token) {
    let claims;
    try {
      claims = jwt.verify(token, process.env.JWT_SECRET, {
        algorithms: ["HS256"],
        issuer: "huddle",
      });
    } catch {
      res.clearCookie("huddle", cookieOptions());
    }
    if (claims) {
      const user = await User.findById(claims.sub).select("-messages -email").lean();
      if (user && (user.sessionVersion ?? 0) === (claims.version ?? 0)) req.user = user;
      else res.clearCookie("huddle", cookieOptions());
    }
  }
  next();
}
export function requireUser(req, res, next) {
  if (!req.user) throw fail(401, "Sign in to continue.");
  next();
}
export function issue(res, user) {
  const token = jwt.sign({ version: user.sessionVersion ?? 0 }, process.env.JWT_SECRET, {
    subject: String(user._id),
    issuer: "huddle",
    expiresIn: "7d",
  });
  res.cookie("huddle", token, { ...cookieOptions(), maxAge: 7 * 86400000 });
}
export const publicUser = (user) => ({
  _id: user._id,
  username: user.username,
  displayName: user.displayName || "",
  bio: user.bio || "",
  location: user.location || "",
  website: user.website || "",
  avatarUrl: user.avatarUrl || null,
  bannerUrl: user.bannerUrl || null,
  createdAt: user.createdAt,
});
