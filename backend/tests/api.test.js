import { test, before, after } from "node:test";
import jwt from "jsonwebtoken";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import mongoose from "mongoose";
import request from "supertest";
import sharp from "sharp";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { Post, User } from "../src/models/index.js";
let db, app, alice, bob, dir, id;
const header = { "X-Huddle-Request": "1" };
const account = {
  username: "alice",
  email: "Alice@example.test",
  password: "testing-only-password",
};
before(async () => {
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = randomBytes(32).toString("hex");
  for (const key of [
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
  ])
    delete process.env[key];
  dir = await mkdtemp(path.join(tmpdir(), "huddle-"));
  process.env.UPLOAD_DIR = dir;
  db = await MongoMemoryServer.create({
    binary: { version: "7.0.24" },
    instance: { ip: "127.0.0.1" },
  });
  await mongoose.connect(db.getUri("huddle_test"));
  await Promise.all([User.init(), Post.init()]);
  app = (await import("../src/app.js")).createApp();
  alice = request.agent(app);
  bob = request.agent(app);
});
after(async () => {
  await mongoose.disconnect();
  await db?.stop();
  if (dir) await rm(dir, { recursive: true, force: true });
});
test("register, validate, normalize, index uniqueness and authenticate", async () => {
  await alice
    .post("/api/auth/register")
    .set(header)
    .send({ ...account, email: "bad" })
    .expect(422);
  await alice.post("/api/auth/register").set(header).send(account).expect(201);
  for (const values of [
    { ...account, username: "other" },
    { ...account, email: "other@example.test" },
  ])
    await alice.post("/api/auth/register").set(header).send(values).expect(409);
  await alice
    .post("/api/auth/login")
    .set(header)
    .send({ ...account, password: "wrong" })
    .expect(401);
  await alice
    .post("/api/auth/login")
    .set(header)
    .send({ ...account, email: "alice@example.test" })
    .expect(200);
  const me = await alice.get("/api/auth/me").expect(200);
  assert.equal(me.body.data.username, "alice");
  assert.equal(me.body.data.passwordHash, undefined);
  assert.notEqual(
    (await User.findOne().select("+passwordHash")).passwordHash,
    account.password,
  );
});
test("public reads, protected actions, origin validation, actual image decoding and all post types", async () => {
  await bob.get("/api/posts").expect(200);
  await bob.post("/api/posts").set(header).send({ text: "hello" }).expect(401);
  await alice
    .post("/api/posts")
    .set(header)
    .set("Origin", "https://other.example")
    .send({ text: "hello" })
    .expect(403);
  await alice.post("/api/posts").set(header).send({ text: "   " }).expect(422);
  await alice
    .post("/api/posts")
    .set(header)
    .attach("image", Buffer.from("invalid"), "photo.png")
    .expect(422);
  const image = await sharp({
    create: { width: 10, height: 10, channels: 3, background: "#dcbefa" },
  })
    .png()
    .toBuffer();
  for (const text of ["", "With photo"]) {
    const r = await alice
      .post("/api/posts")
      .set(header)
      .field("text", text)
      .attach("image", image, "photo.png")
      .expect(201);
    await bob
      .get(r.body.data.imageUrl)
      .expect("Content-Type", /webp/)
      .expect(200);
  }
  const p = await alice
    .post("/api/posts")
    .set(header)
    .send({ text: "Latest thought" })
    .expect(201);
  id = p.body.data._id;
  assert.equal((await bob.get("/api/posts")).body.data[0]._id, id);
});
test("concurrent likes are idempotent, comments preserve identity, profile totals and logout", async () => {
  const url = "/api/posts/" + id;
  await bob
    .put(url + "/like")
    .set(header)
    .expect(401);
  await bob
    .post(url + "/comments")
    .set(header)
    .send({ text: "hi" })
    .expect(401);
  await Promise.all(
    Array.from({ length: 6 }, () =>
      alice
        .put(url + "/like")
        .set(header)
        .expect(200),
    ),
  );
  const doc = await Post.findById(id);
  assert.equal(doc.likes.length, 1);
  assert.equal(doc.likes[0].username, "alice");
  assert.ok(doc.likes[0].userId);
  await alice
    .delete(url + "/like")
    .set(header)
    .expect(200);
  assert.equal((await bob.get(url)).body.data.likeCount, 0);
  await alice
    .post(url + "/comments")
    .set(header)
    .send({ text: "  " })
    .expect(422);
  await alice
    .post(url + "/comments")
    .set(header)
    .send({ text: "Reply" })
    .expect(201);
  assert.equal(
    (await bob.get(url + "/comments")).body.data[0].username,
    "alice",
  );
  assert.equal((await bob.get(url)).body.data.commentCount, 1);
  assert.equal((await bob.get("/api/users/alice")).body.data.postCount, 3);
});
test("cursor pagination, exactly two collections and API errors", async () => {
  for (let i = 0; i < 10; i++)
    await alice
      .post("/api/posts")
      .set(header)
      .send({ text: "Post " + i })
      .expect(201);
  const first = (await bob.get("/api/posts")).body;
  assert.equal(first.data.length, 10);
  const second = (
    await bob.get("/api/posts").query({ cursor: first.nextCursor })
  ).body;
  assert.equal(second.data.length, 3);
  assert.equal(
    new Set([...first.data, ...second.data].map((p) => p._id)).size,
    13,
  );
  assert.deepEqual(
    (await mongoose.connection.db.listCollections().toArray())
      .map((c) => c.name)
      .sort(),
    ["posts", "users"],
  );
  await bob.get("/api/posts/not-an-id").expect(400);
  await bob.get("/api/users/nobody").expect(404);
  await alice.post("/api/auth/logout").set(header).expect(200);
  await alice.get("/api/auth/me").expect(401);
});

