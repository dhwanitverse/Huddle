import mongoose from "mongoose";
const { Schema, model } = mongoose;
const identity = {
  userId: { type: Schema.Types.ObjectId, required: true },
  username: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
};
export const User = model(
  "User",
  new Schema(
    {
      username: { type: String, unique: true, required: true },
      email: { type: String, unique: true, required: true },
      passwordHash: { type: String, required: false, select: false },
      googleId: { type: String, unique: true, sparse: true, select: false },
      sessionVersion: { type: Number, default: 0 },
      resetPasswordTokenHash: { type: String, select: false },
      resetPasswordExpiresAt: { type: Date, select: false },
      avatarUrl: String,
      bannerUrl: String,
      displayName: { type: String, default: "" },
      bio: { type: String, default: "" },
      location: { type: String, default: "" },
      website: { type: String, default: "" },
      savedPosts: [{ type: Schema.Types.ObjectId }],
      messages: [
        new Schema({
          peerId: { type: Schema.Types.ObjectId, required: true },
          peerUsername: { type: String, required: true },
          fromSelf: { type: Boolean, required: true },
          text: { type: String, required: true },
          createdAt: { type: Date, default: Date.now },
        }),
      ],
      isDemo: { type: Boolean, default: false },
    },
    { timestamps: true, collection: "users" },
  ),
);
const post = new Schema(
  {
    authorId: { type: Schema.Types.ObjectId, required: true },
    authorUsername: String,
    text: { type: String, default: "" },
    imageUrl: String,
    imagePublicId: String,
    attachment: new Schema({
      kind: { type: String, enum: ["image","video","document"], required: true },
      name: String, mime: String, size: Number, url: String, publicId: String,
    }, { _id: false }),
    likes: [new Schema(identity, { _id: false })],
    reposts: [new Schema(identity, { _id: false })],
    comments: [new Schema({ ...identity, text: String })],
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true, collection: "posts" },
);
post.index({ createdAt:-1, _id:-1 });
post.index({ authorId: 1, createdAt:-1, _id: -1 });
export const Post = model("Post", post);

