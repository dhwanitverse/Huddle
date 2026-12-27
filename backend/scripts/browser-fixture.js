import { MongoMemoryServer } from "mongodb-memory-server-core";
import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Post, User } from "../src/models/index.js";
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = randomBytes(48).toString("hex");
process.env.CLIENT_URL = "http://127.0.0.1:5174";
process.env.UPLOAD_DIR = await mkdtemp(path.join(tmpdir(), "huddle-ui-"));
delete process.env.CLOUDINARY_CLOUD_NAME;
const db = await MongoMemoryServer.create({
  binary: { version: "7.0.24" },
  instance: { ip: "127.0.0.1" },
});
const uri = db.getUri("huddle_test");
const { execFileSync } = await import("node:child_process");
execFileSync(process.execPath, ["scripts/seed.js"], { env: { ...process.env, MONGODB_URI: uri } });
await mongoose.connect(uri);
await Promise.all([Post.init(), User.init()]);
const { createApp } = await import("../src/app.js");
const server = createApp().listen(4001, "127.0.0.1");
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () =>
    server.close(async () => {
      await mongoose.disconnect();
      await db.stop();
      await rm(process.env.UPLOAD_DIR, { recursive: true, force: true });
      process.exit(0);
    }),
  );