test("another member can interact with the author's post and an expired cookie becomes anonymous", async () => {
  const member = { ...account, username: "reader", email: "reader@example.test" };
  await bob.post("/api/auth/register").set(header).send(member).expect(201);
  await bob.post("/api/auth/login").set(header).send(member).expect(200);
  const url = "/api/posts/" + id;
  await bob.put(url + "/like").set(header).expect(200);
  await bob.post(url + "/comments").set(header).send({ text: "Hello Alice" }).expect(201);
  const doc = await Post.findById(id);
  assert.equal(doc.likes[0].username, "reader");
  assert.equal(doc.comments.at(-1).username, "reader");
  assert.notEqual(String(doc.likes[0].userId), String(doc.authorId));
  assert.equal((await bob.get("/api/users/alice")).body.data.likesReceived, 1);
  const token = jwt.sign({}, process.env.JWT_SECRET, {
    subject: String(doc.likes[0].userId), issuer: "huddle", expiresIn: -1,
  });
  await request(app).get("/api/auth/me").set("Cookie", "huddle=" + token).expect(401);
  await request(app).get("/api/posts").set("Cookie", "huddle=" + token).expect(200);
});

test("media posts validate and persist each supported type, with and without text", async () => {
  const {readFile}=await import("node:fs/promises");
  const names=["sample.jpg","sample.png","sample.webp","clip.mp4","clip.webm","notes.pdf","notes.docx","slides.pptx"];
  for(const name of names) {
    const ext=name.split(".").at(-1);
    const photo=["jpg","png","webp"].includes(ext);
    const video=["mp4","webm"].includes(ext);
    const bytes=photo?await sharp({create:{width:9,height:7,channels:3,background:"#544599"}}).toFormat(ext==="jpg"?"jpeg":ext).toBuffer():await readFile(new URL("./fixtures/"+name,import.meta.url));
    for(const caption of ["","Field notes"]) {
      const created=await bob.post("/api/posts").set(header).field("text",caption).attach("attachment",bytes,name).expect(201);
      const p=created.body.data;
      assert.equal(p.text,caption);assert.equal(p.attachment.name,name);
      assert.equal(p.attachment.kind,photo?"image":video?"video":"document");
      assert.equal((await bob.get("/api/posts/"+p._id)).body.data.attachment.url,p.attachment.url);
      if(video) await request(app).get(p.attachment.url).set("Range","bytes=0-63").expect(206);
      if(!photo&&!video) {
        const download=await request(app).get("/api/posts/"+p._id+"/download").buffer(true).parse((r,cb)=>{
          const chunks=[];r.on("data",c=>chunks.push(c));r.on("end",()=>cb(null,Buffer.concat(chunks)));
        }).expect(200);
        assert.match(download.headers["content-disposition"],/attachment/);assert.deepEqual(download.body,bytes);
      }
    }
  }
  const count=await Post.countDocuments();
  for(const name of ["run.exe","fake.mp4","fake.docx","fake.pdf","fake.webp"]) {
    await bob.post("/api/posts").set(header).attach("attachment",Buffer.from("unsupported content"),name).expect(422);
  }
  await bob.post("/api/posts").set(header).attach("attachment",Buffer.alloc(10*1048576+1),"large.pdf").expect(413);
  await bob.post("/api/posts").set(header).attach("attachment",Buffer.alloc(25*1048576+1),"large.webm").expect(413);
  assert.equal(await Post.countDocuments(),count);
});

