import { Router } from "express";
import mongoose from "mongoose";
import multer from "multer";
import { z } from "zod";
import { Post, User } from "../models/index.js";
import { fail, requireUser, publicUser, cookieOptions } from "../middleware/session.js";
import { saveAttachment, discardAttachment } from "../services/attachments.js";
import { uploads } from "../services/images.js";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { readFile } from "node:fs/promises";
import { inflateSync } from "node:zlib";
import { PDFDocument, PDFName, PDFRawStream } from "pdf-lib";
export const social = Router();
function id(value) {
  if (!mongoose.isObjectIdOrHexString(value))
    throw fail(400, "Invalid identifier.");
  return new mongoose.Types.ObjectId(value);
}
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024, files: 1, fields: 1, fieldSize: 10000 },
});
function projection(user) {
  return {
    authorUsername: 1,
    isDemo: 1,
    authorId: 1,
    isDemo: 1,
    authorAvatarUrl: 1,
    text: 1,
    imageUrl: 1,
    attachment: 1,
    createdAt: 1,
    likeCount: { $size: "$likes" },
    repostCount: { $size: { $ifNull: ["$reposts", []] } },
    commentCount: { $size: "$comments" },
    liked: { $in: [user?._id ?? null, "$likes.userId"] },
    reposted: { $in: [user?._id ?? null, { $ifNull: ["$reposts.userId", []] }] },
    saved: { $in: ["$_id", user?.savedPosts ?? []] },
  };
}
const authorAvatarLookup = [
  {
    $lookup: {
      from: "users",
      localField: "authorId",
      foreignField: "_id",
      as: "_authorDoc",
    },
  },
  {
    $addFields: {
      authorAvatarUrl: { $ifNull: [{ $arrayElemAt: ["$_authorDoc.avatarUrl", 0] }, null] },
    },
  },
];
async function view(req) {
  const [post] = await Post.aggregate([
    { $match: { _id: id(req.params.id) } },
    ...authorAvatarLookup,
    { $project: projection(req.user) },
  ]);
  if (!post) throw fail(404, "Post not found.");
  return post;
}
async function list(req, res, filter = {}) {
  if (req.query.cursor) {
    const parts=String(req.query.cursor).split(".");
    const cursorId=id(parts.at(-1));
    const date=parts.length===2 ? new Date(Number(parts[0])) : (await Post.findById(cursorId).select("createdAt").lean())?.createdAt;
    if(!date || !Number.isFinite(date.getTime())) throw fail(400,"Invalid feed cursor.");
    filter={$and:[filter,{$or:[{createdAt:{$lt:date}},{createdAt:date,_id:{$lt:cursorId}}]}]};
  }
  const items = await Post.aggregate([
    { $match: filter },
    { $sort: { createdAt:-1, _id: -1 } },
    { $limit: 11 },
    ...authorAvatarLookup,
    { $project: projection(req.user) },
  ]);
  const more = items.length > 10;
  if (more) items.pop();
  res.json({ data: items, nextCursor: more ? items.at(-1).createdAt.getTime()+"."+items.at(-1)._id : null });
}
social.get("/posts", (req, res) => {
  const filter = {};
  const type = req.query.type;
  if (type === "image") {
    filter.$or = [{ "attachment.kind": "image" }, { imageUrl: { $exists: true, $ne: null } }];
  } else if (type === "video" || type === "document") {
    filter["attachment.kind"] = type;
  } else if (type === "text") {
    filter.attachment = { $exists: false };
    filter.imageUrl = { $exists: false };
  }
  const q = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 80) : "";
  if (q) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    const searchCond = [{ text: regex }, { authorUsername: regex }];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchCond }];
      delete filter.$or;
    } else {
      filter.$or = searchCond;
    }
  }
  return list(req, res, filter);
});
social.get("/posts/saved", requireUser, async (req, res) => {
  const user = await User.findById(req.user._id).select("savedPosts").lean();
  const ids = user?.savedPosts ?? [];
  if (!ids.length) return res.json({ data: [], nextCursor: null });
  return list(req, res, { _id: { $in: ids } });
});

