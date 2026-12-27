import { MongoMemoryServer } from "mongodb-memory-server-core";
import { mkdir } from "node:fs/promises";
import path from "node:path";
const dbPath = path.resolve(".local-db");
await mkdir(dbPath, { recursive: true });
const db = await MongoMemoryServer.create({
  binary: { version: "7.0.24" },
  instance: {
    ip: "127.0.0.1",
    port: 27018,
    dbPath,
    storageEngine: "wiredTiger",
  },
});
console.log("Local MongoDB: " + db.getUri("huddle"));
for (const signal of ["SIGTERM", "SIGINT"])
  process.on(signal, async () => {
    await db.stop({ doCleanup: false });
    process.exit(0);
  });
