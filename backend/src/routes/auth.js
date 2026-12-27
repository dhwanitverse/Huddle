import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { rateLimit } from "express-rate-limit";
import { User } from "../models/index.js";
import {
  cookieOptions,
  issue,
  publicUser,
  requireUser,
  fail,
} from "../middleware/session.js";
export const auth = Router();
const email = z.string().trim().toLowerCase().email().max(254);
const password = z
  .string()
  .min(8)
  .refine((s) => Buffer.byteLength(s) <= 72, "Password exceeds 72 bytes.");
const register = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,24}$/),
  email,
  password,
});
const limit = rateLimit({
  windowMs: 900000,
  limit: 50,
  message: { error: "Too many attempts. Try again later." },
});
auth.post("/register", limit, async (req, res) => {
  const data = register.parse(req.body);
  await User.create({
    username: data.username,
    email: data.email,
    passwordHash: await bcrypt.hash(data.password, 12),
  });
  res.status(201).json({ data: { registered: true } });
});
auth.post("/login", limit, async (req, res) => {
  const data = z
    .object({ email, password: z.string().min(1).max(128) })
    .parse(req.body);
  const user = await User.findOne({ email: data.email }).select(
    "+passwordHash",
  );
  if (!user || !(await bcrypt.compare(data.password, user.passwordHash)))
    throw fail(401, "Email or password is incorrect.");
  issue(res, user);
  res.json({ data: publicUser(user) });
});
auth.get("/me", requireUser, (req, res) =>
  res.json({ data: publicUser(req.user) }),
);
auth.post("/logout", (req, res) => {
  res.clearCookie("huddle", cookieOptions());
  res.json({ data: { loggedOut: true } });
});

auth.post("/change-password", requireUser, async (req, res) => {
  const schema = z.object({
    currentPassword: z.string().min(1).max(128),
    newPassword: password,
  });
  const data = schema.parse(req.body ?? {});
  const user = await User.findById(req.user._id).select("+passwordHash");
  if (!user || !(await bcrypt.compare(data.currentPassword, user.passwordHash))) {
    throw fail(401, "Current password is incorrect.");
  }
  const passwordHash = await bcrypt.hash(data.newPassword, 12);
  const updated = await User.findOneAndUpdate(
    { _id: user._id, passwordHash: user.passwordHash },
    { $set: { passwordHash }, $inc: { sessionVersion: 1 } },
    { returnDocument: "after" },
  );
  if (!updated) throw fail(409, "Your password changed during this request. Sign in again.");
  issue(res, updated);
  res.json({ data: { changed: true } });
});
