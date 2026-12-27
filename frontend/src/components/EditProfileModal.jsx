import React, { useEffect, useRef, useState } from "react";
import { Dialog, IconButton } from "@mui/material";
import { X, Camera } from "lucide-react";
import { Avatar } from "./Identity";
import { api, errorText, imageSrc } from "../services/api";
import { useSession } from "../context/Session";

export default function EditProfileModal({ open, onClose, profile, onSaved }) {
  const { setUser, notify } = useSession();
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [bannerUrl, setBannerUrl] = useState(null);

  // Interactive banner cropper state (zero-dependency HTML5 canvas)
  const [cropSrc, setCropSrc] = useState(null);
  const [cropZoom, setCropZoom] = useState(1);
  const [cropOffset, setCropOffset] = useState({ x: 0, y: 0 });
  const dragStartRef = useRef(null);
  const cropImgRef = useRef(null);
  const cropBoxRef = useRef(null);

  const avatarInputRef = useRef(null);
  const bannerInputRef = useRef(null);

  useEffect(() => {
    if (open && profile) {
      setDisplayName(profile.displayName || "");
      setBio(profile.bio || "");
      setLocation(profile.location || "");
      setWebsite(profile.website || "");
      setAvatarUrl(profile.avatarUrl || null);
      setBannerUrl(profile.bannerUrl || null);
    }
  }, [open, profile]);

  async function uploadAvatar(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const form = new FormData();
      form.append("avatar", file);
      const res = await api.post("/users/me/avatar", form);
      const updated = res.data.data;
      setAvatarUrl(updated.avatarUrl);
      setUser(updated);
      onSaved?.(updated);
      notify("Profile photo updated.");
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  }

  function pickBanner(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (cropSrc) URL.revokeObjectURL(cropSrc);
    const url = URL.createObjectURL(file);
    setCropSrc(url);
    setCropZoom(1);
    setCropOffset({ x: 0, y: 0 });
    if (bannerInputRef.current) bannerInputRef.current.value = "";
  }

  function handleCropPointerDown(e) {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      x: e.clientX - cropOffset.x,
      y: e.clientY - cropOffset.y,
    };
  }

  function handleCropPointerMove(e) {
    if (!dragStartRef.current) return;
    setCropOffset({
      x: e.clientX - dragStartRef.current.x,
      y: e.clientY - dragStartRef.current.y,
    });
  }

  function handleCropPointerUp() {
    dragStartRef.current = null;
  }

  function cancelCrop() {
    if (cropSrc) URL.revokeObjectURL(cropSrc);
    setCropSrc(null);
  }

  async function applyCropAndUpload() {
    const img = cropImgRef.current;
    const box = cropBoxRef.current;
    if (!img || !box) return;
    setUploadingBanner(true);
    try {
      const boxRect = box.getBoundingClientRect();
      const outW = 1200;
      const outH = 400;
      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d");

      const coverScale = Math.max(
        boxRect.width / img.naturalWidth,
        boxRect.height / img.naturalHeight,
      );
      const scale = coverScale * cropZoom;
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      const drawX = (boxRect.width - drawW) / 2 + cropOffset.x;
      const drawY = (boxRect.height - drawH) / 2 + cropOffset.y;

      const ratioX = outW / boxRect.width;
      const ratioY = outH / boxRect.height;

      ctx.fillStyle = "#18181b";
      ctx.fillRect(0, 0, outW, outH);
      ctx.drawImage(
        img,
        drawX * ratioX,
        drawY * ratioY,
        drawW * ratioX,
        drawH * ratioY,
      );

      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.92),
      );
      if (!blob) throw new Error("Could not crop image.");
      const form = new FormData();
      form.append("banner", blob, "banner.jpg");
      const res = await api.post("/users/me/banner", form);
      const updated = res.data.data;
      setBannerUrl(updated.bannerUrl);
      setUser(updated);
      onSaved?.(updated);
      cancelCrop();
      notify("Banner cropped & updated!");
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setUploadingBanner(false);
    }
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.patch("/users/me", {
        displayName: displayName.trim(),
        bio: bio.trim(),
        location: location.trim(),
        website: website.trim(),
      });
      const updated = res.data.data;
      setUser(updated);
      onSaved?.(updated);
      notify("Profile saved.");
      onClose();
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: "20px",
          backgroundColor: "var(--surface)",
          color: "var(--text)",
          border: "1px solid var(--border)",
          overflow: "hidden",
          margin: "16px",
          width: "calc(100% - 32px)",
        },
      }}
    >
      <form onSubmit={handleSave}>
        <div className="ep-header">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <IconButton size="small" onClick={onClose} aria-label="Close">
              <X size={18} />
            </IconButton>
            <h2>Edit profile</h2>
          </div>
          <button type="submit" className="ep-save-btn" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </button>
        </div>

        <div className="ep-body">
          {/* Editable Cover Banner or Cropper */}
          {cropSrc ? (
            <div className="ep-cropper-wrap">
              <div
                ref={cropBoxRef}
                className="ep-cropper-box"
                onPointerDown={handleCropPointerDown}
                onPointerMove={handleCropPointerMove}
                onPointerUp={handleCropPointerUp}
                onPointerCancel={handleCropPointerUp}
              >
                <img
                  ref={cropImgRef}
                  src={cropSrc}
                  alt="Crop banner"
                  draggable={false}
                  style={{
                    transform: `translate(calc(-50% + ${cropOffset.x}px), calc(-50% + ${cropOffset.y}px)) scale(${cropZoom})`,
                  }}
                />
                <span className="ep-crop-hint">Drag to reposition</span>
              </div>
              <div className="ep-crop-controls">
                <label className="ep-zoom-label">
                  <span>Zoom</span>
                  <input
                    type="range"
                    min="1"
                    max="3"
                    step="0.05"
                    value={cropZoom}
                    onChange={(e) => setCropZoom(Number(e.target.value))}
                  />
                </label>
                <div style={{ display: "flex", gap: 8 }}>
                  <button
                    type="button"
                    className="ep-crop-btn secondary"
                    onClick={cancelCrop}
                    disabled={uploadingBanner}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="ep-crop-btn primary"
                    onClick={applyCropAndUpload}
                    disabled={uploadingBanner}
                  >
                    {uploadingBanner ? "Saving…" : "Apply"}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div
              className="ep-banner"
              style={
                bannerUrl
                  ? { backgroundImage: `url(${imageSrc(bannerUrl)})` }
                  : undefined
              }
            >
              <button
                type="button"
                className="ep-cam-btn"
                onClick={() => bannerInputRef.current?.click()}
                disabled={uploadingBanner}
                aria-label="Upload cover photo"
                title="Upload cover photo"
              >
                <Camera size={18} />
              </button>
              <input
                ref={bannerInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={pickBanner}
              />
            </div>
          )}

          {/* Overlapping Editable Avatar */}
          <div className="ep-avatar-row">
            <div className="ep-avatar-wrap">
              <Avatar name={profile?.username} size={88} src={avatarUrl} />
              <button
                type="button"
                className="ep-cam-btn ep-avatar-cam"
                onClick={() => avatarInputRef.current?.click()}
                disabled={uploadingAvatar}
                aria-label="Upload profile photo"
                title="Upload profile photo"
              >
                <Camera size={18} />
              </button>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={uploadAvatar}
              />
            </div>
          </div>

          {/* Form Fields */}
          <div className="ep-fields">
            <div className="ep-field">
              <label htmlFor="ep-name">Name</label>
              <input
                id="ep-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                maxLength={50}
                placeholder={profile?.username || "Your display name"}
              />
              <small>{displayName.length} / 50</small>
            </div>

            <div className="ep-field">
              <label htmlFor="ep-bio">Bio</label>
              <textarea
                id="ep-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={160}
                placeholder="Tell the community about yourself…"
              />
              <small>{bio.length} / 160</small>
            </div>

            <div className="ep-field-row">
              <div className="ep-field">
                <label htmlFor="ep-location">Location</label>
                <input
                  id="ep-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  maxLength={30}
                  placeholder="City, Country"
                />
                <small>{location.length} / 30</small>
              </div>

              <div className="ep-field">
                <label htmlFor="ep-website">Website</label>
                <input
                  id="ep-website"
                  type="text"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  maxLength={92}
                  placeholder="https://yoursite.com"
                />
                <small>{website.length} / 92</small>
              </div>
            </div>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
