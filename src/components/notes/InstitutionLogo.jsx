'use client';

import React, { useEffect, useState } from 'react';
import { getInstitutionInitials, pickLogoUrl } from '../../lib/institutionLogo';

/**
 * College/university logo with an initials fallback.
 *
 * Renders `logo_url` (or `logoUrl`) as a lazy-loaded, object-contain image
 * with alt={name}; when the URL is missing/unusable or the image fails to
 * load, the same-sized box shows the institution's initials instead, so
 * cards, dropdowns and headers never shift layout. Size/radius/fontSize let
 * each surface keep its existing badge dimensions; omit size to let a
 * className's CSS (including mobile media queries) control the box.
 */
export default function InstitutionLogo({
  name,
  logoUrl,
  logo_url,
  size,
  radius,
  fontSize,
  className,
  style,
}) {
  const src = pickLogoUrl(logoUrl, logo_url);
  const [failed, setFailed] = useState(false);

  // A new logo (e.g. dropdown options changing) gets a fresh chance to load.
  useEffect(() => {
    setFailed(false);
  }, [src]);

  const box = {
    ...(size ? { width: size, height: size } : null),
    ...(radius != null ? { borderRadius: radius } : null),
    flexShrink: 0,
    boxSizing: 'border-box',
    ...style,
  };

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name || ''}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={className}
        style={{
          ...box,
          display: 'block',
          objectFit: 'contain',
          padding: size ? (size >= 72 ? 8 : 4) : '8%',
          backgroundColor: 'var(--surface, #ffffff)',
          border: '1px solid var(--border, rgba(0, 180, 216, 0.2))',
        }}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={className}
      style={{
        ...box,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--green-dim, rgba(0, 180, 216, 0.12))',
        color: 'var(--green, #00b4d8)',
        border: '1px solid rgba(0, 180, 216, 0.2)',
        fontFamily: 'var(--font-display, inherit)',
        fontWeight: 800,
        fontSize: fontSize || (size ? Math.max(11, Math.round(size * 0.36)) : undefined),
        lineHeight: 1,
        userSelect: 'none',
      }}
    >
      {getInstitutionInitials(name)}
    </span>
  );
}
