import { useRef, useState } from "react";
import { Clapperboard, Trash2, Upload } from "lucide-react";
import { uploadVideo } from "../api.js";
import { useAuth } from "../auth.jsx";

const DEFAULT_MAX_MB = 20;

/**
 * Uploads a video to the admin API and reports back its URL; the preview plays on hover.
 * Used for product hover clips (default 20 MB limit) and Showcase Videos (`maxMb={50}`).
 * The server's own cap is in app/api/uploads/video/route.js.
 */
export default function VideoUpload({ label, value, onChange, hint, maxMb = DEFAULT_MAX_MB }) {
  const MAX_MB = maxMb;
  const { storeUrl } = useAuth();
  const inputRef = useRef(null);
  const videoRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Clips shipped in the storefront's public/videos folder live on the store, not here.
  const previewSrc = value && value.startsWith("/videos/") ? `${storeUrl}${value}` : value;

  const onFile = async (file) => {
    if (!file) return;
    if (!["video/mp4", "video/webm"].includes(file.type)) {
      setError("Choose an MP4 or WebM video.");
      return;
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      setError(`Video must be ${MAX_MB} MB or smaller. Trim it to a few seconds or export it at a lower quality.`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { url } = await uploadVideo(file);
      onChange(url);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const play = () => videoRef.current?.play().catch(() => {});
  const stop = () => {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    video.currentTime = 0;
  };

  return (
    <div className="field">
      <span>{label}</span>
      <div
        className="upload small"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          onFile(e.dataTransfer.files?.[0]);
        }}
      >
        <div className={`preview video-preview ${previewSrc ? "has-video" : ""}`} onMouseEnter={play} onMouseLeave={stop}>
          {previewSrc ? (
            <>
              <video ref={videoRef} key={previewSrc} src={previewSrc} muted loop playsInline preload="metadata" aria-label={`${label} preview`} />
              <em className="video-hint">Hover to preview</em>
            </>
          ) : (
            <Clapperboard size={34} aria-hidden="true" />
          )}
        </div>
        <div className="btn-row">
          <button type="button" className="btn small" onClick={() => inputRef.current?.click()} disabled={busy}>
            <Upload size={14} /> {busy ? "Uploading…" : value ? "Replace" : "Upload"}
          </button>
          {value ? (
            <button type="button" className="btn small ghost" onClick={() => onChange("")} aria-label={`Remove ${label}`} disabled={busy}>
              <Trash2 size={14} />
            </button>
          ) : null}
        </div>
        <input ref={inputRef} type="file" accept="video/mp4,video/webm" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        <small className="subtle" style={{ display: "block", marginTop: 8 }}>
          MP4 or WebM, up to {MAX_MB} MB.{" "}
          {hint ?? "A silent 3–8 second vertical clip works best. Plays when shoppers hover the product card; without one, the hover image is shown instead."}
        </small>
        {error ? <div className="alert error" style={{ margin: "8px 0 0" }}>{error}</div> : null}
      </div>
    </div>
  );
}