social.get("/posts/:id", async (req, res) =>
  res.json({ data: await view(req) }),
);
social.post("/posts", requireUser, upload.fields([{ name:"image", maxCount:1 }, {name:"attachment",maxCount:1}]), async (req, res) => {
  const text = z
    .string()
    .trim()
    .max(2000)
    .parse(req.body?.text ?? "");
  const file=req.files?.image?.[0] || req.files?.attachment?.[0];
  if (!text && !file) throw fail(422, "Write something or add an attachment.");
  const fields = file ? await saveAttachment(file) : null;
  let post;
  try {
    post = await Post.create({
      authorId: req.user._id,
      authorUsername: req.user.username,
      text,
      ...fields,
    });
  } catch (error) {
    if (fields) await discardAttachment(fields);
    throw error;
  }
  req.params.id = String(post._id);
  res.status(201).json({ data: await view(req) });
});
social.patch("/posts/:id", requireUser, async (req, res) => {
  const postId = id(req.params.id);
  const text = z.string().trim().max(2000).parse(req.body?.text ?? "");
  const existing = await Post.findById(postId).lean();
  if (!existing) throw fail(404, "Post not found.");
  if (String(existing.authorId) !== String(req.user._id)) {
    throw fail(403, "You can only edit your own posts.");
  }
  if (!text && !existing.attachment && !existing.imageUrl) {
    throw fail(422, "Post text cannot be empty without an attachment.");
  }
  await Post.updateOne({ _id: postId }, { $set: { text } });
  res.json({ data: await view(req) });
});

social.delete("/posts/:id", requireUser, async (req, res) => {
  const postId = id(req.params.id);
  const existing = await Post.findById(postId).lean();
  if (!existing) throw fail(404, "Post not found.");
  if (String(existing.authorId) !== String(req.user._id)) {
    throw fail(403, "You can only delete your own posts.");
  }
  await Post.deleteOne({ _id: postId });
  if (existing.attachment || existing.imagePublicId) {
    await discardAttachment(existing).catch(() => {});
  }
  res.json({ data: { deleted: true, _id: String(postId) } });
});

social.put("/posts/:id/save", requireUser, async (req, res) => {
  const postId = id(req.params.id);
  const exists = await Post.exists({ _id: postId });
  if (!exists) throw fail(404, "Post not found.");
  await User.updateOne({ _id: req.user._id }, { $addToSet: { savedPosts: postId } });
  req.user.savedPosts = [...new Set([...(req.user.savedPosts ?? []).map(String), String(postId)])].map(
    (s) => new mongoose.Types.ObjectId(s),
  );
  res.json({ data: await view(req) });
});

social.delete("/posts/:id/save", requireUser, async (req, res) => {
  const postId = id(req.params.id);
  await User.updateOne({ _id: req.user._id }, { $pull: { savedPosts: postId } });
  req.user.savedPosts = (req.user.savedPosts ?? []).filter((s) => String(s) !== String(postId));
  res.json({ data: await view(req) });
});

social.get("/chat/users", requireUser, async (req, res) => {
  const me = await User.findById(req.user._id).select("messages").lean();
  const peerIds = [...new Set((me?.messages || []).map(message => String(message.peerId)))];
  const participants = await User.find({ _id: { $in: peerIds } }).select("username avatarUrl").lean();
  const suggestions = await User.find({ _id: { $nin: [req.user._id, ...peerIds] } })
    .select("username avatarUrl")
    .sort({ username: 1 })
    .limit(20)
    .lean();

  const lastByPeer = new Map();
  for (const m of me?.messages || []) {
    lastByPeer.set(String(m.peerId), m);
  }

  const conversations = [];
  const suggested = [];
  for (const u of [...participants, ...suggestions]) {
    const last = lastByPeer.get(String(u._id));
    if (last) {
      conversations.push({
        _id: u._id,
        username: u.username,
        avatarUrl: u.avatarUrl || null,
        lastMessage: last.text,
        lastAt: last.createdAt,
        fromSelf: last.fromSelf,
      });
    } else {
      suggested.push({
        _id: u._id,
        username: u.username,
        avatarUrl: u.avatarUrl || null,
      });
    }
  }
  conversations.sort((a, b) => new Date(b.lastAt) - new Date(a.lastAt));
  res.json({ data: { conversations, suggested } });
});

social.get("/chat/:username", requireUser, async (req, res) => {
  const peer = await User.findOne({ username: req.params.username })
    .select("username avatarUrl")
    .lean();
  if (!peer) throw fail(404, "User not found.");
  const me = await User.findById(req.user._id).select("messages").lean();
  const messages = (me?.messages || []).filter(
    (m) => String(m.peerId) === String(peer._id),
  );
  res.json({
    data: {
      peer: { _id: peer._id, username: peer.username, avatarUrl: peer.avatarUrl || null },
      messages,
    },
  });
});

