import express from "express";
import mongoose from "mongoose";
import helmet from "helmet";
import cors from "cors";
import { ZodError } from "zod";
import multer from "multer";
import { session, fail } from "./middleware/session.js";
import { auth } from "./routes/auth.js";
import { social } from "./routes/social.js";
import { uploads, configureStorage } from "./services/images.js";
export function createApp() {
  if (!(process.env.JWT_SECRET?.length >= 32))
    throw Error("JWT_SECRET requires at least 32 characters.");
  configureStorage();
  const app = express(),
    origin = process.env.CLIENT_URL || "http://localhost:5173";
  if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
  app.use(
    helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }),
    cors({ origin, credentials: true }),
  );
  app.use(
    "/uploads",
    express.static(uploads, { immutable: true, maxAge: "7d" }),
  );
  app.get("/api/health", (req, res) => {
    const ready = mongoose.connection.readyState === 1;
    res.status(ready ? 200 : 503).json({ data: { ready } });
  });
  app.use(
    "/api",
    (req, res, next) => {
      if (
        !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
        (req.get("X-Huddle-Request") !== "1" ||
          (req.get("Origin") && req.get("Origin") !== origin))
      )
        throw fail(403, "Invalid request origin.");
      next();
    },
    express.json({ limit: "16kb" }),
    session,
  );
  app.use("/api/auth", auth);
  app.use("/api", social);
  app.use((req, res, next) => next(fail(404, "Route not found.")));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof ZodError)
      return res
        .status(422)
        .json({
          error: error.issues
            .map((i) => (i.path.join(".") || "Input") + " — " + i.message)
            .join(". "),
        });
    if (error.code === 11000)
      return res
        .status(409)
        .json({
          error:
            "This " +
            Object.keys(error.keyPattern)[0] +
            " is already registered.",
        });
    if (error instanceof multer.MulterError)
      return res.status(413).json({ error: "Choose one attachment. Photos can be up to 5 MB, videos 25 MB and documents 10 MB." });
    const status = error.status || 500;
    res
      .status(status)
      .json({
        error:
          status >= 500
            ? "Unable to complete the request."
            : error.type
              ? "Invalid request body."
              : error.message,
      });
  });
  return app;
}

