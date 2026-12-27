import "dotenv/config";
import mongoose from "mongoose";
import { createApp } from "./app.js";
import { User, Post } from "./models/index.js";
const app = createApp();
await mongoose.connect(process.env.MONGODB_URI, {
  serverSelectionTimeoutMS: 10000,
});
await Promise.all([User.init(), Post.init()]);
const server = app.listen(Number(process.env.PORT || 4000), () =>
  console.log("Huddle API listening on " + (server.address()?.port ?? process.env.PORT ?? 4000)),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () =>
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    }),
  );
