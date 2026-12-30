import React, { useEffect, useState } from "react";
import { ImageOff } from "lucide-react";

/*
 * A catalogue photo that cannot 404 into a broken-image icon.
 *
 * Fifty-three accessory rows once pointed at `.jpg` paths while the files ship
 * as `.webp`, so the storefront showed alt text and a torn-image glyph on those
 * cards and on the product page. The data is fixed, but a photo can still go
 * missing (a renamed file, a row copied without its image), and a shopper
 * should see a calm placeholder instead of a browser error.
 */
export default function Photo({
  src,
  alt,
  className = "",
  label = "Photo coming soon",
  ...rest
}) {
  const [failed, setFailed] = useState(!src);

  useEffect(() => {
    setFailed(!src);
  }, [src]);

  if (failed) {
    return (
      <span
        className={`photoMissing ${className}`.trim()}
        role="img"
        aria-label={`${alt} — ${label.toLowerCase()}`}
      >
        <ImageOff aria-hidden="true" />
        <small>{label}</small>
      </span>
    );
  }

  return (
    <img
      {...rest}
      className={className || undefined}
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
    />
  );
}