social.post("/chat/:username", requireUser, async (req, res) => {
  const text = z.string().trim().min(1).max(1000).parse(req.body?.text);
  const peer = await User.findOne({ username: req.params.username })
    .select("username")
    .lean();
  if (!peer) throw fail(404, "User not found.");
  const now = new Date();
  const myMsg = {
    _id: new mongoose.Types.ObjectId(),
    peerId: peer._id,
    peerUsername: peer.username,
    fromSelf: true,
    text,
    createdAt: now,
  };
  const peerMsg = {
    _id: new mongoose.Types.ObjectId(),
    peerId: req.user._id,
    peerUsername: req.user.username,
    fromSelf: false,
    text,
    createdAt: now,
  };
  await Promise.all([
    User.updateOne({ _id: req.user._id }, { $push: { messages: myMsg } }),
    User.updateOne({ _id: peer._id }, { $push: { messages: peerMsg } }),
  ]);
  res.status(201).json({ data: myMsg });
});

social.get("/notifications", requireUser, async (req, res) => {
  const posts = await Post.find({ authorId: req.user._id })
    .select("text authorUsername likes comments")
    .lean();
  const items = [];
  for (const p of posts) {
    const snippet = (p.text || "your post").slice(0, 56);
    for (const l of p.likes || []) {
      if (String(l.userId) === String(req.user._id)) continue;
      items.push({
        id: `like-${p._id}-${l.userId}`,
        kind: "like",
        username: l.username,
        snippet,
        createdAt: l.createdAt,
      });
    }
    for (const c of p.comments || []) {
      if (String(c.userId) === String(req.user._id)) continue;
      items.push({
        id: `comment-${c._id}`,
        kind: "comment",
        username: c.username,
        text: c.text,
        snippet,
        createdAt: c.createdAt,
      });
    }
  }
  items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ data: items.slice(0, 25) });
});

social.put("/posts/:id/repost", requireUser, async (req, res) => {
  await Post.updateOne(
    { _id: id(req.params.id), "reposts.userId": { $ne: req.user._id } },
    { $push: { reposts: { userId: req.user._id, username: req.user.username } } },
  );
  res.json({ data: await view(req) });
});

social.delete("/posts/:id/repost", requireUser, async (req, res) => {
  await Post.updateOne(
    { _id: id(req.params.id) },
    { $pull: { reposts: { userId: req.user._id } } },
  );
  res.json({ data: await view(req) });
});

social.put("/posts/:id/like", requireUser, async (req, res) => {
  await Post.updateOne(
    { _id: id(req.params.id), "likes.userId": { $ne: req.user._id } },
    { $push: { likes: { userId: req.user._id, username: req.user.username } } },
  );
  res.json({ data: await view(req) });
});
social.delete("/posts/:id/like", requireUser, async (req, res) => {
  await Post.updateOne(
    { _id: id(req.params.id) },
    { $pull: { likes: { userId: req.user._id } } },
  );
  res.json({ data: await view(req) });
});
social.get("/posts/:id/comments", async (req, res) => {
  const post = await Post.findById(id(req.params.id)).select("comments").lean();
  if (!post) throw fail(404, "Post not found.");
  res.json({ data: post.comments });
});
social.post("/posts/:id/comments", requireUser, async (req, res) => {
  const text = z.string().trim().min(1).max(500).parse(req.body?.text);
  const comment = {
    _id: new mongoose.Types.ObjectId(),
    userId: req.user._id,
    username: req.user.username,
    text,
    createdAt: new Date(),
  };
  const updated = await Post.updateOne(
    { _id: id(req.params.id) },
    { $push: { comments: comment } },
  );
  if (!updated.matchedCount) throw fail(404, "Post not found.");
  res.status(201).json({ data: comment });
});
async function author(req) {
  const user = await User.findOne({ username: req.params.username }).lean();
  if (!user) throw fail(404, "Profile not found.");
  return user;
}
social.patch("/users/me", requireUser, async (req, res) => {
  const schema = z.object({
    displayName: z.string().trim().max(50).optional(),
    bio: z.string().trim().max(160).optional(),
    location: z.string().trim().max(30).optional(),
    website: z.union([z.literal(""), z.string().trim().max(92).url().regex(/^https?:\/\//i)]).optional(),
  });
  const data = schema.parse(req.body ?? {});
  const updated = await User.findByIdAndUpdate(
    req.user._id,
    { $set: data },
    { returnDocument: "after" },
  ).lean();
  res.json({ data: publicUser(updated) });
});

social.post(
  "/users/me/banner",
  requireUser,
  upload.single("banner"),
  async (req, res) => {
    const file = req.file;
    if (!file) throw fail(422, "Please select an image file.");
    if (!file.mimetype?.startsWith("image/")) {
      throw fail(422, "Banner must be an image (JPG, PNG, or WebP).");
    }
    const saved = await saveAttachment(file);
    const url = saved?.attachment?.url || saved?.imageUrl;
    if (!url) throw fail(500, "Could not save banner image.");
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { bannerUrl: url } },
      { returnDocument: "after" },
    ).lean();
    res.json({ data: publicUser(updated) });
  },
);

social.delete("/users/me", requireUser, async (req, res) => {
  const userId = req.user._id;
  const ownedPosts = await Post.distinct("_id", { authorId: userId });
  await User.updateMany({}, { $pull: { savedPosts: { $in: ownedPosts }, messages: { peerId: userId } } });
  await Post.updateMany({}, { $pull: { likes: { userId }, reposts: { userId }, comments: { userId } } });
  await Post.deleteMany({ authorId: userId });
  await User.deleteOne({ _id: userId });
  res.clearCookie("huddle", cookieOptions());
  res.json({ data: { deleted: true } });
});

social.delete("/users/me/banner", requireUser, async (req, res) => {
  const updated = await User.findByIdAndUpdate(
    req.user._id,
    { $unset: { bannerUrl: "" } },
    { returnDocument: "after" },
  ).lean();
  res.json({ data: publicUser(updated) });
});

social.post(
  "/users/me/avatar",
  requireUser,
  upload.single("avatar"),
  async (req, res) => {
    const file = req.file;
    if (!file) throw fail(422, "Please select an image file.");
    if (!file.mimetype?.startsWith("image/")) {
      throw fail(422, "Profile photo must be an image (JPG, PNG, or WebP).");
    }
    const saved = await saveAttachment(file);
    const url = saved?.attachment?.url || saved?.imageUrl;
    if (!url) throw fail(500, "Could not save profile image.");
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { avatarUrl: url } },
      { returnDocument: "after" },
    ).lean();
    res.json({ data: publicUser(updated) });
  },
);

