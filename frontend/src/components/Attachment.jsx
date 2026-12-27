import { BRAND } from "../config/brand";
import React, { useEffect, useRef, useState } from "react";
import { Dialog, DialogTitle, DialogContent, IconButton } from "@mui/material";
import {
  Download,
  FileText,
  Maximize2,
  X,
  Eye,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { api, imageSrc } from "../services/api";

export const attachmentTypes = {
  image: { label: "Photo", extensions: ["jpg", "jpeg", "png", "webp"], limit: 5 },
  video: { label: "Video", extensions: ["mp4", "webm"], limit: 25 },
  document: { label: "Document", extensions: ["pdf", "docx", "pptx"], limit: 10 },
};

export function fileSize(bytes) {
  return bytes >= 1048576
    ? (bytes / 1048576).toFixed(1) + " MB"
    : Math.max(1, Math.ceil(bytes / 1024)) + " KB";
}

function PdfSlideViewer({
  previewUrl,
  slides,
  name,
  pageCount,
  height = "460px",
  compact = false,
}) {
  const [page, setPage] = useState(1);

  const total = pageCount || (slides?.length ? slides.length : null);
  const isFirst = page <= 1;
  const isLast = total ? page >= total : false;
  const prev = () => setPage((p) => Math.max(1, p - 1));
  const next = () => setPage((p) => (total ? Math.min(total, p + 1) : p + 1));

  const activeSlide = slides?.find((s) => s.page === page);

  return (
    <div
      className={`pdfSlideContainer ${compact ? "pdfHtmlCompact" : "pdfHtmlExpanded"}`}
      style={!compact && !activeSlide ? { height } : undefined}
    >
      {activeSlide ? (
        <div className="pdfSlidePaper">
          <div className="pdfSlideBanner">{BRAND.name} · COMMUNITY DOCUMENT</div>
          <div className="pdfSlideContent">
            {activeSlide.lines.map((line, i) => {
              if (i === 0) {
                return (
                  <h4 key={i} className="pdfSlideTitle">
                    {line}
                  </h4>
                );
              }
              if (i === 1 && page === 1 && !/^\d+\./.test(line)) {
                return (
                  <p key={i} className="pdfSlideSubtitle">
                    {line}
                  </p>
                );
              }
              if (/^\d+\.|^Section [A-Z]:|^Why |^Recommended /.test(line)) {
                return (
                  <h5 key={i} className="pdfSlideHeading">
                    {line}
                  </h5>
                );
              }
              return (
                <div key={i} className="pdfSlideBullet">
                  <span className="pdfSlideDot" />
                  <span>{line}</span>
                </div>
              );
            })}
          </div>
          <div className="pdfSlideFooter">
            <span>
              Page {page} of {total}
            </span>
            <span>Shared on {BRAND.name}</span>
          </div>
        </div>
      ) : (
        <iframe
          key={page}
          src={`${previewUrl}#page=${page}&toolbar=0&navpanes=0&scrollbar=0&view=Fit`}
          title={`${name} - Page ${page}`}
          className="pdfInlineFrame"
          scrolling="no"
          loading="lazy"
        />
      )}

      <button
        type="button"
        className="pdfSlideBtn prev"
        onClick={prev}
        disabled={isFirst}
        aria-label="Previous page"
      >
        <ChevronLeft size={20} />
      </button>

      <button
        type="button"
        className="pdfSlideBtn next"
        onClick={next}
        disabled={isLast}
        aria-label="Next page"
      >
        <ChevronRight size={20} />
      </button>

      <div className="pdfPageBar">
        <button
          type="button"
          className="pdfPageMiniBtn"
          onClick={prev}
          disabled={isFirst}
          aria-label="Previous page"
        >
          Prev
        </button>
        <span className="pdfPageIndicator">
          {total ? `${page} / ${total}` : `Page ${page}`}
        </span>
        <button
          type="button"
          className="pdfPageMiniBtn"
          onClick={next}
          disabled={isLast}
          aria-label="Next page"
        >
          Next
        </button>
      </div>
    </div>
  );
}

export function DocumentCard({ name, size, mime, download, previewUrl, slidesUrl }) {
  const [open, setOpen] = useState(false);
  const [pageCount, setPageCount] = useState(null);
  const [slides, setSlides] = useState([]);
  const ext = (name?.split(".").at(-1) || "FILE").toUpperCase();
  const isPdf = ext === "PDF" || mime === "application/pdf";

  useEffect(() => {
    if (!isPdf || !slidesUrl) return;
    let active = true;
    fetch(slidesUrl)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json?.data) return;
        if (json.data.pageCount) setPageCount(json.data.pageCount);
        if (Array.isArray(json.data.slides)) setSlides(json.data.slides);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isPdf, slidesUrl]);

  return (
    <div className="documentWrapper">
      {name && !isPdf && (
        <div className="documentCard">
          <span className="documentIcon">
            <FileText size={22} />
          </span>
          <div className="attachmentDetails">
            <strong title={name}>{name}</strong>
            <small>{ext} · {Math.max(1,Math.ceil(size/1024))} KB</small>
          </div>
          <div className="documentActions">
            {previewUrl && (
              <button
                type="button"
                className="docActionBtn"
                onClick={() => setOpen(true)}
                aria-label={"Preview " + name}
              >
                <Eye size={15} />
                <span>View</span>
              </button>
            )}
            {download && (
              <a
                className="download"
                href={download}
                aria-label={"Download " + name}
                download
              >
                <Download size={15} />
                <span>Download</span>
              </a>
            )}
          </div>
        </div>
      )}

      {isPdf && previewUrl && (
        <PdfSlideViewer
          previewUrl={previewUrl}
          slides={slides}
          name={name}
          pageCount={pageCount}
          compact
        />
      )}

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: "16px",
            maxHeight: "92vh",
            display: "flex",
            flexDirection: "column",
            backgroundColor: "var(--surface)",
            color: "var(--text)",
            margin: "12px",
            width: "calc(100% - 24px)",
          },
        }}
      >
        <DialogTitle
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid var(--border)",
            py: 1.5,
            px: 2,
            gap: 1,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
            <FileText size={18} style={{ flexShrink: 0 }} />
            <span
              style={{
                fontWeight: 600,
                fontSize: "0.92rem",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {name}
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
            {download && (
              <a className="download" href={download} download>
                <Download size={15} />
                <span>Download</span>
              </a>
            )}
            <IconButton onClick={() => setOpen(false)} size="small" aria-label="Close preview">
              <X size={18} />
            </IconButton>
          </div>
        </DialogTitle>
        <DialogContent sx={{ p: 0, overflow: "auto" }}>
          {isPdf && previewUrl ? (
            <PdfSlideViewer
              previewUrl={previewUrl}
              slides={slides}
              name={name}
              pageCount={pageCount}
              height="72vh"
            />
          ) : (
            <div style={{ padding: "40px 28px", textAlign: "center" }}>
              <FileText size={40} style={{ color: "var(--accent)", marginBottom: 12 }} />
              <h3 style={{ margin: "0 0 8px" }}>{name}</h3>
              <p style={{ margin: "0 0 20px", color: "var(--text-muted)", fontSize: "0.9rem" }}>
                Inline preview is built in for PDF documents. Download this {ext} file
                to view it in full fidelity.
              </p>
              {download && (
                <a className="download" href={download} download>
                  <Download size={15} />
                  <span>Download {ext}</span>
                </a>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function getYouTubeInfo(url = "") {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");
    let id = "";
    if (host === "youtu.be") {
      id = u.pathname.slice(1).split("/")[0];
    } else if (host === "youtube.com" || host === "m.youtube.com") {
      if (u.pathname.startsWith("/shorts/")) {
        id = u.pathname.split("/shorts/")[1].split("/")[0];
      } else if (u.pathname.startsWith("/embed/")) {
        id = u.pathname.split("/embed/")[1].split("/")[0];
      } else {
        id = u.searchParams.get("v") || "";
      }
    }
    if (/^[a-zA-Z0-9_-]{11}$/.test(id)) {
      const params = new URLSearchParams({ rel: "0", modestbranding: "1", autoplay: "1" });
      const start = u.searchParams.get("start");
      const end = u.searchParams.get("end");
      if (start && /^\d+$/.test(start)) params.set("start", start);
      if (end && /^\d+$/.test(end)) params.set("end", end);
      return {
        id,
        thumbUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`,
      };
    }
  } catch {
    return null;
  }
  return null;
}

function LiteYouTube({ info, title }) {
  const watchUrl = `https://www.youtube.com/watch?v=${info.id}`;

  return (
    <a
      href={watchUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="ytFacadeBtn"
      aria-label={`Watch video on YouTube: ${title || "YouTube clip"}`}
    >
      <img
        src={info.thumbUrl}
        alt={title || "Video thumbnail"}
        className="ytFacadeThumb"
        loading="lazy"
      />
      <span className="ytFacadePlay" aria-hidden="true">
        <svg viewBox="0 0 68 48" width="60" height="42">
          <path
            d="M66.52,7.74c-0.78-2.93-2.49-5.41-5.42-6.19C55.79,.13,34,0,34,0S12.21,.13,6.9,1.55C3.97,2.33,2.27,4.81,1.48,7.74C0.06,13.05,0,24,0,24s0.06,10.95,1.48,16.26c0.78,2.93,2.49,5.41,5.42,6.19C12.21,47.87,34,48,34,48s21.79-0.13,27.1-1.55c2.93-0.78,4.64-3.26,5.42-6.19C67.94,34.95,68,24,68,24S67.94,13.05,66.52,7.74z"
            fill="#f00"
          />
          <path d="M 45,24 27,14 27,34" fill="#fff" />
        </svg>
      </span>
    </a>
  );
}

function InlineVideo({ src, label }) {
  const ref = useRef(null);

  useEffect(() => {
    const video = ref.current;
    if (!video || typeof IntersectionObserver === "undefined") return;
    let inView = false;
    function syncPlayback() {
      if (inView && !document.hidden) {
        // A browser may require a gesture. Native controls remain available.
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      const visible = entry.intersectionRatio >= 0.6;
      if (visible === inView) return;
      inView = visible;
      syncPlayback();
    }, { threshold: 0.6 });
    observer.observe(video);
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      video.pause();
    };
  }, [src]);

  return <video ref={ref} className="postVideo" controls muted playsInline preload="metadata" aria-label={label} src={src}/>;
}

function LightboxPhoto({ url, alt }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <img
        className="photo photo-clickable"
        loading="lazy"
        src={url}
        alt={alt}
        onClick={() => setOpen(true)}
      />
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth="lg"
        PaperProps={{
          sx: {
            backgroundColor: "rgba(9, 9, 11, 0.96)",
            borderRadius: "12px",
            boxShadow: "none",
            overflow: "hidden",
            position: "relative",
          },
        }}
      >
        <IconButton
          onClick={() => setOpen(false)}
          aria-label="Close image preview"
          sx={{
            position: "absolute",
            top: 10,
            right: 10,
            color: "#ffffff",
            bgcolor: "rgba(24, 24, 27, 0.72)",
            "&:hover": { bgcolor: "rgba(24, 24, 27, 0.9)" },
          }}
        >
          <X size={20} />
        </IconButton>
        <img
          src={url}
          alt={alt}
          style={{
            display: "block",
            maxWidth: "90vw",
            maxHeight: "88vh",
            objectFit: "contain",
          }}
        />
      </Dialog>
    </>
  );
}

export function PublishedAttachment({ post }) {
  const a = post.attachment;
  const base = api.defaults.baseURL.replace(/\/$/, "");
  if (a?.kind === "document") {
    return (
      <DocumentCard
        {...a}
        download={`${base}/posts/${post._id}/download`}
        previewUrl={`${base}/posts/${post._id}/preview`}
        slidesUrl={`${base}/posts/${post._id}/slides`}
      />
    );
  }
  if (a?.kind === "video") {
    const ytInfo = getYouTubeInfo(a.url);
    if (ytInfo) {
      return <LiteYouTube info={ytInfo} title={a.name || "Video post"} />;
    }
    return <InlineVideo label={a.name} src={imageSrc(a.url)} />;
  }
  const url = a?.url || post.imageUrl;
  return url ? (
    <LightboxPhoto
      url={imageSrc(url)}
      alt={"Photo shared by " + post.authorUsername}
    />
  ) : null;
}

