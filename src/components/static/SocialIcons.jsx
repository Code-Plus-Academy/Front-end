'use client';

// Proper social-media icons for builder/team cards (founder feedback
// 2026-12-25: replace text abbreviations like EM/IG/GI/TW with real icons,
// shown only for profiles actually added for that person).
// Keys are normalised from the builders API socials object; unknown keys
// (e.g. cpaUsername, handled separately as an @handle link) are skipped so
// no icon ever points at an invented or broken destination.

const PATHS = {
  linkedin: 'M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45z',
  instagram: 'M12 2.16c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.64.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16zM12 0C8.74 0 8.33.01 7.05.07 2.7.27.27 2.69.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.2 4.36 2.62 6.78 6.98 6.98C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c4.35-.2 6.78-2.62 6.98-6.98.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95C23.73 2.7 21.31.27 16.95.07 15.67.01 15.26 0 12 0zm0 5.84A6.16 6.16 0 1 0 18.16 12 6.16 6.16 0 0 0 12 5.84zm0 10.15A4 4 0 1 1 16 12a4 4 0 0 1-4 3.99zm6.4-11.85a1.44 1.44 0 1 0 1.44 1.44 1.44 1.44 0 0 0-1.44-1.44z',
  github: 'M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55v-2.15c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.72-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.12 3.05.74.81 1.18 1.83 1.18 3.09 0 4.41-2.68 5.38-5.24 1.27.41.79 1.22.79 2.47v3.66c0 .3.2.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z',
  x: 'M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64z',
};

const LABELS = {
  linkedin: 'LinkedIn', instagram: 'Instagram', github: 'GitHub',
  x: 'X', email: 'Email', website: 'Website',
};

export function socialKind(key = '') {
  const k = String(key).toLowerCase().replace(/[^a-z]/g, '');
  if (k === 'linkedin') return 'linkedin';
  if (k === 'instagram') return 'instagram';
  if (k === 'github') return 'github';
  if (k === 'twitter' || k === 'x') return 'x';
  if (k === 'email' || k === 'mail') return 'email';
  if (k === 'website' || k === 'web' || k === 'url' || k === 'portfolio' || k === 'site') return 'website';
  return null;
}

// Ordered, de-duplicated [{kind, href, label}] for profiles actually present.
export function socialLinksFor(socials = {}) {
  const order = ['linkedin', 'instagram', 'github', 'x', 'email', 'website'];
  const found = {};
  Object.entries(socials || {}).forEach(([key, value]) => {
    const kind = socialKind(key);
    const v = typeof value === 'string' ? value.trim() : '';
    if (!kind || !v || found[kind]) return;
    found[kind] = kind === 'email' && !v.startsWith('mailto:') ? `mailto:${v}` : v;
  });
  return order.filter((kind) => found[kind])
    .map((kind) => ({ kind, href: found[kind], label: LABELS[kind] }));
}

export function SocialIcon({ kind, size = 17 }) {
  if (kind === 'email') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <rect x="2.5" y="5" width="19" height="14" rx="2.5" />
        <path d="m3.5 7 8.5 6 8.5-6" />
      </svg>
    );
  }
  if (kind === 'website') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <circle cx="12" cy="12" r="9.5" />
        <path d="M2.5 12h19M12 2.5c2.6 2.7 3.9 5.9 3.9 9.5s-1.3 6.8-3.9 9.5c-2.6-2.7-3.9-5.9-3.9-9.5S9.4 5.2 12 2.5z" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      <path d={PATHS[kind]} />
    </svg>
  );
}

// Icon-only link; stops propagation so it never triggers card navigation.
export function SocialIconLink({ link, name, className }) {
  const external = /^https?:\/\//.test(link.href);
  return (
    <a
      className={className}
      href={link.href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noreferrer' : undefined}
      aria-label={link.kind === 'email' ? `Email ${name}` : `${name} on ${link.label}`}
      title={link.label}
      onClick={(e) => e.stopPropagation()}
    >
      <SocialIcon kind={link.kind} />
    </a>
  );
}