test("demo seed is repeatable and cleanup preserves existing records",async()=>{
  const {execFile}=await import("node:child_process");
  const {promisify}=await import("node:util");
  const run=promisify(execFile);
  const env={...process.env,MONGODB_URI:db.getUri("huddle_test"),UPLOAD_DIR:dir,NODE_ENV:"test"};
  const before=[await User.countDocuments(),await Post.countDocuments()];
  await run(process.execPath,["scripts/seed.js"],{env});
  await run(process.execPath,["scripts/seed.js"],{env});
  assert.equal(await User.countDocuments({isDemo:true}),40);
  assert.equal(await Post.countDocuments({isDemo:true}),150);
  await run(process.execPath,["scripts/seed.js","--clear-demo"],{env});
  assert.deepEqual([await User.countDocuments(),await Post.countDocuments()],before);
  await assert.rejects(run(process.execPath,["scripts/seed.js"],{env:{...env,NODE_ENV:"production"}}));
});

test("private conversations, profile media, bookmarks, notifications and account lifecycle", async () => {
  const clients = [];
  for (const username of ["sender", "recipient", "observer"]) {
    const client = request.agent(app);
    const credentials = {username, email: username+"@example.test", password: randomBytes(18).toString("hex")};
    await client.post("/api/auth/register").set(header).send(credentials).expect(201);
    const login = await client.post("/api/auth/login").set(header).send(credentials).expect(200);
    clients.push({client, credentials, cookie:login.headers["set-cookie"][0].split(";")[0]});
  }
  const [{client:sender,credentials,cookie},{client:recipient},{client:observer}] = clients;
  await sender.post("/api/chat/recipient").set(header).send({text:"Private studio visit"}).expect(201);
  assert.equal((await recipient.get("/api/chat/sender").expect(200)).body.data.messages[0].text,"Private studio visit");
  assert.deepEqual((await observer.get("/api/chat/sender").expect(200)).body.data.messages,[]);
  await request(app).get("/api/chat/sender").expect(401);
  await sender.patch("/api/users/me").set(header).send({bio:"Testing typography",website:"https://example.org"}).expect(200);
  assert.equal((await observer.get("/api/users/sender")).body.data.bio,"Testing typography");
  await sender.patch("/api/users/me").set(header).send({website:"invalid"}).expect(422);
  const png = await sharp({create:{width:8,height:8,channels:3,background:"red"}}).png().toBuffer();
  for(const field of ["avatar","banner"]){
    const res = await sender.post("/api/users/me/"+field).set(header).attach(field,png,"photo.png").expect(200);
    await request(app).get(res.body.data[field+"Url"]).expect(200);
    await sender.delete("/api/users/me/"+field).set(header).expect(200);
  }
  const post = (await sender.post("/api/posts").set(header).send({text:"A bookmark"}).expect(201)).body.data._id;
  await recipient.put("/api/posts/"+post+"/save").set(header).expect(200);
  assert.equal((await recipient.get("/api/posts/saved")).body.data[0]._id,post);
  await recipient.put("/api/posts/"+post+"/like").set(header).expect(200);
  assert.equal((await sender.get("/api/notifications")).body.data[0].username,"recipient");
  const newPassword=randomBytes(18).toString("hex");
  await sender.post("/api/auth/change-password").set(header).send({currentPassword:credentials.password,newPassword}).expect(200);
  await request(app).get("/api/auth/me").set("Cookie",cookie).expect(401);
  await sender.post("/api/auth/login").set(header).send(credentials).expect(401);
  await sender.post("/api/auth/login").set(header).send({...credentials,password:newPassword}).expect(200);
  await sender.delete("/api/users/me").set(header).expect(200);
  await sender.get("/api/auth/me").expect(401);
  await observer.get("/api/users/sender").expect(404);
  assert.deepEqual((await recipient.get("/api/posts/saved")).body.data,[]);
});

