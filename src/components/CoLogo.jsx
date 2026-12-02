import { useState } from "react";

/* Company / institution logo from the portfolio API (Cloudinary URLs are resized on the fly).
   Renders nothing when there is no logo or it fails to load. */
export default function CoLogo({ src, alt = "", className = "co-logo", size = 96 }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;
  const url = String(src).includes("/image/upload/")
    ? String(src).replace("/image/upload/", `/image/upload/c_fit,w_${size},h_${size},q_auto,f_auto/`)
    : src;
  return <img className={className} src={url} alt={alt} loading="lazy" onError={() => setFailed(true)} />;
}
