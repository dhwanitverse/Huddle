import React, { useRef, useState } from "react";
import { Button, LinearProgress, Popover } from "@mui/material";
import { Image, Video, FileText, X, Send, UploadCloud, Smile } from "lucide-react";
import { Avatar } from "./Identity";
import { api, errorText } from "../services/api";
import { useSession } from "../context/Session";

const ACCEPT = {
  image: "image/jpeg,image/png,image/webp",
  video: "video/mp4,video/webm",
  document: ".pdf,.docx,.pptx",
};

const MAX_LEN = 2000;
const QUICK_EMOJIS = ["😀", "😂", "🔥", "🚀", "💡", "❤️", "👏", "🎉", "✨", "🤔", "💯", "🙌", "📸", "💻", "🎯", "⚡"];

function detectKind(file) {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  return "document";
}

export default function Composer({ onCreated, inputRef }) {
  const { user, notify } = useSession();
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [kind, setKind] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [progress, setProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [emojiAnchor, setEmojiAnchor] = useState(null);

  const fileInputRef = useRef(null);
  const picking=useRef(null);
  const localTextRef = useRef(null);
  const textareaRef = inputRef || localTextRef;

  if (!user) return null;

  function applyFile(picked, targetKind) {
    if (!picked) return;
    const resolvedKind = targetKind || detectKind(picked);
    const formats={image:["jpg","jpeg","webp","png"],video:["mp4","webm"],document:["pdf","docx","pptx"]};
    const limit={image:5,video:25,document:10}[resolvedKind];
    if(!formats[resolvedKind].includes(picked.name.split(".").at(-1).toLowerCase())||picked.size>limit*1048576)return notify("Choose "+formats[resolvedKind].join(", ")+" up to "+limit+" MB.","error");
    if(previewUrl) URL.revokeObjectURL(previewUrl);
    setKind(resolvedKind);
    setFile(picked);
    if (resolvedKind === "image" || resolvedKind === "video") {
      setPreviewUrl(URL.createObjectURL(picked));
    } else {
      setPreviewUrl(null);
    }
  }

  function handleTextChange(e) {
    setText(e.target.value);
    const el = e.target;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 260)}px`;
  }

  function triggerPick(targetKind) {
    picking.current=targetKind;
    if (fileInputRef.current) {
      fileInputRef.current.accept = ACCEPT[targetKind];
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  }

  function handleFileChange(e) {
    applyFile(e.target.files?.[0], picking.current);
  }

  function handleDragOver(e) {
    e.preventDefault();
    if (!dragging) setDragging(true);
  }

  function handleDragLeave(e) {
    e.preventDefault();
    if (e.currentTarget.contains(e.relatedTarget)) return;
    setDragging(false);
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer?.files?.[0];
    if (dropped) applyFile(dropped);
  }

  function clearAttachment() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setKind(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting || (!text.trim() && !file)) return;

    setSubmitting(true);
    setProgress(0);
    try {
      const form = new FormData();
      form.append("text", text.trim());
      if (file) {
        form.append("attachment", file);
      }
      const res = await api.post("/posts", form, {
        onUploadProgress: (evt) => {
          if (evt.total) {
            setProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      });
      setText("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
      clearAttachment();
      onCreated?.(res.data.data);
      notify("Post published.");
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setSubmitting(false);
      setProgress(0);
    }
  }

  const canPublish = (text.trim().length > 0 || Boolean(file)) && !submitting;

  return (
    <form
      className={`composer-card ${dragging ? "dragging" : ""}`}
      aria-label="Create a post"
      onSubmit={handleSubmit}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {dragging && (
        <div className="composer-drop-overlay">
          <UploadCloud size={24} />
          <span>Drop photo, video, or PDF to attach</span>
        </div>
      )}

      <div className="composer-top">
        <Avatar name={user.username} size={40} src={user.avatarUrl} />
        <textarea
          ref={textareaRef}
          className="composer-textarea"
          placeholder="What's happening?"
          value={text}
          onChange={handleTextChange}
          rows={1}
          maxLength={MAX_LEN}
          aria-label="Post text"
        />
      </div>

      {file && (
        <div className="composer-preview">
          {kind === "image" && previewUrl && (
            <img src={previewUrl} alt="Attachment preview" className="preview-media" />
          )}
          {kind === "video" && previewUrl && (
            <><video src={previewUrl} controls playsInline className="preview-media" /><small>{file.name}</small></>
          )}
          {kind === "document" && (
            <div className="preview-doc">
              <FileText size={18} />
              <span className="preview-doc-name">{file.name}</span>
              <span className="preview-doc-size">
                {(file.size / 1024).toFixed(0)} KB
              </span>
            </div>
          )}
          <button
            type="button"
            className="preview-remove"
            onClick={clearAttachment}
            aria-label="Remove attachment"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {submitting && progress > 0 && (
        <LinearProgress
          variant="determinate"
          value={progress}
          sx={{
            mt: 1.5,
            borderRadius: 4,
            height: 4,
            bgcolor: "var(--surface-subtle)",
            "& .MuiLinearProgress-bar": { bgcolor: "var(--accent)" },
          }}
        />
      )}

      <div className="composer-actions">
        <div className="composer-attach-group">
          <button
            type="button"
            className="attach-btn"
            onClick={() => triggerPick("image")}
            disabled={submitting}
            title="Attach photo" aria-label="Photo"
          >
            <Image size={18} />
            <span>Photo</span>
          </button>
          <button
            type="button"
            className="attach-btn"
            onClick={() => triggerPick("video")}
            disabled={submitting}
            title="Attach video" aria-label="Video"
          >
            <Video size={18} />
            <span>Video</span>
          </button>
          <button
            type="button"
            className="attach-btn"
            onClick={() => triggerPick("document")}
            disabled={submitting}
            title="Attach document" aria-label="Document"
          >
            <FileText size={18} />
            <span>Document</span>
          </button>
          <button
            type="button"
            className="attach-btn"
            onClick={(e) => setEmojiAnchor(e.currentTarget)}
            disabled={submitting}
            title="Add emoji"
            aria-label="Add emoji"
          >
            <Smile size={18} />
          </button>
          <Popover
            open={Boolean(emojiAnchor)}
            anchorEl={emojiAnchor}
            onClose={() => setEmojiAnchor(null)}
            anchorOrigin={{ vertical: "top", horizontal: "left" }}
            transformOrigin={{ vertical: "bottom", horizontal: "left" }}
            PaperProps={{ sx: { p: 1, borderRadius: "12px" } }}
          >
            <div className="emoji-grid">
              {QUICK_EMOJIS.map((em) => (
                <button
                  key={em}
                  type="button"
                  className="emoji-btn"
                  onClick={() => {
                    setText((t) => (t + em).slice(0, MAX_LEN));
                    setEmojiAnchor(null);
                    textareaRef.current?.focus();
                  }}
                >
                  {em}
                </button>
              ))}
            </div>
          </Popover>
          <input
            ref={fileInputRef}
            type="file"
            hidden
            onChange={handleFileChange}
          />
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {text.length > 0 && (
            <span
              className={`composer-char-count ${
                text.length > MAX_LEN - 100 ? "warn" : ""
              }`}
            >
              {text.length}/{MAX_LEN}
            </span>
          )}
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={!canPublish}
            disableElevation
            sx={{
              textTransform: "none",
              fontWeight: 700,
              borderRadius: "999px",
              px: 2.5,
              py: 0.75,
              fontSize: "0.875rem",
            }}
          >
            {submitting ? "Publishing…" : "Publish post"}
          </Button>
        </div>
      </div>
    </form>
  );
}