test("forgot password and reset password flow", async () => {
  const originalFetch = globalThis.fetch;
  const prevKey = process.env.BREVO_API_KEY;
  const prevEmail = process.env.BREVO_SENDER_EMAIL;
  const prevName = process.env.BREVO_SENDER_NAME;
  const sentEmails = [];

  process.env.BREVO_API_KEY = "xkeysib-test-key";
  process.env.BREVO_SENDER_EMAIL = "no-reply@huddle.test";
  process.env.BREVO_SENDER_NAME = "Huddle";
  globalThis.fetch = async (url, options = {}) => {
    if (String(url).startsWith("https://api.brevo.com/v3/smtp/email")) {
      sentEmails.push(JSON.parse(options.body));
      return new Response(JSON.stringify({ messageId: "<test@brevo>" }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      });
    }
    return originalFetch(url, options);
  };

  try {
    const client = request.agent(app);
    const credentials = {
      username: "resetuser",
      email: "resetuser@example.test",
      password: randomBytes(12).toString("hex"),
    };
    await client.post("/api/auth/register").set(header).send(credentials).expect(201);
    const login = await client.post("/api/auth/login").set(header).send(credentials).expect(200);
    const oldCookie = login.headers["set-cookie"][0].split(";")[0];

    // Clear the automatic welcome email triggered by registration
    await new Promise((r) => setTimeout(r, 50));
    sentEmails.length = 0;

    // Unknown email returns same generic 200 and sends zero emails
    const missingRes = await request(app)
      .post("/api/auth/forgot-password")
      .set(header)
      .send({ email: "nobody@example.test" })
      .expect(200);
    assert.equal(missingRes.body.data.sent, true);
    assert.equal(missingRes.body.data.debugResetUrl, undefined);
    assert.equal(sentEmails.length, 0);

    // Known email returns identical generic 200 and dispatches real Brevo payload
    const forgotRes = await request(app)
      .post("/api/auth/forgot-password")
      .set(header)
      .send({ email: credentials.email })
      .expect(200);
    assert.equal(forgotRes.body.data.sent, true);
    assert.equal(forgotRes.body.data.message, missingRes.body.data.message);
    assert.equal(forgotRes.body.data.debugResetUrl, undefined);
    assert.equal(sentEmails.length, 1);
    assert.equal(sentEmails[0].to[0].email, credentials.email);
    assert.equal(sentEmails[0].sender.email, "no-reply@huddle.test");
    assert.match(sentEmails[0].htmlContent, /15 minutes/);

    const linkMatch = sentEmails[0].textContent.match(/https?:\/\/\S+\/reset-password\?token=([a-f0-9]{64})/i);
    assert.ok(linkMatch, "Reset email must contain a valid reset URL");
    const rawToken = linkMatch[1];

    // Database stores only SHA-256 hash, expiring within ~15 minutes
    const storedUser = await User.findOne({ email: credentials.email }).select(
      "+resetPasswordTokenHash +resetPasswordExpiresAt",
    );
    assert.ok(storedUser.resetPasswordTokenHash);
    assert.notEqual(storedUser.resetPasswordTokenHash, rawToken);
    const ttlMs = storedUser.resetPasswordExpiresAt.getTime() - Date.now();
    assert.ok(ttlMs > 0 && ttlMs <= 15 * 60 * 1000);

    // Weak password is rejected
    await request(app)
      .post("/api/auth/reset-password")
      .set(header)
      .send({ token: rawToken, newPassword: "weakpassword" })
      .expect(422);

    // Invalid token is rejected
    const newPassword = "Strong!Password2026";
    await request(app)
      .post("/api/auth/reset-password")
      .set(header)
      .send({ token: "0".repeat(64), newPassword })
      .expect(400);

    // Valid token resets password and invalidates old session
    await request(app)
      .post("/api/auth/reset-password")
      .set(header)
      .send({ token: rawToken, newPassword })
      .expect(200);

    await request(app).get("/api/auth/me").set("Cookie", oldCookie).expect(401);
    await request(app).post("/api/auth/login").set(header).send(credentials).expect(401);
    await request(app)
      .post("/api/auth/login")
      .set(header)
      .send({ email: credentials.email, password: newPassword })
      .expect(200);

    // Reused token is rejected
    await request(app)
      .post("/api/auth/reset-password")
      .set(header)
      .send({ token: rawToken, newPassword: "Another!Password2026" })
      .expect(400);

    // Expired token is rejected
    await request(app)
      .post("/api/auth/forgot-password")
      .set(header)
      .send({ email: credentials.email })
      .expect(200);
    const resetEmails = sentEmails.filter((m) =>
      String(m.subject || "").toLowerCase().includes("reset"),
    );
    const expiredToken = resetEmails.at(-1).textContent.match(/token=([a-f0-9]{64})/i)[1];
    await User.updateOne(
      { email: credentials.email },
      { $set: { resetPasswordExpiresAt: new Date(Date.now() - 1000) } },
    );
    await request(app)
      .post("/api/auth/reset-password")
      .set(header)
      .send({ token: expiredToken, newPassword: "Another!Password2026" })
      .expect(400);

    // Missing email provider credentials return 503 for real email sending
    delete process.env.BREVO_API_KEY;
    delete process.env.BREVO_SENDER_EMAIL;
    await request(app)
      .post("/api/auth/forgot-password")
      .set(header)
      .send({ email: credentials.email })
      .expect(503);

    // Still strictly two MongoDB collections
    const collections = (await mongoose.connection.db.listCollections().toArray())
      .map((c) => c.name)
      .sort();
    assert.deepEqual(collections, ["posts", "users"]);
  } finally {
    globalThis.fetch = originalFetch;
    if (prevKey === undefined) delete process.env.BREVO_API_KEY;
    else process.env.BREVO_API_KEY = prevKey;
    if (prevEmail === undefined) delete process.env.BREVO_SENDER_EMAIL;
    else process.env.BREVO_SENDER_EMAIL = prevEmail;
    if (prevName === undefined) delete process.env.BREVO_SENDER_NAME;
    else process.env.BREVO_SENDER_NAME = prevName;
  }
});

