import { useRef, useState } from "react";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import { uploadImage } from "../api.js";

/** Uploads a photo to the admin API and reports back its URL. */
export default function ImageUpload({ label, value, onChange, small = false, required = false }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const onFile = async (file) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be 5 MB or smaller.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const { url } = await uploadImage(file);
      onChange(url);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="field">
      <span>{label}{required ? " *" : ""}</span>
      <div
        className={`upload ${small ? "small" : ""}`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          onFile(e.dataTransfer.files?.[0]);
        }}
      >
        <div className="preview">
          {value ? <img src={value} alt={`${label} preview`} /> : <ImagePlus size={34} aria-hidden="true" />}
        </div>
        <div className="btn-row">
          <button type="button" className="btn small" onClick={() => inputRef.current?.click()} disabled={busy}>
            <Upload size={14} /> {busy ? "Uploading…" : value ? "Replace" : "Upload"}
          </button>
          {value ? (
            <button type="button" className="btn small ghost" onClick={() => onChange("")} aria-label={`Remove ${label}`}>
              <Trash2 size={14} />
            </button>
          ) : null}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,.avif"
          hidden
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        <small className="subtle" style={{ display: "block", marginTop: 8 }}>JPEG, PNG, WebP or AVIF, up to 5 MB. Drag &amp; drop works too.</small>
        {error ? <div className="alert error" style={{ margin: "8px 0 0" }}>{error}</div> : null}
      </div>
    </div>
  );
}
