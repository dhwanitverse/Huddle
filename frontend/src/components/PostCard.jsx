import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Menu,
  MenuItem,
  IconButton,
} from "@mui/material";
import {
  Heart,
  MessageCircle,
  Send,
  Share2,
  MoreHorizontal,
  Pencil,
  Trash2,
  Bookmark,
  BadgeCheck,
  Repeat2,
} from "lucide-react";
import { Avatar } from "./Identity";
import { PublishedAttachment } from "./Attachment";
import { api, ago, errorText } from "../services/api";
import { useSession } from "../context/Session";

function renderFormattedText(text) {
  if (!text) return null;
  const parts = text.split(/(#[a-zA-Z][a-zA-Z0-9_]{1,29}|@[a-z0-9_]{3,24})/g);
  return parts.map((part, idx) => {
    if (part.startsWith("#")) {
      return (
        <Link
          key={idx}
          to={`/feed?q=${encodeURIComponent(part)}`}
          className="post-hashtag"
        >
          {part}
        </Link>
      );
    }
    if (part.startsWith("@")) {
      return (
        <Link
          key={idx}
          to={`/u/${part.slice(1)}`}
          className="post-mention"
        >
          {part}
        </Link>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export default function PostCard({ post, onUpdate, onDelete }) {
  const { user, notify } = useSession();
  const [liking, setLiking] = useState(false);
  const [likePop, setLikePop] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState(null);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [postingComment, setPostingComment] = useState(false);

  // Author actions state
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(post.text || "");
  const [savingEdit, setSavingEdit] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [bookmarking, setBookmarking] = useState(false);
  const [reposting, setReposting] = useState(false);

  const isAuthor = user && String(user._id) === String(post.authorId);

  async function toggleRepost() {
    if (!user) {
      notify("Sign in to repost.", "info");
      return;
    }
    if (reposting) return;
    setReposting(true);
    try {
      const res = post.reposted
        ? await api.delete(`/posts/${post._id}/repost`)
        : await api.put(`/posts/${post._id}/repost`);
      onUpdate?.(res.data.data);
      notify(post.reposted ? "Removed repost." : "Reposted!");
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setReposting(false);
    }
  }

  async function toggleSave() {
    if (!user) {
      notify("Sign in to bookmark posts.", "info");
      return;
    }
    if (bookmarking) return;
    setBookmarking(true);
    try {
      const res = post.saved
        ? await api.delete(`/posts/${post._id}/save`)
        : await api.put(`/posts/${post._id}/save`);
      onUpdate?.(res.data.data);
      notify(post.saved ? "Removed from saved." : "Saved to bookmarks.");
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setBookmarking(false);
    }
  }

  async function toggleLike() {
    if (!user) {
      notify("Sign in to like posts.", "info");
      return;
    }
    if (liking) return;
    setLiking(true);
    onUpdate?.({...post,liked:!post.liked,likeCount:post.likeCount+(post.liked?-1:1)});
    if (!post.liked) {
      setLikePop(true);
      setTimeout(() => setLikePop(false), 380);
    }
    try {
      const res = post.liked
        ? await api.delete(`/posts/${post._id}/like`)
        : await api.put(`/posts/${post._id}/like`);
      onUpdate?.(res.data.data);
    } catch (err) {
      notify(errorText(err), "error");
      onUpdate?.(post);
    } finally {
      setLiking(false);
    }
  }

  async function handleShare() {
    const url = `${window.location.origin}/u/${post.authorUsername}`;
    try {
      await navigator.clipboard.writeText(url);
      notify("Profile link copied to clipboard.");
    } catch {
      notify("Could not copy link.", "error");
    }
  }

  async function saveEdit(e) {
    e.preventDefault();
    if (savingEdit) return;
    setSavingEdit(true);
    try {
      const res = await api.patch(`/posts/${post._id}`, { text: editText.trim() });
      onUpdate?.(res.data.data);
      setEditing(false);
      notify("Post updated.");
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await api.delete(`/posts/${post._id}`);
      setConfirmDelete(false);
      onDelete?.(post._id);
      notify("Post deleted.");
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setDeleting(false);
    }
  }

  async function toggleComments() {
    const next = !showComments;
    setShowComments(next);
    if (next && comments === null) {
      setLoadingComments(true);
      try {
        const res = await api.get(`/posts/${post._id}/comments`);
        setComments(res.data.data);
      } catch (err) {
        notify(errorText(err), "error");
      } finally {
        setLoadingComments(false);
      }
    }
  }

  async function submitComment(e) {
    e.preventDefault();
    if (!user) {
      notify("Sign in to comment.", "info");
      return;
    }
    const clean = commentText.trim();
    if (!clean || postingComment) return;
    setPostingComment(true);
    try {
      const res = await api.post(`/posts/${post._id}/comments`, { text: clean });
      setComments((prev) => [...(prev || []), res.data.data]);
      setCommentText("");
      onUpdate?.({
        ...post,
        commentCount: (post.commentCount || 0) + 1,
      });
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setPostingComment(false);
    }
  }

  return (
    <article className="post-card">
      <div className="post-header">
        <Link to={`/u/${post.authorUsername}`} className="post-author-link">
          <Avatar name={post.authorUsername} size={40} src={post.authorAvatarUrl} />
          <div className="tw-inline-author">
            <span className="post-author-name">@{post.authorUsername}</span>
            <BadgeCheck size={15} className="tw-verified-badge" aria-label="Verified member" />
            {post.isDemo && <small className="demo-label">Demo</small>}
            <span className="tw-meta-dot">·</span>
            <time className="post-time" dateTime={post.createdAt}>
              {ago(post.createdAt)}{post.isDemo && " · Fictional demo"}
            </time>
          </div>
        </Link>

        {isAuthor && (
          <>
            <IconButton
              size="small"
              aria-label="Post options"
              onClick={(e) => setMenuAnchor(e.currentTarget)}
            >
              <MoreHorizontal size={18} />
            </IconButton>
            <Menu
              anchorEl={menuAnchor}
              open={Boolean(menuAnchor)}
              onClose={() => setMenuAnchor(null)}
            >
              <MenuItem
                onClick={() => {
                  setMenuAnchor(null);
                  setEditText(post.text || "");
                  setEditing(true);
                }}
              >
                <Pencil size={15} style={{ marginRight: 8 }} />
                Edit post
              </MenuItem>
              <MenuItem
                onClick={() => {
                  setMenuAnchor(null);
                  setConfirmDelete(true);
                }}
                sx={{ color: "#e11d48" }}
              >
                <Trash2 size={15} style={{ marginRight: 8 }} />
                Delete post
              </MenuItem>
            </Menu>
          </>
        )}
      </div>

      {editing ? (
        <form onSubmit={saveEdit} className="post-edit-form">
          <textarea
            className="post-edit-textarea"
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            rows={3}
            maxLength={2000}
            autoFocus
          />
          <div className="post-edit-actions">
            <Button
              size="small"
              variant="text"
              onClick={() => setEditing(false)}
              disabled={savingEdit}
            >
              Cancel
            </Button>
            <Button
              size="small"
              type="submit"
              variant="contained"
              disabled={savingEdit}
            >
              {savingEdit ? "Saving…" : "Save"}
            </Button>
          </div>
        </form>
      ) : (
        post.text && <p className="post-text">{renderFormattedText(post.text)}</p>
      )}

      <PublishedAttachment post={post} />

      <div className="post-footer tw-action-bar">
        <button
          type="button"
          className={`post-action-btn ${showComments ? "active" : ""}`}
          onClick={toggleComments}
          aria-label={post.commentCount + " " + (post.commentCount === 1 ? "comment" : "comments")}
          aria-expanded={showComments}
        >
          <MessageCircle size={18} />
          <span>{post.commentCount ?? 0}</span>
        </button>

        <button
          type="button"
          className={`post-action-btn ${post.reposted ? "reposted" : ""}`}
          onClick={toggleRepost}
          disabled={reposting}
          aria-label={(post.repostCount ?? 0) + " reposts"}
          aria-pressed={post.reposted}
        >
          <Repeat2 size={18} />
          <span>{post.repostCount ?? 0}</span>
        </button>

        <button
          type="button"
          className={`post-action-btn ${post.liked ? "liked" : ""} ${likePop ? "pop" : ""}`}
          onClick={toggleLike}
          disabled={liking}
          aria-label={post.likeCount + " " + (post.likeCount === 1 ? "like" : "likes")}
          aria-pressed={post.liked}
        >
          <Heart size={18} fill={post.liked ? "currentColor" : "none"} />
          <span>{post.likeCount ?? 0}</span>
        </button>

        <div className="tw-action-right">
          <button
            type="button"
            className={`post-action-btn ${post.saved ? "saved" : ""}`}
            onClick={toggleSave}
            disabled={bookmarking}
            aria-pressed={post.saved}
            aria-label={post.saved ? "Remove bookmark" : "Bookmark post"}
          >
            <Bookmark size={17} fill={post.saved ? "currentColor" : "none"} />
          </button>

          <button
            type="button"
            className="post-action-btn"
            onClick={handleShare}
            aria-label="Share post"
          >
            <Share2 size={16} />
          </button>
        </div>
      </div>

      {showComments && (
        <div className="comments-section">
          {loadingComments ? (
            <p className="comments-muted">Loading comments…</p>
          ) : comments?.length ? (
            <ul className="comments-list">
              {comments.map((c) => (
                <li key={c._id} className="comment-item">
                  <Avatar name={c.username} size={28} />
                  <div className="comment-body">
                    <div className="comment-meta">
                      <Link to={`/u/${c.username}`} className="comment-author">
                        @{c.username}
                      </Link>
                      <span className="comment-time">{ago(c.createdAt)}</span>
                    </div>
                    <p className="comment-text">{renderFormattedText(c.text)}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="comments-muted">No comments yet. Start the conversation.</p>
          )}

          {user && (
            <form className="comment-form" onSubmit={submitComment}>
              <input
                type="text"
                className="comment-input"
                aria-label="Comment"
                placeholder="Write a comment…"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                maxLength={500}
              />
              <button
                type="submit"
                className="comment-submit"
                disabled={!commentText.trim() || postingComment}
                aria-label="Send comment"
              >
                <Send size={15} />
              </button>
            </form>
          )}
        </div>
      )}

      <Dialog
        open={confirmDelete}
        onClose={() => !deleting && setConfirmDelete(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: "14px" } }}
      >
        <DialogTitle>Delete post?</DialogTitle>
        <DialogContent>
          <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.925rem" }}>
            This action cannot be undone. Your post and any attached file will be
            removed permanently.
          </p>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setConfirmDelete(false)} disabled={deleting}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? "Deleting…" : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>
    </article>
  );
}