test("google sign-in creates, links and validates accounts safely", async () => {
  const originalFetch = globalThis.fetch;
  const prevClientId = process.env.GOOGLE_CLIENT_ID;
  const testClientId = "1234567890-huddle.apps.googleusercontent.com";
  let mockTokenInfo = null;

  globalThis.fetch = async (url, options) => {
    if (String(url).startsWith("https://oauth2.googleapis.com/tokeninfo")) {
      if (!mockTokenInfo) {
        return new Response(JSON.stringify({ error: "invalid_token" }), { status: 400 });
      }
      return new Response(JSON.stringify(mockTokenInfo), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    return originalFetch(url, options);
  };

  try {
    // Missing GOOGLE_CLIENT_ID returns 503
    delete process.env.GOOGLE_CLIENT_ID;
    await request(app)
      .post("/api/auth/google")
      .set(header)
      .send({ credential: "a".repeat(32) })
      .expect(503);

    process.env.GOOGLE_CLIENT_ID = testClientId;

    // Invalid token returns 401
    mockTokenInfo = null;
    await request(app)
      .post("/api/auth/google")
      .set(header)
      .send({ credential: "b".repeat(32) })
      .expect(401);

    // Wrong audience returns 401
    mockTokenInfo = {
      sub: "google_sub_wrong",
      aud: "other-app.apps.googleusercontent.com",
      iss: "https://accounts.google.com",
      email: "wrong@example.test",
      email_verified: "true",
    };
    await request(app)
      .post("/api/auth/google")
      .set(header)
      .send({ credential: "c".repeat(32) })
      .expect(401);

    // Valid token creates a new Google-only user and sets HttpOnly cookie
    mockTokenInfo = {
      sub: "google_sub_1001",
      aud: testClientId,
      iss: "https://accounts.google.com",
      email: "google.member@example.test",
      email_verified: "true",
      name: "Google Member",
      picture: "https://lh3.googleusercontent.com/example.png",
    };
    const gAgent = request.agent(app);
    const created = await gAgent
      .post("/api/auth/google")
      .set(header)
      .send({ credential: "d".repeat(32) })
      .expect(200);
    assert.equal(created.body.data.displayName, "Google Member");
    await gAgent.get("/api/auth/me").expect(200);

    // Password login on a Google-only account returns 401 cleanly
    await request(app)
      .post("/api/auth/login")
      .set(header)
      .send({ email: "google.member@example.test", password: "SomePassword123!" })
      .expect(401);

    // Links to an existing email account without duplicating users
    const existingCreds = {
      username: "linkme",
      email: "linkme@example.test",
      password: randomBytes(12).toString("hex"),
    };
    await request(app).post("/api/auth/register").set(header).send(existingCreds).expect(201);
    mockTokenInfo = {
      sub: "google_sub_2002",
      aud: testClientId,
      iss: "accounts.google.com",
      email: existingCreds.email,
      email_verified: true,
      name: "Link Me",
    };
    const linked = await request(app)
      .post("/api/auth/google")
      .set(header)
      .send({ credential: "e".repeat(32) })
      .expect(200);
    assert.equal(linked.body.data.username, "linkme");

    // Still strictly two MongoDB collections
    const collections = (await mongoose.connection.db.listCollections().toArray())
      .map((c) => c.name)
      .sort();
    assert.deepEqual(collections, ["posts", "users"]);
  } finally {
    globalThis.fetch = originalFetch;
    if (prevClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = prevClientId;
  }
});

test("welcome email dispatches on register and first google sign-in", async () => {
  const originalFetch = globalThis.fetch;
  const prevKey = process.env.BREVO_API_KEY;
  const prevEmail = process.env.BREVO_SENDER_EMAIL;
  const prevName = process.env.BREVO_SENDER_NAME;
  const prevClientId = process.env.GOOGLE_CLIENT_ID;
  const sentEmails = [];

  process.env.BREVO_API_KEY = "xkeysib-test-key";
  process.env.BREVO_SENDER_EMAIL = "no-reply@huddle.test";
  process.env.BREVO_SENDER_NAME = "Huddle";
  process.env.GOOGLE_CLIENT_ID = "1234567890-huddle.apps.googleusercontent.com";

  globalThis.fetch = async (url, options = {}) => {
    const u = String(url);
    if (u.startsWith("https://api.brevo.com/v3/smtp/email")) {
      sentEmails.push(JSON.parse(options.body));
      return new Response(JSON.stringify({ messageId: "<welcome@brevo>" }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (u.startsWith("https://oauth2.googleapis.com/tokeninfo")) {
      return new Response(
        JSON.stringify({
          sub: "google_welcome_sub",
          aud: process.env.GOOGLE_CLIENT_ID,
          iss: "https://accounts.google.com",
          email: "welcomegoogle@example.test",
          email_verified: "true",
          name: "Welcome User",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }
    return originalFetch(url, options);
  };

  try {
    await request(app)
      .post("/api/auth/register")
      .set(header)
      .send({
        username: "welcomemember",
        email: "welcomemember@example.test",
        password: randomBytes(12).toString("hex"),
      })
      .expect(201);

    await request(app)
      .post("/api/auth/google")
      .set(header)
      .send({ credential: "w".repeat(32) })
      .expect(200);

    // Wait briefly for fire-and-forget email promises to settle
    await new Promise((r) => setTimeout(r, 150));

    assert.equal(sentEmails.length, 2);
    assert.equal(sentEmails[0].to[0].email, "welcomemember@example.test");
    assert.match(sentEmails[0].subject, /Welcome to Huddle/i);
    assert.match(sentEmails[0].htmlContent, /@welcomemember/);
    assert.equal(sentEmails[1].to[0].email, "welcomegoogle@example.test");
    assert.match(sentEmails[1].htmlContent, /Welcome to Huddle, Welcome/);
  } finally {
    globalThis.fetch = originalFetch;
    if (prevKey === undefined) delete process.env.BREVO_API_KEY;
    else process.env.BREVO_API_KEY = prevKey;
    if (prevEmail === undefined) delete process.env.BREVO_SENDER_EMAIL;
    else process.env.BREVO_SENDER_EMAIL = prevEmail;
    if (prevName === undefined) delete process.env.BREVO_SENDER_NAME;
    else process.env.BREVO_SENDER_NAME = prevName;
    if (prevClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = prevClientId;
  }
});