social.delete("/users/me/avatar", requireUser, async (req, res) => {
  const updated = await User.findByIdAndUpdate(
    req.user._id,
    { $unset: { avatarUrl: "" } },
    { returnDocument: "after" },
  ).lean();
  res.json({ data: publicUser(updated) });
});

social.get("/users/:username/posts", async (req, res) =>
  list(req, res, { authorId: (await author(req))._id }),
);
social.get("/users/:username", async (req, res) => {
  const user = await author(req);
  const [stats] = await Post.aggregate([
    { $match: { authorId: user._id } },
    {
      $group: {
        _id: null,
        postCount: { $sum: 1 },
        likesReceived: { $sum: { $size: "$likes" } },
      },
    },
  ]);
  res.json({
    data: {
      ...publicUser(user),
      postCount: stats?.postCount ?? 0,
      likesReceived: stats?.likesReceived ?? 0,
    },
  });
});

social.get("/community/stats", async (req, res) => {
  const [memberCount, postStats, activeMembers, textDocs] = await Promise.all([
    User.countDocuments(),
    Post.aggregate([
      {
        $group: {
          _id: null,
          totalPosts: { $sum: 1 },
          totalLikes: { $sum: { $size: "$likes" } },
          totalComments: { $sum: { $size: "$comments" } },
        },
      },
    ]),
    Post.aggregate([
      {
        $group: {
          _id: "$authorUsername",
          postCount: { $sum: 1 },
          likesReceived: { $sum: { $size: "$likes" } },
          latestAt: { $max: "$createdAt" },
        },
      },
      { $sort: { likesReceived: -1, postCount: -1 } },
      { $limit: 5 },
    ]),
    Post.find({ text: /#[a-zA-Z0-9_]+/ }).select("text").lean(),
  ]);
  const tagCounts = new Map();
  for (const doc of textDocs) {
    const matches = doc.text.match(/#[a-zA-Z][a-zA-Z0-9_]{1,29}/g) || [];
    for (const raw of matches) {
      const tag = raw.toLowerCase();
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    }
  }
  const trendingTags = [...tagCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([tag, count]) => ({ tag, count }));
  res.json({
    data: {
      memberCount,
      totalPosts: postStats[0]?.totalPosts ?? 0,
      totalLikes: postStats[0]?.totalLikes ?? 0,
      totalComments: postStats[0]?.totalComments ?? 0,
      activeMembers: activeMembers.map((m) => ({
        username: m._id,
        postCount: m.postCount,
        likesReceived: m.likesReceived,
        latestAt: m.latestAt,
      })),
      trendingTags,
    },
  });
});

social.get("/posts/:id/slides", async (req, res) => {
  const post = await Post.findById(id(req.params.id)).select("attachment").lean();
  const a = post?.attachment;
  if (a?.kind !== "document" || a.mime !== "application/pdf" || !a.url.startsWith("/uploads/")) {
    return res.json({ data: { slides: [], pageCount: null } });
  }
  try {
    const bytes = await readFile(path.join(uploads, path.basename(a.url)));
    const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const pages = pdf.getPages();
    const slides = pages.map((page, idx) => {
      const contents = page.node.get(PDFName.of("Contents"));
      let rawText = "";
      const extractStream = (refOrStream) => {
        if (!refOrStream) return;
        const obj = pdf.context.lookup(refOrStream);
        if (obj instanceof PDFRawStream) {
          let decoded = "";
          try {
            decoded = inflateSync(Buffer.from(obj.contents)).toString("latin1");
          } catch {
            decoded = Buffer.from(obj.contents).toString("latin1");
          }
          // Extract PDF text strings: ASCII (...) Tj or hex <...> Tj
          const asciiMatches = decoded.match(/\((?:\\.|[^\\)])*\)\s*Tj/g) || [];
          for (const m of asciiMatches) {
            const inner = m.slice(1, m.lastIndexOf(")")).replace(/\\([()\\])/g, "$1");
            if (inner.trim()) rawText += inner.trim() + "\n";
          }
          const hexMatches = decoded.match(/<[0-9A-Fa-f]+>\s*Tj/g) || [];
          for (const m of hexMatches) {
            const hex = m.slice(1, m.indexOf(">"));
            const inner = Buffer.from(hex, "hex").toString("latin1");
            if (inner.trim()) rawText += inner.trim() + "\n";
          }
        }
      };
      if (contents) {
        const looked = pdf.context.lookup(contents);
        if (Array.isArray(looked?.array)) {
          looked.array.forEach(extractStream);
        } else {
          extractStream(contents);
        }
      }
      const lines = rawText
        .split("\n")
        .map((l) => l.trim())
        .filter(
          (l) =>
            l &&
            !/^HUDDLE\s+·\s+COMMUNITY DOCUMENT$/i.test(l) &&
            !/^Page \d+ of \d+$/i.test(l) &&
            !/^Shared on Huddle$/i.test(l),
        );
      return { page: idx + 1, lines };
    });
    return res.json({ data: { slides, pageCount: pages.length } });
  } catch {
    return res.json({ data: { slides: [], pageCount: null } });
  }
});

social.get("/posts/:id/preview", async (req, res) => {
  const post = await Post.findById(id(req.params.id)).select("attachment").lean();
  const a = post?.attachment;
  if (a?.kind !== "document") throw fail(404, "Document not found.");
  if (req.query.info === "1") {
    let pageCount = null;
    if (a.mime === "application/pdf" && a.url.startsWith("/uploads/")) {
      try {
        const bytes = await readFile(path.join(uploads, path.basename(a.url)));
        const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
        pageCount = pdf.getPageCount();
      } catch {
        pageCount = null;
      }
    }
    return res.json({ data: { pageCount } });
  }
  const safeName = (a.name || "document").replace(/["\r\n]/g, "_");
  if (a.url.startsWith("/uploads/")) {
    const filePath = path.join(uploads, path.basename(a.url));
    res.setHeader("Content-Type", a.mime || "application/octet-stream");
    res.setHeader("Content-Disposition", `inline; filename="${safeName}"`);
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.removeHeader("Content-Security-Policy");
    return res.sendFile(filePath);
  }
  const response = await fetch(a.url, { signal: AbortSignal.timeout(45000) });
  if (!response.ok || !response.body) throw fail(502, "Document storage is unavailable.");
  res.setHeader("Content-Type", a.mime || "application/octet-stream");
  res.setHeader("Content-Disposition", `inline; filename="${safeName}"`);
  await pipeline(Readable.fromWeb(response.body), res);
});

social.get("/posts/:id/download",async(req,res)=>{
  const post=await Post.findById(id(req.params.id)).select("attachment").lean();
  const a=post?.attachment;
  if(a?.kind!=="document") throw fail(404,"Document not found.");
  if(a.url.startsWith("/uploads/")) return res.download(path.join(uploads,path.basename(a.url)),a.name);
  const response=await fetch(a.url,{signal:AbortSignal.timeout(45000)});
  if(!response.ok || !response.body) throw fail(502,"Document storage is unavailable.");
  res.attachment(a.name).type(a.mime);
  await pipeline(Readable.fromWeb(response.body),res);
});
