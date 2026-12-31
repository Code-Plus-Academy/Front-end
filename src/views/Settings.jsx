import { useState, useEffect, useRef, useCallback } from "react";
import { useTheme } from '../context/ThemeContext';
import { DARK, LIGHT } from '../styles/tokens';
import GlobalStyles from '../components/shared/GlobalStyles';
import api, { clearStoredAuthCredentials } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { 
  LogOut, 
  Globe, 
  Smartphone, 
  Laptop, 
  Shield, 
  ShieldCheck, 
  KeyRound,
  ArrowLeft,
  Camera,
  User,
  AtSign,
  MapPin,
  Link2,
  X,
  Check,
  Layers,
  Plus,
  Star
} from 'lucide-react';
import TwoFactorModal from '../components/auth/TwoFactorModal';
import ConfirmationDialog from '../components/ui/ConfirmationDialog';
import { enrollMFA, unenrollMFA, getMFAFactors, regenerateRecoveryCodes } from '../lib/mfa';
import Cropper from 'react-easy-crop';
import AutosuggestInput from '../components/shared/AutosuggestInput';
import { validateEducation, validateCertification } from '../utils/validation';
import { INPUT_LIMITS, LINK_PLATFORMS, clampInput, sanitizeBio, sanitizeSkills, validatePlatformLink, validateUsername } from '../lib/inputLimits';
import BrandIcon from '../components/profile/BrandIcon';
import LinkEditorSheet from '../components/profile/LinkEditorSheet';

// ─── CPA BRAND THEME ─────────────────────────────────────────────────────────
// Extracted from Code Plus Academy login screen reference
const THEMES = {
  dark: {
    // Backgrounds — pure black terminal feel matching login bg
    bg: "#050507",           // true black app bg
    bg2: "#0b0b0f",          // near-black panel
    bg3: "#111218",          // graphite card surfaces
    // Cards
    card: "rgba(255,255,255,0.03)",
    cardSolid: "#111218",
    cardHover: "rgba(138,43,255,0.07)",
    cardBorder: "rgba(255,255,255,0.08)",
    sep: "rgba(255,255,255,0.07)",
    glass: "rgba(5,5,7,0.92)",
    // CPA Brand Purple — electric #8A2BFF from login CTA
    accent: "#8a2bff",
    accent2: "#4da3ff",      // deep blue secondary glow from login
    accentAlt: "#6200ea",
    accentSoft: "rgba(138,43,255,0.13)",
    accentGlow: "rgba(138,43,255,0.38)",
    // Neon highlights
    neon: "#b47aff",         // neon violet — hover/active text
    neon2: "#4da3ff",        // blue accent
    neonCyan: "#00e5ff",
    // Typography
    text: "#f5f5f7",         // white headings from login
    text2: "#9ca0ae",        // muted gray body text from login
    text3: "#3c3f4e",        // very dim separators
    // Semantic
    danger: "#ff4560", dangerSoft: "rgba(255,69,96,0.12)",
    success: "#00c896", successSoft: "rgba(0,200,150,0.12)",
    warning: "#ffb340", warningSoft: "rgba(255,179,64,0.12)",
    badgeBg: "rgba(138,43,255,0.18)", badgeText: "#b47aff",
    // Shadows & glow
    shadow: "0 8px 48px rgba(0,0,0,0.75)",
    shadowSm: "0 2px 20px rgba(0,0,0,0.55)",
    btnShadow: "0 0 32px rgba(138,43,255,0.48), 0 4px 16px rgba(0,0,0,0.4)",
    // Shell
    headerBg: "rgba(5,5,7,0.95)",
    sidebarBg: "#08080c",
    inputBg: "rgba(255,255,255,0.04)",
    inputBorder: "rgba(255,255,255,0.1)",
    isDark: true,
  },
  light: {
    // Backgrounds
    bg: "#f7f8fb",
    bg2: "#eeedf5",
    bg3: "#ffffff",
    card: "rgba(255,255,255,0.95)",
    cardSolid: "#ffffff",
    cardHover: "#ffffff",
    cardBorder: "rgba(123,44,255,0.12)",
    sep: "rgba(0,0,0,0.07)",
    glass: "rgba(255,255,255,0.97)",
    // CPA Purple for light
    accent: "#7b2cff",
    accent2: "#2563eb",
    accentAlt: "#5b00d6",
    accentSoft: "rgba(123,44,255,0.08)",
    accentGlow: "rgba(123,44,255,0.18)",
    neon: "#7b2cff",
    neon2: "#2563eb",
    neonCyan: "#0284c7",
    // Typography
    text: "#141414",
    text2: "#5c5f72",
    text3: "#c8cadb",
    // Semantic
    danger: "#e5193a", dangerSoft: "rgba(229,25,58,0.09)",
    success: "#059669", successSoft: "rgba(5,150,105,0.08)",
    warning: "#d97706", warningSoft: "rgba(217,119,6,0.09)",
    badgeBg: "rgba(123,44,255,0.1)", badgeText: "#7b2cff",
    shadow: "0 4px 28px rgba(0,0,0,0.09)",
    shadowSm: "0 2px 12px rgba(0,0,0,0.06)",
    btnShadow: "0 4px 22px rgba(123,44,255,0.34)",
    headerBg: "rgba(247,248,251,0.97)",
    sidebarBg: "#eeedf5",
    inputBg: "rgba(0,0,0,0.025)",
    inputBorder: "rgba(0,0,0,0.1)",
    isDark: false,
  },
};

// ─── IMAGE CROP UTILS ────────────────────────────────────────────────────────
const createImage = (url) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', (error) => reject(error));
    image.src = url;
  });

async function getCroppedImg(imageSrc, pixelCrop) {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Canvas is empty'));
        return;
      }
      resolve(blob);
    }, 'image/jpeg', 0.9);
  });
}

// ─── SVG ICON ─────────────────────────────────────────────────────────────────
const Ic = ({ p, s = 16, c = "currentColor", sw = 1.8, f = "none" }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill={f} stroke={c} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    <path d={p} />
  </svg>
);

const I = {
  back: "M19 12H5M12 5l-7 7 7 7",
  search: "M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z",
  sun: "M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z",
  moon: "M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z",
  chevR: "M9 18l6-6-6-6",
  chevD: "M6 9l6 6 6-6",
  user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  bell: "M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0",
  briefcase: "M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2zM16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2",
  lock: "M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2zM7 11V7a5 5 0 0 1 10 0v4",
  msg: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
  bookmark: "M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z",
  palette: "M12 2a10 10 0 1 0 0 20M8 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0zm8 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0zm-4-4a1 1 0 1 1-2 0 1 1 0 0 1 2 0z",
  globe: "M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2zM2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z",
  trash: "M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",
  logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  camera: "M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  help: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01",
  check: "M20 6L9 17l-5-5",
  x: "M18 6L6 18M6 6l12 12",
  edit: "M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z",
  plus: "M12 5v14M5 12h14",
  zap: "M13 2L3 14h9l-1 8 10-12h-9l1-8z",
  star: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
  eye: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  eyeOff: "M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24M1 1l22 22",
  phone: "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z",
  chart: "M18 20V10M12 20V4M6 20v-6",
  arrowUp: "M12 19V5M5 12l7-7 7 7",
  download: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3",
  key: "M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4",
  device: "M12 17h.01M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z",
  code: "M16 18l6-6-6-6M8 6l-6 6 6 6",
  github: "M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22",
  link: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71",
  linkedinBrand: "M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z M2 9h4v12H2z M4 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4",
  twitterBrand: "M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z",
  youtubeBrand: "M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z M9.75 15.02l5.75-3.27-5.75-3.27z",
  map: "M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0zM12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  info: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 8h.01M11 12h1v4h1",
  folder: "M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z",
  activity: "M22 12h-4l-3 9L9 3l-3 9H2",
  trending: "M23 6l-9.5 9.5-5-5L1 18",
  award: "M12 15a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM8.21 13.89L7 23l5-3 5 3-1.21-9.12",
  refresh: "M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15",
  settings2: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z",
};

// ─── HELPERS ──────────────────────────────────────────────────────────────────
const Toggle = ({ on, onChange, t, size = "md" }) => {
  const w = size === "sm" ? 40 : 48, h = size === "sm" ? 23 : 27, r = size === "sm" ? 12 : 14, tw = size === "sm" ? 17 : 21;
  return (
    <div onClick={() => onChange(!on)} style={{
      width: w, height: h, borderRadius: r, flexShrink: 0,
      background: on
        ? `linear-gradient(135deg, ${t.accent} 0%, ${t.accent2} 100%)`
        : t.isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.12)",
      position: "relative", cursor: "pointer",
      transition: "background .3s ease",
      boxShadow: on ? t.btnShadow : "none",
      border: on ? "none" : `1px solid ${t.isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.14)"}`,
    }}>
      <div style={{
        position: "absolute", top: (h - tw) / 2,
        left: on ? w - tw - (h - tw) / 2 : (h - tw) / 2,
        width: tw, height: tw, borderRadius: "50%",
        background: "#fff",
        transition: "left .26s cubic-bezier(.34,1.56,.64,1)",
        boxShadow: on
          ? `0 0 8px ${t.accentGlow}, 0 2px 6px rgba(0,0,0,0.3)`
          : "0 1px 4px rgba(0,0,0,0.3)",
      }} />
    </div>
  );
};

const Chip = ({ label, onRemove, t }) => (
  <span style={{
    display: "inline-flex", alignItems: "center", gap: 5,
    padding: "4px 10px", borderRadius: 7,
    background: t.accentSoft,
    border: `1px solid ${t.isDark ? "rgba(138,43,255,0.28)" : "rgba(123,44,255,0.18)"}`,
    color: t.neon, fontSize: 12, fontWeight: 600,
    fontFamily: "'Space Grotesk', 'Manrope', sans-serif",
    letterSpacing: ".02em",
  }}>
    {label}
    {onRemove && <span onClick={onRemove} style={{ cursor: "pointer", opacity: .65, lineHeight: 1 }}><Ic p={I.x} s={10} c={t.neon} /></span>}
  </span>
);

const Badge = ({ label, color, bg, size = 11 }) => (
  <span style={{
    fontSize: size, fontWeight: 700, padding: "3px 8px", borderRadius: 5,
    background: bg, color,
    fontFamily: "'Space Grotesk', sans-serif",
    letterSpacing: ".07em", textTransform: "uppercase",
  }}>{label}</span>
);

const Field = ({ label, t, children, hint, error, errorId }) => (
  <div style={{ marginBottom: 16, display: "flex", flexDirection: "column" }}>
    {label && (
      <label style={{
        display: "block", fontSize: 10.5, color: t.isDark ? "#8a2bff" : t.accent,
        letterSpacing: ".1em", textTransform: "uppercase", marginBottom: 7,
        fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700,
        opacity: t.isDark ? 0.9 : 0.85,
      }}>{label}</label>
    )}
    {children}
    {error && <p id={errorId} style={{ fontSize: 11, color: t.danger, marginTop: 5, fontFamily: "'Manrope', sans-serif", fontWeight: 500 }}>{error}</p>}
    {hint && !error && <p style={{ fontSize: 11, color: t.text2, marginTop: 5, fontFamily: "'Manrope', sans-serif" }}>{hint}</p>}
  </div>
);

const inputStyle = (t, focused, error) => ({
  width: "100%", padding: "11px 14px",
  background: focused
    ? t.isDark ? "rgba(138,43,255,0.07)" : "rgba(123,44,255,0.04)"
    : t.inputBg,
  border: `1.5px solid ${error
    ? t.danger
    : focused
      ? t.isDark ? "#8a2bff" : "#7b2cff"
      : t.inputBorder}`,
  borderRadius: 10, color: t.text, fontSize: 14,
  fontFamily: "'Manrope', sans-serif", outline: "none",
  transition: "border-color .2s, background .2s, box-shadow .2s",
  boxShadow: error
    ? `0 0 0 3px ${t.dangerSoft}`
    : focused
      ? t.isDark
        ? `0 0 0 3px rgba(138,43,255,0.16), 0 0 20px rgba(138,43,255,0.12)`
        : `0 0 0 3px rgba(123,44,255,0.12)`
      : "none",
});

const Input = ({ value, onChange, placeholder, type = "text", t, prefix, suffix, error, onBlur, spellCheck, id, ariaInvalid, ariaDescribedBy }) => {
  const [f, setF] = useState(false);
  return (
    <div style={{ position: "relative", display: "flex", alignItems: "center", width: "100%" }}>
      {prefix && <div style={{ position: "absolute", left: 12, color: t.text2, pointerEvents: "none", zIndex: 1 }}>{prefix}</div>}
      <input
        id={id}
        type={type} value={value} onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        spellCheck={spellCheck}
        style={{ ...inputStyle(t, f, error), paddingLeft: prefix ? 36 : 14, paddingRight: suffix ? 36 : 14 }}
        onFocus={() => setF(true)}
        onBlur={(e) => {
          setF(false);
          if (onBlur) onBlur(e);
        }}
        aria-invalid={ariaInvalid}
        {...(ariaDescribedBy ? { "aria-describedby": ariaDescribedBy } : {})}
      />
      {suffix && <div style={{ position: "absolute", right: 12, color: t.text2, cursor: "pointer", zIndex: 1 }}>{suffix}</div>}
    </div>
  );
};

const Select = ({ value, onChange, options, t, error, onBlur, id, ariaInvalid, ariaDescribedBy }) => {
  const [f, setF] = useState(false);
  return (
    <select value={value} onChange={e => onChange(e.target.value)}
      onFocus={() => setF(true)}
      onBlur={(e) => {
        setF(false);
        if (onBlur) onBlur(e);
      }}
      aria-invalid={ariaInvalid}
      {...(ariaDescribedBy ? { "aria-describedby": ariaDescribedBy } : {})}
      style={{ ...inputStyle(t, f, error), appearance: "none", cursor: "pointer", backgroundImage: `url("data:image/svg+xml,%3Csvg width='12' height='8' viewBox='0 0 12 8' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%239ca0ae' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E")`, backgroundRepeat: "no-repeat", backgroundPosition: "right 14px center", paddingRight: 36 }}>
      {options.map(o => <option key={o.value} value={o.value} style={{ background: t.isDark ? "#111218" : "#fff" }}>{o.label}</option>)}
    </select>
  );
};

// CPA-brand button — matching login screen EXECUTE_HANDSHAKE style
const Btn = ({ label, onClick, variant = "primary", t, icon, loading, danger, small, full, disabled }) => {
  const [hov, setHov] = useState(false);
  const base = {
    display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 7,
    padding: small ? "8px 16px" : "11px 22px", borderRadius: 10,
    fontSize: small ? 12.5 : 13.5, fontWeight: 700, cursor: disabled ? "not-allowed" : "pointer",
    fontFamily: "'Space Grotesk', sans-serif", letterSpacing: ".04em",
    border: "none", transition: "all .22s ease",
    width: full ? "100%" : "auto",
    textTransform: "uppercase",
    opacity: disabled ? 0.45 : 1,
  };
  const primaryBg = danger
    ? hov ? "#ff2244" : t.danger
    : hov
      ? `linear-gradient(135deg, #a100ff 0%, #6200ea 100%)`
      : `linear-gradient(135deg, ${t.accent} 0%, ${t.accentAlt} 100%)`;
  const styles = {
    primary: {
      background: disabled ? (t.isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)") : primaryBg,
      color: disabled ? t.text3 : "#fff",
      boxShadow: disabled ? "none" : (hov
        ? danger
          ? `0 0 28px rgba(255,69,96,0.55), 0 4px 16px rgba(0,0,0,0.4)`
          : `0 0 36px rgba(138,43,255,0.6), 0 4px 20px rgba(0,0,0,0.4)`
        : danger ? `0 0 18px rgba(255,69,96,0.3)` : t.btnShadow),
      transform: hov && !disabled ? "translateY(-1px)" : "translateY(0)",
    },
    ghost: {
      background: hov && !disabled ? t.isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)" : "transparent",
      color: t.text2, border: `1.5px solid ${t.cardBorder}`,
    },
    soft: {
      background: hov && !disabled ? t.isDark ? "rgba(138,43,255,0.2)" : "rgba(123,44,255,0.12)" : t.accentSoft,
      color: t.neon,
      border: `1px solid ${t.isDark ? "rgba(138,43,255,0.32)" : "rgba(123,44,255,0.22)"}`,
      boxShadow: hov && !disabled && t.isDark ? `0 0 16px rgba(138,43,255,0.24)` : "none",
    },
    danger: {
      background: hov && !disabled ? t.dangerSoft : t.isDark ? "rgba(255,69,96,0.08)" : "rgba(229,25,58,0.06)",
      color: t.danger,
      border: `1px solid ${t.danger}33`,
    },
  };
  const s = styles[variant] || styles.primary;
  return (
    <button
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{ ...base, ...s }}
    >
      {loading
        ? <div style={{ width: 14, height: 14, border: `2px solid rgba(255,255,255,.3)`, borderTopColor: "#fff", borderRadius: "50%", animation: "spin .7s linear infinite" }} />
        : icon && <Ic p={I[icon]} s={13} c={s.color || t.neon} />
      }
      {label}
    </button>
  );
};

// CPA graphite card — matching login panel surface
const Card = ({ children, t, style = {}, glow }) => (
  <div style={{
    background: t.isDark ? t.cardSolid : t.card,
    border: `1px solid ${t.cardBorder}`,
    borderRadius: 14,
    padding: "20px",
    boxShadow: glow && t.isDark
      ? `0 0 32px ${t.accentGlow}, ${t.shadowSm}`
      : t.isDark ? `0 4px 24px rgba(0,0,0,0.5)` : t.shadowSm,
    transition: "box-shadow .25s ease, transform .2s ease",
    ...style,
  }}>{children}</div>
);

const SectionHeader = ({ title, sub, t }) => (
  <div style={{ marginBottom: 24 }}>
    {/* Neon top accent bar — matches login screen top border feel */}
    <div style={{
      width: 36, height: 2, borderRadius: 2, marginBottom: 14,
      background: `linear-gradient(90deg, ${t.accent}, ${t.accent2})`,
      boxShadow: t.isDark ? `0 0 12px ${t.accentGlow}` : "none",
    }} />
    <h2 style={{
      fontSize: 22, fontWeight: 700, color: t.text,
      fontFamily: "'Space Grotesk', sans-serif",
      letterSpacing: "-.02em", lineHeight: 1.2,
    }}>{title}</h2>
    {sub && <p style={{ fontSize: 13, color: t.text2, marginTop: 6, fontFamily: "'Manrope', sans-serif", lineHeight: 1.5 }}>{sub}</p>}
  </div>
);

// ─── TOAST ────────────────────────────────────────────────────────────────────
const Toast = ({ toasts }) => (
  <div style={{ position: "fixed", bottom: 28, right: 28, zIndex: 9999, display: "flex", flexDirection: "column", gap: 8 }}>
    {toasts.map(toast => (
      <div key={toast.id} style={{
        display: "flex", alignItems: "center", gap: 10,
        padding: "12px 18px", borderRadius: 10,
        background: toast.type === "success"
          ? "linear-gradient(135deg,#00c896,#00a876)"
          : toast.type === "error"
            ? "linear-gradient(135deg,#ff4560,#cc1133)"
            : "linear-gradient(135deg,#8a2bff,#6200ea)",
        color: "#fff", fontSize: 13, fontWeight: 600,
        fontFamily: "'Space Grotesk', sans-serif",
        letterSpacing: ".03em",
        boxShadow: toast.type === "success"
          ? "0 4px 24px rgba(0,200,150,0.4)"
          : toast.type === "error"
            ? "0 4px 24px rgba(255,69,96,0.4)"
            : "0 4px 24px rgba(138,43,255,0.5)",
        animation: "slideUp .3s cubic-bezier(.34,1.56,.64,1)",
        border: "1px solid rgba(255,255,255,0.15)",
      }}>
        <Ic p={toast.type === "success" ? I.check : I.info} s={15} c="#fff" />
        {toast.message}
      </div>
    ))}
  </div>
);

// ─── DEVICE-ONLY SETTINGS (localStorage) ──────────────────────────────────────
// Some preferences have no backend field yet (verified against Back-end
// routes/controllers and the Mobile app, which also keeps message prefs in
// local storage). Those are persisted on this device only and labelled as
// such in the UI — never presented as account-wide saves.
const readDeviceSettings = (key, fallback) => {
  try {
    if (typeof window === "undefined") return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? { ...fallback, ...parsed } : fallback;
  } catch { return fallback; }
};
const writeDeviceSettings = (key, value) => {
  try {
    if (typeof window === "undefined") return false;
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch { return false; }
};
const DeviceOnlyNote = ({ t, children }) => (
  <p style={{ fontSize: 12, color: t.text2, marginBottom: 14, lineHeight: 1.5 }}>
    <Badge label="THIS DEVICE ONLY" color={t.warning} bg={t.warningSoft} />{" "}
    {children}
  </p>
);

// ─── PRIVACY & DATA principal rights ──────────────────────────────────────────
const PrivacySettings = ({ t, showToast }) => {
  const { user, refreshUser } = useAuth();
  const [marketingConsent, setMarketingConsent] = useState(true);
  const [pan, setPan] = useState('');
  const [bank, setBank] = useState('');
  const [savingCreator, setSavingCreator] = useState(false);
  const [erasureLoading, setErasureLoading] = useState(false);
  const [showErasureConfirm, setShowErasureConfirm] = useState(false);

  const handleExport = async () => {
    try {
      const response = await api.get('/account/privacy/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `cpa_my_data_${user?.id}.json`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      showToast('Data principal export downloaded.', 'success');
    } catch (e) {
      showToast('Failed to export data.', 'error');
    }
  };

  const handleErasure = () => setShowErasureConfirm(true);

  const confirmErasure = async () => {
    setShowErasureConfirm(false);
    setErasureLoading(true);
    try {
      const res = await api.post('/account/privacy/erasure');
      showToast(res.data?.message || 'Erasure request submitted.', 'success');
    } catch (e) {
      showToast(e?.response?.data?.message || 'Failed to submit erasure request.', 'error');
    } finally {
      setErasureLoading(false);
    }
  };

  const handleConsentToggle = async (val) => {
    setMarketingConsent(val);
    try {
      await api.post('/account/privacy/consent-withdrawal', { consent_type: 'marketing' });
      showToast(val ? 'Marketing consent granted.' : 'Marketing consent withdrawn.', 'success');
    } catch (e) {
      showToast('Failed to update consent.', 'error');
    }
  };

  const handleSaveCreatorDetails = async () => {
    setSavingCreator(true);
    try {
      const payload = {};
      if (pan) payload.pan_number = pan;
      if (bank) payload.bank_details = bank;

      await api.patch('/account/profile', payload);
      await refreshUser();
      setPan('');
      setBank('');
      showToast('Creator payment details updated securely.', 'success');
    } catch (e) {
      showToast(e?.response?.data?.message || 'Failed to update creator details.', 'error');
    } finally {
      setSavingCreator(false);
    }
  };

  return (
    <div>
      <ConfirmationDialog
        open={showErasureConfirm}
        variant="danger"
        title="Delete account permanently?"
        message="This will file a request with the Grievance Officer to permanently delete your account and all associated data under the DPDP Act. This cannot be undone."
        confirmLabel="Proceed"
        cancelLabel="Cancel"
        isDark={t.isDark}
        busy={erasureLoading}
        onCancel={() => setShowErasureConfirm(false)}
        onConfirm={confirmErasure}
      />
      <SectionHeader
        title="Privacy & Data Control"
        sub="Manage your personal data, consent, and creator details under the DPDP Act 2023"
        t={t}
      />

      <Card t={t} style={{ marginBottom: 20 }}>
        <p style={{ fontSize: 15, fontWeight: 700, color: t.text, fontFamily: "'Space Grotesk',sans-serif", marginBottom: 4 }}>
          Data Principal Rights
        </p>
        <p style={{ fontSize: 13, color: t.text2, marginBottom: 16 }}>
          Exercise your rights to access or request deletion of your personal data stored on our platform.
        </p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Btn label="Export My Data (Access)" onClick={handleExport} t={t} variant="soft" />
          <Btn label="Request Deletion (Erasure)" onClick={handleErasure} loading={erasureLoading} t={t} variant="danger" />
        </div>
      </Card>

      <Card t={t} style={{ marginBottom: 20 }}>
        <p style={{ fontSize: 15, fontWeight: 700, color: t.text, fontFamily: "'Space Grotesk',sans-serif", marginBottom: 4 }}>
          Consent Management
        </p>
        <p style={{ fontSize: 13, color: t.text2, marginBottom: 16 }}>
          Withdraw or grant optional consents for non-essential processing.
        </p>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <strong style={{ fontSize: 13, display: 'block', color: t.text }}>Marketing Notifications</strong>
            <span style={{ fontSize: 11, color: t.text2 }}>Receive updates about creator recommendations, new features, and news.</span>
          </div>
          <Toggle on={marketingConsent} onChange={handleConsentToggle} t={t} />
        </div>
      </Card>

      {user?.account_type === 'professional' && (
        <Card t={t} style={{ marginBottom: 20 }}>
          <p style={{ fontSize: 15, fontWeight: 700, color: t.text, fontFamily: "'Space Grotesk',sans-serif", marginBottom: 4 }}>
            🔒 Creator Financial Details (Encrypted)
          </p>
          <p style={{ fontSize: 13, color: t.text2, marginBottom: 16 }}>
            These details are encrypted at rest and accessible only to the Finance/Ops team for payout processing. Aadhaar card collection is disabled for compliance.
          </p>

          <Field label="PAN Card Number" t={t} hint={user?.has_pan ? "PAN number is securely stored." : "Enter your PAN number for tax compliance."}>
            <Input
              value={pan}
              onChange={setPan}
              placeholder={user?.has_pan ? "•••••••••• (Change PAN)" : "ABCDE1234F"}
              t={t}
            />
          </Field>

          <Field label="Bank Account / UPI Details" t={t} hint={user?.has_bank ? "Payout details are securely stored." : "Enter your bank account details or UPI ID."}>
            <textarea
              className="auth-textarea"
              value={bank}
              onChange={(e) => setBank(e.target.value)}
              placeholder={user?.has_bank ? "•••••••••••••••• (Change Bank / UPI details)" : "Bank Name: HDFC\nAccount: 501002...\nIFSC: HDFC0000240\nor UPI: name@okhdfc"}
              style={{
                width: "100%",
                padding: "11px 14px",
                background: t.inputBg,
                border: `1.5px solid ${t.inputBorder}`,
                borderRadius: 10,
                color: t.text,
                fontSize: 14,
                fontFamily: "'Manrope', sans-serif",
                outline: "none",
                minHeight: 80
              }}
            />
          </Field>

          <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end' }}>
            <Btn
              label="Save Secure Details"
              onClick={handleSaveCreatorDetails}
              loading={savingCreator}
              disabled={!pan && !bank}
              t={t}
            />
          </div>
        </Card>
      )}
    </div>
  );
};

// Modern Capsule Input with left icon and quick clear button
const CapsuleInput = ({
  icon: IconComponent,
  label,
  value,
  onChange,
  onClear,
  placeholder,
  rightElement,
  disabled,
  maxLength,
  t
}) => {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, width: "100%" }}>
      {label && (
        <label style={{
          fontSize: 12.5,
          fontWeight: 600,
          color: t.text,
          fontFamily: "'Space Grotesk', sans-serif",
          letterSpacing: "0.01em"
        }}>
          {label}
        </label>
      )}
      <div style={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        width: "100%",
        background: focused
          ? (t.isDark ? "rgba(138,43,255,0.06)" : "rgba(123,44,255,0.03)")
          : (t.isDark ? "rgba(255,255,255,0.04)" : "#f8f9fa"),
        border: `1.5px solid ${focused
          ? t.accent
          : (t.isDark ? "rgba(255,255,255,0.08)" : "#e9ecef")}`,
        borderRadius: 12,
        transition: "border-color 0.2s, background 0.2s, box-shadow 0.2s",
        boxShadow: focused
          ? (t.isDark ? "0 0 0 3px rgba(138,43,255,0.15)" : "0 0 0 3px rgba(123,44,255,0.1)")
          : "none"
      }}>
        {IconComponent && (
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            paddingLeft: 14,
            color: focused ? t.accent : t.text2,
            pointerEvents: "none"
          }}>
            <IconComponent size={16} />
          </div>
        )}
        <input
          type="text"
          value={value}
          onChange={e => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          disabled={disabled}
          maxLength={maxLength}
          style={{
            flex: 1,
            width: "100%",
            padding: "11px 12px",
            background: "transparent",
            border: "none",
            outline: "none",
            color: t.text,
            fontSize: 14,
            fontFamily: "'Manrope', sans-serif"
          }}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 6, paddingRight: 10 }}>
          {rightElement}
          {onClear && Boolean(value) && (
            <button
              type="button"
              onClick={onClear}
              aria-label={`Clear ${label || "input"}`}
              style={{
                width: 20,
                height: 20,
                borderRadius: "50%",
                background: t.isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
                border: "none",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: t.text2,
                transition: "background 0.15s ease"
              }}
            >
              <X size={11} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// 1. EDIT PROFILE
const EditProfile = ({ t, showToast }) => {
  // form state initialized from useAuth user above
  const { user, updateUser } = useAuth();
const [loading, setLoading] = useState(false);
const [form, setForm] = useState({
  name: user?.name || '',
  username: user?.username || '',
  bio: user?.bio || '',
  location: user?.location || '',
  website: user?.website_url || '',
  github: user?.github_username || '',
  linkedin: user?.social_links?.linkedin || '',
  twitter: user?.social_links?.twitter || '',
  youtube: user?.social_links?.youtube || '',
  instagram: user?.social_links?.instagram || '',
});
const [skills, setSkills] = useState(() => {
  const raw = user?.tech_interests;
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    if (raw.startsWith('{'))
      return raw.slice(1, -1).split(',').map(s => s.replace(/^"|"$/g, '').trim()).filter(Boolean);
    try { return JSON.parse(raw); } catch {}
    return raw.split(',').map(s => s.trim()).filter(Boolean);
  }
  return [];
});
const [newSkill, setNewSkill] = useState('');
const [usernameOk, setUsernameOk] = useState(true);
const isProfessional = user?.account_type === 'professional';
const [visibility, setVisibility] = useState(isProfessional ? true : !user?.is_private);
const [saving, setSaving] = useState(false);
const [uChecking, setUChecking] = useState(false);

useEffect(() => {
  if (user) {
    setVisibility(user.account_type === 'professional' ? true : !user.is_private);
  }
}, [user?.is_private, user?.account_type]);

const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || null);
const [bannerUrl, setBannerUrl] = useState(user?.banner_url || null);
const [avatarUploading, setAvatarUploading] = useState(false);
const [bannerUploading, setBannerUploading] = useState(false);
const avatarInputRef = useRef(null);
const bannerInputRef = useRef(null);
const avatarInitial = (user?.name || 'U').charAt(0).toUpperCase();

// Cropper state
const [cropModalOpen, setCropModalOpen] = useState(false);
const [cropImageSrc, setCropImageSrc] = useState(null);
const [crop, setCrop] = useState({ x: 0, y: 0 });
const [zoom, setZoom] = useState(1);
const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
const [cropTarget, setCropTarget] = useState(null);

const onCropComplete = useCallback((croppedArea, croppedAreaPixels) => {
  setCroppedAreaPixels(croppedAreaPixels);
}, []);

const handleFileChange = (e, target) => {
  const file = e.target.files?.[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) { showToast('Only images allowed', 'error'); return; }
  
  const reader = new FileReader();
  reader.addEventListener('load', () => {
    setCropImageSrc(reader.result);
    setCropTarget(target);
    setCropModalOpen(true);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
  });
  reader.readAsDataURL(file);
};

const handleCropConfirm = async () => {
  if (!cropImageSrc || !croppedAreaPixels) return;
  setCropModalOpen(false);
  const isBanner = cropTarget === 'banner';
  
  try {
    const setUploading = isBanner ? setBannerUploading : setAvatarUploading;
    setUploading(true);
    
    // Get cropped blob
    const croppedBlob = await getCroppedImg(cropImageSrc, croppedAreaPixels);
    const fd = new FormData();
    fd.append('file', croppedBlob, `cropped_${cropTarget}.jpg`);
    
    if (isBanner) {
      fd.append('folder', 'banners');
      const res = await api.post('/upload/media', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      await api.patch('/account/profile', { banner_url: res.data.url });
      setBannerUrl(res.data.url);
      updateUser({ ...user, banner_url: res.data.url });
      showToast('Banner updated', 'success');
    } else {
      const res = await api.post('/upload/avatar', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setAvatarUrl(res.data.avatar_url);
      updateUser({ ...user, avatar_url: res.data.avatar_url });
      showToast('Avatar updated', 'success');
    }
  } catch (err) {
    console.error(`[${cropTarget}] Upload failed:`, err?.response?.data || err);
    showToast(err?.response?.data?.error || `${cropTarget} upload failed`, 'error');
  } finally {
    if (isBanner) setBannerUploading(false);
    else setAvatarUploading(false);
  }
};

  const checkUsername = (v) => {
    const clean = clampInput(v, INPUT_LIMITS.username).replace(/^@/, '');
    setForm(f => ({ ...f, username: clean }));
    setUChecking(true);
    setTimeout(() => { setUsernameOk(validateUsername(clean).ok && !["admin", "cpa"].includes(clean)); setUChecking(false); }, 700);
  };

  const save = async () => {
    const usernameCheck = validateUsername(form.username);
    if (!usernameCheck.ok) { showToast(usernameCheck.error, 'error'); return; }
    // Per-platform URL checking (founder 2026-12-31): every link must be a
    // bare handle or a URL on that platform's own domain; canonical https
    // is stored. GitHub keeps the bare username (showcase expects it).
    const linkChecks = {};
    for (const meta of LINK_PLATFORMS) {
      const check = validatePlatformLink(meta.key, form[meta.key] || '');
      if (!check.ok) { showToast(`${meta.label}: ${check.error}`, 'error'); return; }
      linkChecks[meta.key] = check;
    }
    const websiteCheck = linkChecks.website;
    setSaving(true);
    try {
      const targetPrivate = isProfessional ? false : !visibility;
      const res = await api.patch('/account/profile', {
        name: clampInput(form.name, INPUT_LIMITS.displayName).trim(),
        username: usernameCheck.value,
        bio: sanitizeBio(form.bio).trim(),
        location: clampInput(form.location, INPUT_LIMITS.location).trim(),
        github_username: linkChecks.github.handle || '',
        website_url: websiteCheck.value,
        tech_interests: sanitizeSkills(skills),
        social_links: {
          linkedin: linkChecks.linkedin.value,
          twitter: linkChecks.twitter.value,
          youtube: linkChecks.youtube.value,
          instagram: linkChecks.instagram.value,
        },
        is_private: targetPrivate,
      });
      updateUser(res.data.user);
      showToast('Profile updated successfully', 'success');
    } catch (err) {
      console.error('[EditProfile] Save failed:', err?.response?.status, err?.response?.data);
      const msg = err?.response?.data?.message || err?.response?.data?.error || 'Failed to save profile';
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const [isAddingSkill, setIsAddingSkill] = useState(false);
  const [bioFocused, setBioFocused] = useState(false);
  // Links & Socials: full-screen editor (founder 2026-12-31).
  const [linkEditor, setLinkEditor] = useState(null); // { platform } | null
  const connectedLinks = LINK_PLATFORMS.filter(m => String(form[m.key] || '').trim());
  const openAddLink = () => {
    const empty = LINK_PLATFORMS.find(m => !String(form[m.key] || '').trim());
    if (!empty) { showToast(`Maximum ${INPUT_LIMITS.maxLinks} links — one per platform`, 'error'); return; }
    setLinkEditor({ platform: empty.key });
  };

  const handleDiscard = () => {
    setForm({
      name: user?.name || '',
      username: user?.username || '',
      bio: user?.bio || '',
      location: user?.location || '',
      website: user?.website_url || '',
      github: user?.github_username || '',
      linkedin: user?.social_links?.linkedin || '',
      twitter: user?.social_links?.twitter || '',
      youtube: user?.social_links?.youtube || '',
      instagram: user?.social_links?.instagram || '',
    });
    const raw = user?.tech_interests;
    let initialSkills = [];
    if (raw) {
      if (Array.isArray(raw)) initialSkills = raw;
      else if (typeof raw === 'string') {
        if (raw.startsWith('{'))
          initialSkills = raw.slice(1, -1).split(',').map(s => s.replace(/^"|"$/g, '').trim()).filter(Boolean);
        else {
          try { initialSkills = JSON.parse(raw); } catch { initialSkills = raw.split(',').map(s => s.trim()).filter(Boolean); }
        }
      }
    }
    setSkills(initialSkills);
    setVisibility(user?.account_type === 'professional' ? true : !user?.is_private);
    showToast('Changes discarded', 'info');
  };

  const addSkill = () => { const clean = clampInput(newSkill, INPUT_LIMITS.skill).trim(); if (clean && skills.length < INPUT_LIMITS.maxSkills && !skills.some(s => s.toLowerCase() === clean.toLowerCase())) { setSkills([...skills, clean]); } setNewSkill(""); };

  return (
    <div style={{ maxWidth: 680, margin: "0 auto", paddingBottom: 40 }}>
      {/* Top Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 20 }}>
        <button
          type="button"
          onClick={() => window.history.back()}
          aria-label="Back"
          style={{
            width: 38,
            height: 38,
            borderRadius: "50%",
            background: t.isDark ? "rgba(255,255,255,0.05)" : "#ffffff",
            border: `1px solid ${t.cardBorder}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            color: t.text,
            boxShadow: t.isDark ? "none" : "0 1px 4px rgba(0,0,0,0.06)",
            transition: "all .15s ease"
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = t.isDark ? "rgba(255,255,255,0.08)" : "#f8f9fa";
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = t.isDark ? "rgba(255,255,255,0.05)" : "#ffffff";
          }}
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h2 style={{
            fontSize: "clamp(1.25rem, 3vw, 1.5rem)",
            fontWeight: 800,
            color: t.text,
            fontFamily: "'Space Grotesk', sans-serif",
            letterSpacing: "-0.02em",
            margin: 0,
            lineHeight: 1.2
          }}>
            Edit Profile
          </h2>
          <p style={{
            fontSize: 13,
            color: t.text2,
            marginTop: 3,
            marginBottom: 0,
            fontFamily: "'Manrope', sans-serif"
          }}>
            Update your profile information
          </p>
        </div>
      </div>

      {/* Cover & Avatar Header Card */}
      <div style={{
        background: t.isDark ? t.cardSolid : "#ffffff",
        border: `1px solid ${t.cardBorder}`,
        borderRadius: 20,
        overflow: "hidden",
        boxShadow: t.isDark ? "0 4px 24px rgba(0,0,0,0.4)" : "0 2px 12px rgba(0,0,0,0.05)",
        marginBottom: 20
      }}>
        {/* Hidden file inputs */}
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          aria-label="Upload profile avatar"
          style={{ display: "none" }}
          onChange={e => handleFileChange(e, 'avatar')}
        />
        <input
          ref={bannerInputRef}
          type="file"
          accept="image/*"
          aria-label="Upload profile banner"
          style={{ display: "none" }}
          onChange={e => handleFileChange(e, 'banner')}
        />

        {/* Cover / Banner Area */}
        <div style={{
          width: "100%",
          aspectRatio: "4 / 1",
          position: "relative",
          overflow: "hidden",
          background: bannerUrl
            ? "transparent"
            : `linear-gradient(135deg, ${t.accent} 0%, #3a0ca3 50%, #4361ee 100%)`
        }}>
          {bannerUrl && (
            <img
              src={bannerUrl}
              alt="Profile banner"
              style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center center" }}
            />
          )}
          {/* Floating "Change Cover" pill */}
          <button
            type="button"
            onClick={() => bannerInputRef.current?.click()}
            disabled={bannerUploading}
            aria-label="Change Cover"
            style={{
              position: "absolute",
              bottom: 12,
              right: 12,
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 14px",
              borderRadius: 9999,
              background: "rgba(0, 0, 0, 0.55)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(255, 255, 255, 0.25)",
              color: "#ffffff",
              fontSize: 12,
              fontWeight: 600,
              fontFamily: "'Space Grotesk', sans-serif",
              cursor: bannerUploading ? "not-allowed" : "pointer",
              boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
              transition: "background .15s ease"
            }}
          >
            {bannerUploading ? (
              <div style={{ width: 12, height: 12, border: "2px solid #fff", borderTopColor: "transparent", borderRadius: "50%", animation: "spin .7s linear infinite" }} />
            ) : (
              <Camera size={13} color="#fff" />
            )}
            <span>{bannerUploading ? "Uploading..." : "Change Cover"}</span>
          </button>
        </div>

        {/* Avatar & Badges Area */}
        <div style={{
          padding: "0 20px 20px",
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12
        }}>
          {/* Circular Avatar overlapping banner */}
          <div style={{ position: "relative", marginTop: -42, display: "inline-block" }}>
            <div style={{
              width: 84,
              height: 84,
              borderRadius: "50%",
              overflow: "hidden",
              background: `linear-gradient(135deg, ${t.accent}, ${t.accent2})`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 32,
              fontWeight: 800,
              color: "#ffffff",
              fontFamily: "'Space Grotesk', sans-serif",
              border: `4px solid ${t.isDark ? t.cardSolid : "#ffffff"}`,
              boxShadow: t.isDark ? "0 4px 20px rgba(0,0,0,0.6)" : "0 4px 14px rgba(0,0,0,0.12)"
            }}>
              <img src={avatarUrl || "/default-profile.svg"} alt="User avatar" style={{ width: "100%", height: "100%", objectFit: "cover", background: "#fff" }} />
            </div>

            {/* Circular Camera Badge */}
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={avatarUploading}
              aria-label="Change Avatar"
              style={{
                position: "absolute",
                bottom: 2,
                right: 2,
                width: 28,
                height: 28,
                borderRadius: "50%",
                background: `linear-gradient(135deg, ${t.accent}, ${t.accent2})`,
                border: `2px solid ${t.isDark ? t.cardSolid : "#ffffff"}`,
                cursor: avatarUploading ? "not-allowed" : "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 2px 8px rgba(0,0,0,0.25)",
                color: "#ffffff"
              }}
            >
              {avatarUploading ? (
                <div style={{ width: 11, height: 11, border: "2px solid #fff", borderTopColor: "transparent", borderRadius: "50%", animation: "spin .7s linear infinite" }} />
              ) : (
                <Camera size={13} color="#fff" />
              )}
            </button>
          </div>

          {/* Account Status Badge Pill */}
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, paddingBottom: 4 }}>
            <span style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              padding: "6px 14px",
              borderRadius: 9999,
              background: t.isDark ? "rgba(138,43,255,0.18)" : "rgba(123,44,255,0.09)",
              color: t.isDark ? "#c084fc" : "#7b2cbf",
              border: `1px solid ${t.isDark ? "rgba(138,43,255,0.32)" : "rgba(123,44,255,0.2)"}`,
              fontSize: 12,
              fontWeight: 700,
              fontFamily: "'Space Grotesk', sans-serif",
              letterSpacing: ".03em",
              textTransform: "capitalize"
            }}>
              <Star size={12} fill="currentColor" />
              <span>{isProfessional ? "Professional" : "Personal"}</span>
              {user?.email_verified && <span style={{ opacity: 0.8, marginLeft: 2 }}>• Verified</span>}
            </span>
          </div>
        </div>
      </div>

      {/* Main Details & Form Card */}
      <div style={{
        background: t.isDark ? t.cardSolid : "#ffffff",
        border: `1px solid ${t.cardBorder}`,
        borderRadius: 20,
        padding: "24px 20px",
        boxShadow: t.isDark ? "0 4px 24px rgba(0,0,0,0.4)" : "0 2px 12px rgba(0,0,0,0.05)",
        display: "flex",
        flexDirection: "column",
        gap: 20
      }}>
        {/* Row 1: Display Name & Username */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
          <CapsuleInput
            icon={User}
            label="Display Name"
            value={form.name}
            onChange={v => setForm(f => ({ ...f, name: clampInput(v, INPUT_LIMITS.displayName) }))}
            maxLength={INPUT_LIMITS.displayName}
            onClear={() => setForm(f => ({ ...f, name: "" }))}
            placeholder="Your name"
            t={t}
          />
          <CapsuleInput
            icon={AtSign}
            label="Username"
            value={form.username}
            onChange={checkUsername}
            onClear={() => checkUsername("")}
            placeholder="username"
            maxLength={INPUT_LIMITS.username}
            t={t}
            rightElement={
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 20, height: 20 }}>
                {uChecking ? (
                  <div style={{ width: 13, height: 13, border: `2px solid ${t.accent}`, borderTopColor: "transparent", borderRadius: "50%", animation: "spin .7s linear infinite" }} />
                ) : usernameOk ? (
                  <div style={{ width: 18, height: 18, borderRadius: "50%", background: t.isDark ? "rgba(34,197,94,0.2)" : "rgba(34,197,94,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Check size={11} color={t.success || "#22c55e"} strokeWidth={3} />
                  </div>
                ) : (
                  <div style={{ width: 18, height: 18, borderRadius: "50%", background: t.isDark ? "rgba(239,68,68,0.2)" : "rgba(239,68,68,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <X size={11} color={t.danger || "#ef4444"} strokeWidth={3} />
                  </div>
                )}
              </div>
            }
          />
        </div>

        {/* Bio with counter */}
        <div style={{ display: "flex", flexDirection: "column", gap: 6, width: "100%" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <label style={{
              fontSize: 12.5,
              fontWeight: 600,
              color: t.text,
              fontFamily: "'Space Grotesk', sans-serif"
            }}>
              Bio
            </label>
            <span style={{
              fontSize: 11,
              color: form.bio.length > INPUT_LIMITS.bio - 20 ? (t.danger || "#ef4444") : t.text2,
              fontWeight: 500,
              fontFamily: "'Space Grotesk', sans-serif"
            }}>
              {form.bio.length}/{INPUT_LIMITS.bio}
            </span>
          </div>
          <div style={{
            position: "relative",
            background: bioFocused
              ? (t.isDark ? "rgba(138,43,255,0.06)" : "rgba(123,44,255,0.03)")
              : (t.isDark ? "rgba(255,255,255,0.04)" : "#f8f9fa"),
            border: `1.5px solid ${bioFocused ? t.accent : (t.isDark ? "rgba(255,255,255,0.08)" : "#e9ecef")}`,
            borderRadius: 12,
            transition: "border-color 0.2s, background 0.2s, box-shadow 0.2s",
            boxShadow: bioFocused
              ? (t.isDark ? "0 0 0 3px rgba(138,43,255,0.15)" : "0 0 0 3px rgba(123,44,255,0.1)")
              : "none",
            padding: "11px 12px"
          }}>
            <textarea
              value={form.bio}
              onChange={e => setForm(f => ({ ...f, bio: sanitizeBio(e.target.value) }))}
              maxLength={INPUT_LIMITS.bio}
              onFocus={() => setBioFocused(true)}
              onBlur={() => setBioFocused(false)}
              rows={3}
              placeholder="Write a brief bio about yourself, tech stack, or interests..."
              style={{
                width: "100%",
                background: "transparent",
                border: "none",
                outline: "none",
                resize: "none",
                color: t.text,
                fontSize: 14,
                fontFamily: "'Manrope', sans-serif",
                lineHeight: 1.6
              }}
            />
          </div>
        </div>

        {/* Row 2: Location (website lives in Links & Socials below) */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
          <CapsuleInput
            icon={MapPin}
            label="Location"
            value={form.location}
            onChange={v => setForm(f => ({ ...f, location: clampInput(v, INPUT_LIMITS.location) }))}
            maxLength={INPUT_LIMITS.location}
            onClear={() => setForm(f => ({ ...f, location: "" }))}
            placeholder="City, Country"
            t={t}
          />
        </div>

        {/* Divider */}
        <div style={{ height: 1, background: t.isDark ? "rgba(255,255,255,0.06)" : "#eef0f2", margin: "4px 0" }} />

        {/* Links & Socials — official brand icons, full-screen editor
            (founder 2026-12-31). One slot per platform, max 6. */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ width: 38, height: 38, borderRadius: "50%", background: t.accentSoft, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Link2 size={18} color={t.accent} />
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: t.text, fontFamily: "'Space Grotesk', sans-serif", margin: 0 }}>Links &amp; Socials</h3>
              <div style={{ fontSize: 12.5, color: t.text2 }}>{connectedLinks.length} of {INPUT_LIMITS.maxLinks} links connected</div>
            </div>
            <button type="button" onClick={openAddLink}
              style={{ display: "inline-flex", alignItems: "center", gap: 5, minHeight: 40, padding: "0 16px", borderRadius: 999, border: "none", background: t.accentSoft, color: t.accent, fontWeight: 800, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit", flexShrink: 0 }}>
              <Plus size={16} /> Add Link
            </button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {LINK_PLATFORMS.map(meta => {
              const raw = String(form[meta.key] || '').trim();
              const check = raw ? validatePlatformLink(meta.key, raw) : null;
              const display = check?.ok && check.value ? check.label : raw;
              return (
                <div key={meta.key} style={{
                  display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 16, minWidth: 0,
                  background: t.isDark ? "rgba(255,255,255,0.04)" : "#eef0ff",
                  border: `1px solid ${check && !check.ok ? t.danger : t.cardBorder}`,
                }}>
                  <span style={{ width: 44, height: 44, borderRadius: "50%", background: t.isDark ? "rgba(255,255,255,0.08)" : "#ffffff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <BrandIcon platform={meta.key} size={22} isDark={t.isDark} />
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14.5, fontWeight: 800, color: t.text }}>{meta.label}</div>
                    <div title={check?.ok && check.value ? check.value : raw || undefined}
                      style={{ fontSize: 13, marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: check && !check.ok ? t.danger : t.accent }}>
                      {raw ? (check && !check.ok ? check.error : display) : "Not connected"}
                    </div>
                  </div>
                  <button type="button" aria-label={`Edit ${meta.label} link`} onClick={() => setLinkEditor({ platform: meta.key })}
                    style={{ width: 40, height: 40, borderRadius: "50%", border: "none", background: "transparent", color: t.text2, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Ic p={I.edit} s={17} c={t.text2} />
                  </button>
                  {raw && (
                    <button type="button" aria-label={`Remove ${meta.label} link`}
                      onClick={() => setForm(f => ({ ...f, [meta.key]: "" }))}
                      style={{ width: 40, height: 40, borderRadius: "50%", border: "none", background: "transparent", color: t.danger, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      <X size={18} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <LinkEditorSheet
            open={Boolean(linkEditor)}
            platform={linkEditor?.platform}
            value={linkEditor ? form[linkEditor.platform] : ''}
            isDark={t.isDark}
            onClose={() => setLinkEditor(null)}
            onSave={(platform, result) => {
              // Store canonical URL (GitHub: bare username for showcase).
              setForm(f => ({ ...f, [platform]: platform === 'github' ? (result.handle || '') : result.value }));
              setLinkEditor(null);
            }}
          />
        </div>

        {/* Divider */}
        <div style={{ height: 1, background: t.isDark ? "rgba(255,255,255,0.06)" : "#eef0f2", margin: "4px 0" }} />

        {/* Skills / Tech Stack */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Layers size={16} color={t.accent} />
            <h3 style={{
              fontSize: 14,
              fontWeight: 700,
              color: t.text,
              fontFamily: "'Space Grotesk', sans-serif",
              margin: 0,
              letterSpacing: "-0.01em"
            }}>
              Skills / Tech Stack
            </h3>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
            {skills.map(s => (
              <span
                key={s}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 14px",
                  borderRadius: 9999,
                  background: t.isDark ? "rgba(138,43,255,0.15)" : "rgba(123,44,255,0.08)",
                  color: t.isDark ? "#c084fc" : "#7b2cbf",
                  border: `1px solid ${t.isDark ? "rgba(138,43,255,0.28)" : "rgba(123,44,255,0.18)"}`,
                  fontSize: 12.5,
                  fontWeight: 600,
                  fontFamily: "'Space Grotesk', sans-serif"
                }}
              >
                {s}
                <button
                  type="button"
                  onClick={() => setSkills(skills.filter(x => x !== s))}
                  aria-label={`Remove skill ${s}`}
                  style={{
                    background: "none",
                    border: "none",
                    padding: 0,
                    margin: 0,
                    cursor: "pointer",
                    color: "inherit",
                    display: "flex",
                    alignItems: "center",
                    opacity: 0.7
                  }}
                  onMouseEnter={e => e.currentTarget.style.opacity = "1"}
                  onMouseLeave={e => e.currentTarget.style.opacity = "0.7"}
                >
                  <X size={12} />
                </button>
              </span>
            ))}

            {/* Interactive Add Skill pill / Autosuggest */}
            {isAddingSkill ? (
              <div style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                background: t.isDark ? "rgba(255,255,255,0.04)" : "#f8f9fa",
                border: `1px solid ${t.accent}`,
                borderRadius: 9999,
                padding: "3px 6px 3px 12px"
              }}>
                <div style={{ width: 160 }}>
                  <AutosuggestInput
                    endpoint="/suggestions/skills"
                    placeholder="Skill name..."
                    value={newSkill}
                    onChange={v => setNewSkill(clampInput(v, INPUT_LIMITS.skill))}
                    theme={t}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (newSkill.trim()) addSkill();
                    setIsAddingSkill(false);
                  }}
                  style={{
                    padding: "5px 12px",
                    borderRadius: 9999,
                    background: `linear-gradient(135deg, ${t.accent}, ${t.accent2})`,
                    color: "#ffffff",
                    border: "none",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    fontFamily: "'Space Grotesk', sans-serif"
                  }}
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setNewSkill("");
                    setIsAddingSkill(false);
                  }}
                  aria-label="Cancel adding skill"
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: t.text2,
                    padding: 4,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsAddingSkill(true)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 14px",
                  borderRadius: 9999,
                  background: "transparent",
                  border: `1.5px dashed ${t.isDark ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.2)"}`,
                  color: t.text2,
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: "pointer",
                  fontFamily: "'Space Grotesk', sans-serif",
                  transition: "all .15s ease"
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.borderColor = t.accent;
                  e.currentTarget.style.color = t.accent;
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.borderColor = t.isDark ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.2)";
                  e.currentTarget.style.color = t.text2;
                }}
              >
                <Plus size={13} />
                <span>Add Skill</span>
              </button>
            )}
          </div>
        </div>

        {/* Divider */}
        <div style={{ height: 1, background: t.isDark ? "rgba(255,255,255,0.06)" : "#eef0f2", margin: "4px 0" }} />

        {/* Public Profile Switch */}
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "16px 18px",
          borderRadius: 14,
          background: t.isDark ? "rgba(255,255,255,0.03)" : "#f8f9fa",
          border: `1px solid ${t.isDark ? "rgba(255,255,255,0.06)" : "#e9ecef"}`
        }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 14, paddingRight: 12 }}>
            <div style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              background: t.isDark ? "rgba(138,43,255,0.15)" : "rgba(123,44,255,0.1)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              color: t.accent
            }}>
              <Globe size={20} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <p style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: t.text,
                  fontFamily: "'Space Grotesk', sans-serif",
                  margin: 0
                }}>
                  Public Profile
                </p>
                {isProfessional && (
                  <span style={{
                    fontSize: 10,
                    fontWeight: 700,
                    padding: "2px 6px",
                    borderRadius: 4,
                    background: t.accentSoft,
                    color: t.neon,
                    fontFamily: "'Space Grotesk', sans-serif",
                    letterSpacing: ".05em",
                    textTransform: "uppercase"
                  }}>
                    PRO LOCKED
                  </span>
                )}
              </div>
              <p style={{
                fontSize: 12,
                color: t.text2,
                marginTop: 3,
                marginBottom: 0,
                fontFamily: "'Manrope', sans-serif",
                lineHeight: 1.4
              }}>
                {isProfessional
                  ? "Professional accounts are always public for creator discoverability and analytics."
                  : visibility
                    ? "Make your profile, notes, and activity visible to everyone."
                    : "Only approved followers can view your posts, notes, and activity."}
              </p>
            </div>
          </div>
          <Toggle
            on={isProfessional ? true : visibility}
            onChange={v => {
              if (isProfessional) {
                showToast("Professional accounts are strictly public. Switch to Personal account in settings to make profile private.", "info");
                return;
              }
              setVisibility(v);
            }}
            t={t}
          />
        </div>
      </div>

      {/* Bottom Action Buttons */}
      <div style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        marginTop: 20
      }}>
        <button
          type="button"
          onClick={handleDiscard}
          style={{
            flex: "0 0 auto",
            padding: "12px 28px",
            borderRadius: 12,
            border: `1.5px solid ${t.isDark ? "rgba(255,255,255,0.12)" : "#e5e7eb"}`,
            background: t.isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6",
            color: t.text2,
            fontSize: 13.5,
            fontWeight: 700,
            fontFamily: "'Space Grotesk', sans-serif",
            letterSpacing: ".02em",
            cursor: "pointer",
            transition: "all .2s ease"
          }}
          onMouseEnter={e => {
            e.currentTarget.style.color = t.text;
            e.currentTarget.style.background = t.isDark ? "rgba(255,255,255,0.08)" : "#e5e7eb";
          }}
          onMouseLeave={e => {
            e.currentTarget.style.color = t.text2;
            e.currentTarget.style.background = t.isDark ? "rgba(255,255,255,0.05)" : "#f3f4f6";
          }}
        >
          Discard
        </button>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          style={{
            flex: 1,
            padding: "12px 24px",
            borderRadius: 12,
            border: "none",
            background: saving
              ? (t.isDark ? "rgba(255,255,255,0.1)" : "#e5e7eb")
              : `linear-gradient(135deg, ${t.accent} 0%, ${t.accent2} 100%)`,
            color: saving ? t.text3 : "#ffffff",
            fontSize: 14,
            fontWeight: 700,
            fontFamily: "'Space Grotesk', sans-serif",
            letterSpacing: ".03em",
            cursor: saving ? "not-allowed" : "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            boxShadow: saving ? "none" : (t.isDark ? "0 4px 20px rgba(138,43,255,0.4)" : "0 4px 14px rgba(123,44,255,0.3)"),
            transition: "all .2s ease"
          }}
          onMouseEnter={e => {
            if (!saving) e.currentTarget.style.transform = "translateY(-1px)";
          }}
          onMouseLeave={e => {
            if (!saving) e.currentTarget.style.transform = "translateY(0)";
          }}
        >
          {saving ? (
            <div style={{
              width: 16,
              height: 16,
              border: "2px solid rgba(255,255,255,0.3)",
              borderTopColor: "#fff",
              borderRadius: "50%",
              animation: "spin .7s linear infinite"
            }} />
          ) : (
            <Check size={16} />
          )}
          <span>{saving ? "Saving..." : "Save Changes"}</span>
        </button>
      </div>

      {/* Cropper Modal */}
      {cropModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Crop image"
          style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
          }}
        >
          <div style={{ position: 'relative', width: '90%', maxWidth: 800, height: 400, background: '#050507', borderRadius: 16, overflow: 'hidden', border: `1px solid ${t.cardBorder}` }}>
            <Cropper
              image={cropImageSrc}
              crop={crop}
              zoom={zoom}
              aspect={cropTarget === 'banner' ? 16 / 4 : 1}
              onCropChange={setCrop}
              onCropComplete={onCropComplete}
              onZoomChange={setZoom}
            />
          </div>
          <div style={{ marginTop: 20, display: 'flex', gap: 12, alignItems: 'center' }}>
            <input
              type="range"
              value={zoom}
              min={1}
              max={3}
              step={0.1}
              aria-label="Image zoom level"
              onChange={(e) => {
                setZoom(Number(e.target.value))
              }}
              style={{ width: 150, marginRight: 20 }}
            />
            <button onClick={() => setCropModalOpen(false)} style={{ padding: '10px 24px', borderRadius: 10, background: t.cardBorder, color: t.text, border: 'none', cursor: 'pointer', fontFamily: "'Manrope', sans-serif", fontWeight: 600 }}>Cancel</button>
            <button onClick={handleCropConfirm} style={{ padding: '10px 24px', borderRadius: 10, background: `linear-gradient(135deg, ${t.accent}, ${t.accent2})`, color: '#fff', border: 'none', cursor: 'pointer', fontFamily: "'Manrope', sans-serif", fontWeight: 700 }}>Confirm Crop</button>
          </div>
        </div>
      )}
    </div>
  );
};

// MONTHS & YEARS lists for dropdowns
const MONTHS_OPTIONS = [
  { value: "", label: "Month" },
  { value: "01", label: "January" },
  { value: "02", label: "February" },
  { value: "03", label: "March" },
  { value: "04", label: "April" },
  { value: "05", label: "May" },
  { value: "06", label: "June" },
  { value: "07", label: "July" },
  { value: "08", label: "August" },
  { value: "09", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" }
];

const getYearsOptions = () => {
  const current = new Date().getFullYear();
  const options = [{ value: "", label: "Year" }];
  for (let y = current + 10; y >= 1950; y--) {
    options.push({ value: String(y), label: String(y) });
  }
  return options;
};
const YEARS_OPTIONS = getYearsOptions();

// 2. EDUCATION & CERTS
const EducationCerts = ({ t, showToast }) => {
  const [edu, setEdu] = useState([]);
  const [certs, setCerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addingEdu, setAddingEdu] = useState(false);
  const [addingCert, setAddingCert] = useState(false);

  const [newEdu, setNewEdu] = useState({
    school: '', degree: '', field_of_study: '',
    start_month: '', start_year: '',
    end_month: '', end_year: '',
    currently_attending: false, grade: '',
    description: '', school_url: ''
  });
  const [eduTouched, setEduTouched] = useState({});
  const [eduErrors, setEduErrors] = useState({});

  const [newCert, setNewCert] = useState({
    name: '', issuer: '',
    issue_month: '', issue_year: '',
    no_expiry: false,
    expiry_month: '', expiry_year: '',
    credential_id: '', credential_url: ''
  });
  const [certTouched, setCertTouched] = useState({});
  const [certErrors, setCertErrors] = useState({});

  // Dynamic Validation Hooks
  useEffect(() => {
    setEduErrors(validateEducation(newEdu));
  }, [newEdu]);

  useEffect(() => {
    setCertErrors(validateCertification(newCert));
  }, [newCert]);

  const handleCurrentlyAttendingChange = (val) => {
    setNewEdu(f => ({
      ...f,
      currently_attending: val,
      ...(val ? { end_month: '', end_year: '' } : {})
    }));
  };

  const handleNoExpiryChange = (val) => {
    setNewCert(f => ({
      ...f,
      no_expiry: val,
      ...(val ? { expiry_month: '', expiry_year: '' } : {})
    }));
  };

  useEffect(() => {
    Promise.all([
      api.get('/account/education'),
      api.get('/account/certifications'),
    ])
      .then(([eduRes, certRes]) => {
        setEdu(eduRes.data.education || []);
        setCerts(certRes.data.certifications || []);
      })
      .catch((err) => {
        console.error('[EducationCerts] Load failed:', err?.response?.status, err?.response?.data);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleAddEdu = async () => {
    const allTouched = {
      school: true, degree: true, field_of_study: true,
      start_month: true, start_year: true,
      end_month: true, end_year: true, grade: true, school_url: true
    };
    setEduTouched(allTouched);

    const errors = validateEducation(newEdu);
    if (Object.keys(errors).length > 0) {
      showToast("Please correct the errors in the form", "error");
      return;
    }

    try {
      const r = await api.post("/account/education", {
        school: newEdu.school,
        degree: newEdu.degree || null,
        field_of_study: newEdu.field_of_study || null,
        start_month: newEdu.start_month || null,
        start_year: newEdu.start_year || null,
        end_month: newEdu.currently_attending ? null : (newEdu.end_month || null),
        end_year: newEdu.currently_attending ? null : (newEdu.end_year || null),
        currently_attending: newEdu.currently_attending,
        grade: newEdu.grade || null,
        description: newEdu.description || null,
        school_url: newEdu.school_url || null
      });
      setEdu(prev => [...prev, r.data.item]);
      setAddingEdu(false);
      setNewEdu({ school: "", degree: "", field_of_study: "", start_month: "", start_year: "", end_month: "", end_year: "", currently_attending: false, grade: "", description: "", school_url: "" });
      setEduTouched({});
      showToast("Education added", "success");
    } catch (err) {
      console.error('[EducationCerts] Add edu failed:', err?.response?.status, err?.response?.data);
      const msg = err?.response?.data?.message || err?.response?.data?.error || "Failed to add education";
      showToast(msg, "error");
    }
  };

  const handleAddCert = async () => {
    const allTouched = {
      name: true, issuer: true,
      issue_month: true, issue_year: true,
      expiry_month: true, expiry_year: true, credential_url: true
    };
    setCertTouched(allTouched);

    const errors = validateCertification(newCert);
    if (Object.keys(errors).length > 0) {
      showToast("Please correct the errors in the form", "error");
      return;
    }

    try {
      const r = await api.post("/account/certifications", {
        name: newCert.name,
        issuer: newCert.issuer,
        issue_month: newCert.issue_month || null,
        issue_year: newCert.issue_year || null,
        no_expiry: newCert.no_expiry,
        expiry_month: newCert.no_expiry ? null : (newCert.expiry_month || null),
        expiry_year: newCert.no_expiry ? null : (newCert.expiry_year || null),
        credential_id: newCert.credential_id || null,
        credential_url: newCert.credential_url || null,
      });
      setCerts(prev => [...prev, r.data.item]);
      setAddingCert(false);
      setNewCert({ name: "", issuer: "", issue_month: "", issue_year: "", no_expiry: false, expiry_month: "", expiry_year: "", credential_id: "", credential_url: "" });
      setCertTouched({});
      showToast("Certificate added", "success");
    } catch (err) {
      console.error('[EducationCerts] Add cert failed:', err?.response?.status, err?.response?.data);
      const msg = err?.response?.data?.message || err?.response?.data?.error || "Failed to add certificate";
      showToast(msg, "error");
    }
  };

  // Submit guards
  const isEduInvalid = Object.keys(eduErrors).length > 0;
  const isCertInvalid = Object.keys(certErrors).length > 0;

  return (
    <div>
      <SectionHeader title="Education & Certs" sub="Build your academic vault and certification portfolio" t={t} />

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, color: t.text, fontFamily: "'Space Grotesk',sans-serif" }}>Education</h3>
        <Btn label="Add" variant="soft" t={t} icon="plus" small onClick={() => setAddingEdu(!addingEdu)} />
      </div>

      {addingEdu && (
        <Card t={t} style={{ marginBottom: 12, borderColor: t.accent + "44" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
            <Field label="School / College *" t={t} error={eduTouched.school ? eduErrors.school : null} errorId="school-error">
              <AutosuggestInput
                id="school-input"
                endpoint="/suggestions/colleges"
                placeholder="University name"
                value={newEdu.school}
                onChange={val => setNewEdu(f => ({ ...f, school: val }))}
                onBlur={() => setEduTouched(prev => ({ ...prev, school: true }))}
                theme={t}
                error={eduTouched.school && !!eduErrors.school}
                ariaDescribedBy="school-error"
              />
            </Field>

            <Field label="Degree *" t={t} error={eduTouched.degree ? eduErrors.degree : null} errorId="degree-error">
              <Input
                id="degree-input"
                value={newEdu.degree}
                onChange={v => setNewEdu(f => ({ ...f, degree: v }))}
                onBlur={() => setEduTouched(prev => ({ ...prev, degree: true }))}
                placeholder="B.Sc / B.Tech / MBA..."
                t={t}
                error={eduTouched.degree && !!eduErrors.degree}
                ariaInvalid={eduTouched.degree && !!eduErrors.degree ? "true" : "false"}
                ariaDescribedBy="degree-error"
              />
            </Field>

            <Field label="Field of Study *" t={t} error={eduTouched.field_of_study ? eduErrors.field_of_study : null} errorId="field-error">
              <Input
                id="field-input"
                value={newEdu.field_of_study}
                onChange={v => setNewEdu(f => ({ ...f, field_of_study: v }))}
                onBlur={() => setEduTouched(prev => ({ ...prev, field_of_study: true }))}
                placeholder="Computer Science"
                t={t}
                error={eduTouched.field_of_study && !!eduErrors.field_of_study}
                ariaInvalid={eduTouched.field_of_study && !!eduErrors.field_of_study ? "true" : "false"}
                ariaDescribedBy="field-error"
              />
            </Field>

            <Field label="Grade / CGPA" t={t} error={eduTouched.grade ? eduErrors.grade : null} errorId="grade-error">
              <Input
                id="grade-input"
                type="text"
                value={newEdu.grade}
                onChange={v => setNewEdu(f => ({ ...f, grade: v }))}
                onBlur={() => setEduTouched(prev => ({ ...prev, grade: true }))}
                placeholder="8.5 / 85% / Distinction"
                t={t}
                error={eduTouched.grade && !!eduErrors.grade}
                ariaInvalid={eduTouched.grade && !!eduErrors.grade ? "true" : "false"}
                ariaDescribedBy="grade-error"
              />
            </Field>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, gridColumn: "1 / -1" }}>
              <Field label="Start Month" t={t} error={eduTouched.start_month ? eduErrors.start_month : null} errorId="start-month-error">
                <Select
                  id="start-month-input"
                  value={newEdu.start_month}
                  onChange={v => setNewEdu(f => ({ ...f, start_month: v }))}
                  onBlur={() => setEduTouched(prev => ({ ...prev, start_month: true }))}
                  options={MONTHS_OPTIONS}
                  t={t}
                  error={eduTouched.start_month && !!eduErrors.start_month}
                  ariaInvalid={eduTouched.start_month && !!eduErrors.start_month ? "true" : "false"}
                  ariaDescribedBy="start-month-error"
                />
              </Field>
              <Field label="Start Year" t={t} error={eduTouched.start_year ? eduErrors.start_year : null} errorId="start-year-error">
                <Select
                  id="start-year-input"
                  value={newEdu.start_year}
                  onChange={v => setNewEdu(f => ({ ...f, start_year: v }))}
                  onBlur={() => setEduTouched(prev => ({ ...prev, start_year: true }))}
                  options={YEARS_OPTIONS}
                  t={t}
                  error={eduTouched.start_year && !!eduErrors.start_year}
                  ariaInvalid={eduTouched.start_year && !!eduErrors.start_year ? "true" : "false"}
                  ariaDescribedBy="start-year-error"
                />
              </Field>
            </div>

            {!newEdu.currently_attending && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, gridColumn: "1 / -1" }}>
                <Field label="End Month" t={t} error={eduTouched.end_month ? eduErrors.end_month : null} errorId="end-month-error">
                  <Select
                    id="end-month-input"
                    value={newEdu.end_month}
                    onChange={v => setNewEdu(f => ({ ...f, end_month: v }))}
                    onBlur={() => setEduTouched(prev => ({ ...prev, end_month: true }))}
                    options={MONTHS_OPTIONS}
                    t={t}
                    error={eduTouched.end_month && !!eduErrors.end_month}
                    ariaInvalid={eduTouched.end_month && !!eduErrors.end_month ? "true" : "false"}
                    ariaDescribedBy="end-month-error"
                  />
                </Field>
                <Field label="End Year" t={t} error={eduTouched.end_year ? eduErrors.end_year : null} errorId="end-year-error">
                  <Select
                    id="end-year-input"
                    value={newEdu.end_year}
                    onChange={v => setNewEdu(f => ({ ...f, end_year: v }))}
                    onBlur={() => setEduTouched(prev => ({ ...prev, end_year: true }))}
                    options={YEARS_OPTIONS}
                    t={t}
                    error={eduTouched.end_year && !!eduErrors.end_year}
                    ariaInvalid={eduTouched.end_year && !!eduErrors.end_year ? "true" : "false"}
                    ariaDescribedBy="end-year-error"
                  />
                </Field>
              </div>
            )}

            <Field label="School / Project URL" t={t} error={eduTouched.school_url ? eduErrors.school_url : null} errorId="school-url-error" style={{ gridColumn: "1 / -1" }}>
              <Input
                id="school-url-input"
                type="url"
                spellCheck={false}
                value={newEdu.school_url}
                onChange={v => setNewEdu(f => ({ ...f, school_url: v }))}
                onBlur={() => setEduTouched(prev => ({ ...prev, school_url: true }))}
                placeholder="https://..."
                t={t}
                prefix={<Ic p={I.link} s={14} c={t.text2} />}
                error={eduTouched.school_url && !!eduErrors.school_url}
                ariaInvalid={eduTouched.school_url && !!eduErrors.school_url ? "true" : "false"}
                ariaDescribedBy="school-url-error"
              />
            </Field>

            <Field label="Description" t={t} style={{ gridColumn: "1 / -1" }}>
              <Input
                value={newEdu.description}
                onChange={v => setNewEdu(f => ({ ...f, description: v }))}
                placeholder="What you studied, achievements..."
                t={t}
              />
            </Field>
          </div>

          {/* Currently attending toggle */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <Toggle on={newEdu.currently_attending} onChange={handleCurrentlyAttendingChange} t={t} size="sm" />
            <span style={{ fontSize: 13, color: t.text2, fontFamily: "'Manrope',sans-serif" }}>I am currently studying here</span>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <Btn label="Cancel" variant="ghost" t={t} small onClick={() => setAddingEdu(false)} />
            <Btn label="Add Education" t={t} small onClick={handleAddEdu} disabled={isEduInvalid} />
          </div>
        </Card>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 24 }}>
        {loading ? <p style={{ fontSize: 12, color: t.text2 }}>Loading...</p> : edu.length === 0 ? <p style={{ fontSize: 12, color: t.text2 }}>No education records yet. Add one above.</p> : edu.map(e => (
          <Card key={e.id} t={t}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
              <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: t.accentSoft, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <Ic p={I.award} s={20} c={t.neon} />
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    <p style={{ fontWeight: 700, fontSize: 15, color: t.text, fontFamily: "'Space Grotesk',sans-serif" }}>{e.degree || "Degree"}</p>
                    {e.currently_attending && <Badge label="● PRESENT" color={t.success} bg={t.successSoft} />}
                  </div>
                  <p style={{ fontSize: 13, color: t.text2, marginTop: 2 }}>{e.school}</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
                    {e.field_of_study && <Badge label={e.field_of_study} color={t.neon} bg={t.accentSoft} />}
                    {(e.start_year || e.end_year) && (
                      <Badge
                        label={e.currently_attending
                          ? `${[e.start_month, e.start_year].filter(Boolean).join(" ") || "?"} — Present`
                          : (e.start_month || e.start_year || e.end_month || e.end_year)
                            ? `${[e.start_month, e.start_year].filter(Boolean).join(" ") || "?"} — ${[e.end_month, e.end_year].filter(Boolean).join(" ") || "?"}`
                            : e.end_year ? `Class of ${e.end_year}` : e.start_year}
                        color={t.text2}
                        bg={t.isDark ? "rgba(255,255,255,.06)" : "rgba(0,0,0,.06)"}
                      />
                    )}
                    {e.grade && <Badge label={`Grade ${e.grade}`} color={t.success} bg={t.successSoft} />}
                  </div>
                  {e.description && <p style={{ fontSize: 12, color: t.text2, marginTop: 6, fontStyle: "italic" }}>{e.description}</p>}
                </div>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                {e.school_url && <a href={e.school_url} target="_blank" rel="noopener noreferrer" style={{ width: 28, height: 28, borderRadius: 8, border: `1px solid ${t.cardBorder}`, background: t.accentSoft, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><Ic p={I.link} s={12} c={t.neon} /></a>}
                <button onClick={async () => {
                  try { await api.delete(`/account/education/${e.id}`); setEdu(prev => prev.filter(x => x.id !== e.id)); showToast("Education removed", "success"); }
                  catch { showToast("Failed to remove", "error"); }
                }} style={{ width: 28, height: 28, borderRadius: 8, border: `1px solid ${t.dangerSoft}`, background: t.dangerSoft, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Ic p={I.trash} s={12} c={t.danger} />
                </button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, color: t.text, fontFamily: "'Space Grotesk',sans-serif" }}>Certifications</h3>
        <Btn label="Add" variant="soft" t={t} icon="plus" small onClick={() => setAddingCert(!addingCert)} />
      </div>

      {addingCert && (
        <Card t={t} style={{ marginBottom: 12, borderColor: t.accent + "44" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
            <Field label="Certificate Name *" t={t} error={certTouched.name ? certErrors.name : null} errorId="cert-name-error">
              <Input
                id="cert-name-input"
                value={newCert.name}
                onChange={v => setNewCert(f => ({ ...f, name: v }))}
                onBlur={() => setCertTouched(prev => ({ ...prev, name: true }))}
                placeholder="AWS Certified Solutions Architect..."
                t={t}
                error={certTouched.name && !!certErrors.name}
                ariaInvalid={certTouched.name && !!certErrors.name ? "true" : "false"}
                ariaDescribedBy="cert-name-error"
              />
            </Field>

            <Field label="Issuer / Provider *" t={t} error={certTouched.issuer ? certErrors.issuer : null} errorId="cert-issuer-error">
              <AutosuggestInput
                id="cert-issuer-input"
                endpoint="/suggestions/companies"
                placeholder="Amazon, Google, Coursera..."
                value={newCert.issuer}
                onChange={val => setNewCert(f => ({ ...f, issuer: val }))}
                onBlur={() => setCertTouched(prev => ({ ...prev, issuer: true }))}
                theme={t}
                error={certTouched.issuer && !!certErrors.issuer}
                ariaDescribedBy="cert-issuer-error"
              />
            </Field>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, gridColumn: "1 / -1" }}>
              <Field label="Issue Month" t={t} error={certTouched.issue_month ? certErrors.issue_month : null} errorId="issue-month-error">
                <Select
                  id="issue-month-input"
                  value={newCert.issue_month}
                  onChange={v => setNewCert(f => ({ ...f, issue_month: v }))}
                  onBlur={() => setCertTouched(prev => ({ ...prev, issue_month: true }))}
                  options={MONTHS_OPTIONS}
                  t={t}
                  error={certTouched.issue_month && !!certErrors.issue_month}
                  ariaInvalid={certTouched.issue_month && !!certErrors.issue_month ? "true" : "false"}
                  ariaDescribedBy="issue-month-error"
                />
              </Field>
              <Field label="Issue Year" t={t} error={certTouched.issue_year ? certErrors.issue_year : null} errorId="issue-year-error">
                <Select
                  id="issue-year-input"
                  value={newCert.issue_year}
                  onChange={v => setNewCert(f => ({ ...f, issue_year: v }))}
                  onBlur={() => setCertTouched(prev => ({ ...prev, issue_year: true }))}
                  options={YEARS_OPTIONS}
                  t={t}
                  error={certTouched.issue_year && !!certErrors.issue_year}
                  ariaInvalid={certTouched.issue_year && !!certErrors.issue_year ? "true" : "false"}
                  ariaDescribedBy="issue-year-error"
                />
              </Field>
            </div>

            {!newCert.no_expiry && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, gridColumn: "1 / -1" }}>
                <Field label="Expiry Month" t={t} error={certTouched.expiry_month ? certErrors.expiry_month : null} errorId="expiry-month-error">
                  <Select
                    id="expiry-month-input"
                    value={newCert.expiry_month}
                    onChange={v => setNewCert(f => ({ ...f, expiry_month: v }))}
                    onBlur={() => setCertTouched(prev => ({ ...prev, expiry_month: true }))}
                    options={MONTHS_OPTIONS}
                    t={t}
                    error={certTouched.expiry_month && !!certErrors.expiry_month}
                    ariaInvalid={certTouched.expiry_month && !!certErrors.expiry_month ? "true" : "false"}
                    ariaDescribedBy="expiry-month-error"
                  />
                </Field>
                <Field label="Expiry Year" t={t} error={certTouched.expiry_year ? certErrors.expiry_year : null} errorId="expiry-year-error">
                  <Select
                    id="expiry-year-input"
                    value={newCert.expiry_year}
                    onChange={v => setNewCert(f => ({ ...f, expiry_year: v }))}
                    onBlur={() => setCertTouched(prev => ({ ...prev, expiry_year: true }))}
                    options={YEARS_OPTIONS}
                    t={t}
                    error={certTouched.expiry_year && !!certErrors.expiry_year}
                    ariaInvalid={certTouched.expiry_year && !!certErrors.expiry_year ? "true" : "false"}
                    ariaDescribedBy="expiry-year-error"
                  />
                </Field>
              </div>
            )}

            <Field label="Credential ID" t={t} style={{ gridColumn: "1 / -1" }}>
              <Input
                value={newCert.credential_id}
                onChange={v => setNewCert(f => ({ ...f, credential_id: v }))}
                placeholder="ABC-123-XYZ"
                t={t}
              />
            </Field>

            <Field label="Credential URL" t={t} error={certTouched.credential_url ? certErrors.credential_url : null} errorId="cert-url-error" style={{ gridColumn: "1 / -1" }}>
              <Input
                id="cert-url-input"
                type="url"
                spellCheck={false}
                value={newCert.credential_url}
                onChange={v => setNewCert(f => ({ ...f, credential_url: v }))}
                onBlur={() => setCertTouched(prev => ({ ...prev, credential_url: true }))}
                placeholder="https://..."
                t={t}
                prefix={<Ic p={I.link} s={14} c={t.text2} />}
                error={certTouched.credential_url && !!certErrors.credential_url}
                ariaInvalid={certTouched.credential_url && !!certErrors.credential_url ? "true" : "false"}
                ariaDescribedBy="cert-url-error"
              />
            </Field>
          </div>

          {/* No expiry toggle */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
            <Toggle on={newCert.no_expiry} onChange={handleNoExpiryChange} t={t} size="sm" />
            <span style={{ fontSize: 13, color: t.text2, fontFamily: "'Manrope',sans-serif" }}>This credential does not expire</span>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
            <Btn label="Cancel" variant="ghost" t={t} small onClick={() => setAddingCert(false)} />
            <Btn label="Add Certificate" t={t} small onClick={handleAddCert} disabled={isCertInvalid} />
          </div>
        </Card>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {loading ? null : certs.length === 0 ? <p style={{ fontSize: 12, color: t.text2 }}>No certificates yet. Add one above.</p> : certs.map(c => (
          <Card key={c.id} t={t}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: c.no_expiry ? t.successSoft : t.warningSoft, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Ic p={I.shield} s={20} c={c.no_expiry ? t.success : t.warning} />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <p style={{ fontWeight: 700, fontSize: 14, color: t.text, fontFamily: "'Space Grotesk',sans-serif" }}>{c.name}</p>
                  {c.no_expiry && <Badge label="✓ NO EXPIRY" color={t.success} bg={t.successSoft} size={10} />}
                </div>
                <p style={{ fontSize: 12, color: t.text2, marginTop: 2 }}>
                  {c.issuer}
                  {(c.issue_month || c.issue_year) && ` · Issued ${[c.issue_month, c.issue_year].filter(Boolean).join(" ")}`}
                  {!c.no_expiry && (c.expiry_month || c.expiry_year) && ` · Expires ${[c.expiry_month, c.expiry_year].filter(Boolean).join(" ")}`}
                </p>
                {c.credential_id && <p style={{ fontSize: 11, color: t.text3, marginTop: 2, fontFamily: "'JetBrains Mono',monospace" }}>ID: {c.credential_id}</p>}
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                {c.credential_url && <a href={c.credential_url} target="_blank" rel="noopener noreferrer" style={{ width: 28, height: 28, borderRadius: 8, border: `1px solid ${t.cardBorder}`, background: t.accentSoft, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><Ic p={I.link} s={12} c={t.neon} /></a>}
                <button onClick={async () => {
                  try { await api.delete(`/account/certifications/${c.id}`); setCerts(prev => prev.filter(x => x.id !== c.id)); showToast("Certificate removed", "success"); }
                  catch { showToast("Failed to remove", "error"); }
                }} style={{ width: 28, height: 28, borderRadius: 8, border: `1px solid ${t.dangerSoft}`, background: t.dangerSoft, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><Ic p={I.trash} s={12} c={t.danger} /></button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

// 3. NOTIFICATIONS
// Account-backed fields (PATCH /account/notifications, same contract the
// Mobile app uses): likes, comments, new followers, weekly digest and the
// email master switch. Mentions, direct messages, course updates,
// announcements and quiet hours have no backend field yet, so they persist
// on this device only and are labelled that way. The old
// /user/email-preferences endpoint does not exist in the Back-end repo, so
// announcements/digest were never actually saving through it.
const NOTIF_DEVICE_KEY = "fg_web_notification_device_settings";
const Notifications = ({ t, showToast }) => {
  const [quietStart, setQuietStart] = useState("22:00");
  const [quietEnd, setQuietEnd] = useState("08:00");
  const [quietOn, setQuietOn] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notifs, setNotifs] = useState({
    likes: true, comments: true, mentions: true, followers: true,
    messages: true, courseUpdates: true, announcements: false,
    security: true, weeklyDigest: true, email: true,
  });
  const toggle = k => setNotifs(p => ({ ...p, [k]: !p[k] }));

  // Restore the device-only choices saved on this browser. There is no GET
  // endpoint for the account-backed fields, so those start from the same
  // defaults the Mobile app uses until the user saves.
  useEffect(() => {
    const saved = readDeviceSettings(NOTIF_DEVICE_KEY, null);
    if (!saved) return;
    setNotifs(p => ({
      ...p,
      mentions: saved.mentions ?? p.mentions,
      messages: saved.messages ?? p.messages,
      courseUpdates: saved.courseUpdates ?? p.courseUpdates,
      announcements: saved.announcements ?? p.announcements,
    }));
    if (typeof saved.quietOn === "boolean") setQuietOn(saved.quietOn);
    if (saved.quietStart) setQuietStart(saved.quietStart);
    if (saved.quietEnd) setQuietEnd(saved.quietEnd);
  }, []);

  const handleSavePreferences = async () => {
    const deviceSaved = writeDeviceSettings(NOTIF_DEVICE_KEY, {
      mentions: notifs.mentions,
      messages: notifs.messages,
      courseUpdates: notifs.courseUpdates,
      announcements: notifs.announcements,
      quietOn, quietStart, quietEnd,
    });
    setSaving(true);
    try {
      await api.patch('/account/notifications', {
        notify_email: notifs.email,
        notify_likes: notifs.likes,
        notify_comments: notifs.comments,
        notify_new_follower: notifs.followers,
        notify_weekly_digest: notifs.weeklyDigest,
      });
      showToast(
        deviceSaved
          ? "Saved: likes, comments, followers, digest and email to your account; the rest on this device only."
          : "Account preferences saved, but this browser blocked saving the device-only choices.",
        deviceSaved ? "success" : "error"
      );
    } catch (err) {
      showToast(
        deviceSaved
          ? "Couldn't save to your account — try again. Device-only choices were saved on this device."
          : "Failed to save preferences.",
        "error"
      );
    } finally {
      setSaving(false);
    }
  };

  const groups = [
    { key: "social", label: "Social", icon: "user", items: [{ k: "likes", l: "Likes & Reactions", scope: "account" }, { k: "comments", l: "Comments", scope: "account" }, { k: "mentions", l: "Mentions & Tags", scope: "device" }, { k: "followers", l: "New Followers", scope: "account" }] },
    { key: "comms", label: "Communications", icon: "msg", items: [{ k: "messages", l: "Direct Messages", scope: "device" }, { k: "announcements", l: "Announcements", scope: "device" }, { k: "email", l: "Email Notifications", scope: "account" }] },
    { key: "platform", label: "Platform", icon: "zap", items: [{ k: "courseUpdates", l: "Course Updates", scope: "device" }, { k: "weeklyDigest", l: "Weekly Digest", scope: "account" }] },
    { key: "security", label: "Security (Always On)", icon: "shield", forced: true, items: [{ k: "security", l: "Security Alerts", scope: "forced" }] },
  ];

  return (
    <div>
      <SectionHeader title="Notifications" sub="Control what, when, and how you're notified" t={t} />
      <DeviceOnlyNote t={t}>
        Likes, comments, followers, weekly digest and email save to your account.
        Mentions, direct messages, course updates, announcements and quiet hours
        have no account setting yet, so they save on this device only.
      </DeviceOnlyNote>
      {groups.map(g => (
        <Card key={g.key} t={t} style={{ marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
            <div style={{ width: 30, height: 30, borderRadius: 8, background: g.forced ? t.warningSoft : t.accentSoft, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Ic p={I[g.icon]} s={14} c={g.forced ? t.warning : t.neon} />
            </div>
            <p style={{ fontSize: 13, fontWeight: 700, color: t.text, fontFamily: "'Space Grotesk',sans-serif" }}>{g.label}</p>
            {g.forced && <Badge label="REQUIRED" color={t.warning} bg={t.warningSoft} />}
          </div>
          {g.items.map((item, i) => (
            <div key={item.k} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "11px 0", borderTop: i > 0 ? `1px solid ${t.sep}` : "none" }}>
              <div>
                <p style={{ fontSize: 14, color: t.text }}>{item.l}</p>
                <p style={{ fontSize: 11, color: t.text2 }}>
                  {item.scope === "account" ? "Saved to your account" : item.scope === "device" ? "Saved on this device only" : "Always on — not a saved preference"}
                </p>
              </div>
              <Toggle on={notifs[item.k]} onChange={() => !g.forced && toggle(item.k)} t={t} size="sm" />
            </div>
          ))}
        </Card>
      ))}
      <Card t={t} style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <div>
            <p style={{ fontSize: 14, fontWeight: 700, color: t.text, fontFamily: "'Space Grotesk',sans-serif" }}>🌙 Quiet Hours</p>
            <p style={{ fontSize: 12, color: t.text2 }}>Pause all notifications during sleep · saved on this device only</p>
          </div>
          <Toggle on={quietOn} onChange={setQuietOn} t={t} />
        </div>
        {quietOn && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Field label="From" t={t}><input type="time" value={quietStart} onChange={e => setQuietStart(e.target.value)} style={inputStyle(t, false)} /></Field>
            <Field label="To" t={t}><input type="time" value={quietEnd} onChange={e => setQuietEnd(e.target.value)} style={inputStyle(t, false)} /></Field>
          </div>
        )}
      </Card>
      <Btn label={saving ? "Saving…" : "Save Preferences"} onClick={handleSavePreferences} loading={saving} disabled={saving} t={t} icon="check" full />
    </div>
  );
};

// 4. INSIGHTS
const Insights = ({ t }) => {
  const [range, setRange] = useState("7D");
  const [stats, setStats] = useState(null);
  const [topContent, setTopContent] = useState([]);
  const [bars, setBars] = useState([0, 0, 0, 0, 0, 0, 0]);
  const [loading, setLoading] = useState(true);
  const days = ["M", "T", "W", "T", "F", "S", "S"];

  useEffect(() => {
    setLoading(true);
    api.get(`/account/insights?range=${range}`)
      .then(r => {
        const d = r.data;
        setStats({
          views: d.profile_views ?? 0, reach: d.reach ?? 0,
          followers: d.new_followers ?? 0, clicks: d.link_clicks ?? 0,
          saves: d.saves ?? 0,
        });
        setTopContent(d.top_content || []);
        setBars(d.daily_views || [0, 0, 0, 0, 0, 0, 0]);
      })
      .catch(() => {
        // Fallback to zeros — don't show fake numbers
        setStats({ views: 0, reach: 0, followers: 0, clicks: 0, saves: 0 });
        setTopContent([]); setBars([0, 0, 0, 0, 0, 0, 0]);
      })
      .finally(() => setLoading(false));
  }, [range]);

  const d = stats || { views: 0, reach: 0, followers: 0, clicks: 0, saves: 0 };

  return (
    <div>
      <SectionHeader title="Your Insights" sub="Track your growth, reach, and engagement analytics" t={t} />
      <div style={{ display: "flex", gap: 4, marginBottom: 20, background: t.isDark ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.06)", borderRadius: 12, padding: 4 }}>
        {["7D", "30D", "90D"].map(r => (
          <button key={r} onClick={() => setRange(r)} style={{
            flex: 1, padding: "8px", borderRadius: 9, border: "none", cursor: "pointer",
            background: range === r ? t.accent : "transparent",
            color: range === r ? "#fff" : t.text2, fontSize: 13, fontWeight: 700,
            fontFamily: "'Space Grotesk',sans-serif", transition: "all .2s",
          }}>{r}</button>
        ))}
      </div>

      {loading ? (
        <p style={{ fontSize: 12, color: t.text2, marginBottom: 16 }}>Loading analytics...</p>
      ) : null}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
        {[
          { label: "Profile Views", val: d.views.toLocaleString(), icon: "eye", color: t.accent, delta: "" },
          { label: "Reach", val: d.reach.toLocaleString(), icon: "trending", color: t.accentAlt, delta: "" },
          { label: "New Followers", val: `+${d.followers}`, icon: "user", color: t.success, delta: "" },
          { label: "Link Clicks", val: d.clicks, icon: "link", color: t.warning, delta: "" },
          { label: "Saves", val: d.saves, icon: "bookmark", color: "#ec4899", delta: "" },
          { label: "Enrollments", val: Math.round(d.saves * .4), icon: "award", color: t.neonCyan, delta: "" },
        ].map(s => (
          <Card key={s.label} t={t} style={{ padding: 16 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 9, background: `${s.color}20`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Ic p={I[s.icon]} s={15} c={s.color} />
              </div>
              {s.delta ? <span style={{ fontSize: 11, fontWeight: 700, color: t.success, background: t.successSoft, padding: "2px 7px", borderRadius: 6 }}>{s.delta}</span> : null}
            </div>
            <p style={{ fontSize: 22, fontWeight: 800, color: t.text, fontFamily: "'Space Grotesk',sans-serif" }}>{s.val}</p>
            <p style={{ fontSize: 11, color: t.text2, marginTop: 2 }}>{s.label}</p>
          </Card>
        ))}
      </div>

      <Card t={t} style={{ marginBottom: 14 }}>
        <p style={{ fontSize: 13, fontWeight: 700, color: t.text, fontFamily: "'Space Grotesk',sans-serif", marginBottom: 14 }}>📈 Profile Views</p>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 80 }}>
          {bars.map((h, i) => (
            <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
              <div style={{ width: "100%", height: `${h}%`, borderRadius: 6, background: `linear-gradient(to top, ${t.accent}, ${t.neon})`, opacity: .85 }} />
              <span style={{ fontSize: 10, color: t.text2 }}>{days[i]}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card t={t}>
        <p style={{ fontSize: 13, fontWeight: 700, color: t.text, fontFamily: "'Space Grotesk',sans-serif", marginBottom: 14 }}>🏆 Top Content</p>
        {topContent.length === 0
          ? <p style={{ fontSize: 12, color: t.text2 }}>No content data yet — publish posts to see analytics.</p>
          : topContent.map((item, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: i < topContent.length - 1 ? `1px solid ${t.sep}` : "none" }}>
              <div style={{ width: 28, height: 28, borderRadius: 8, background: t.accentSoft, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800, color: t.neon, fontFamily: "'Space Grotesk',sans-serif" }}>#{i + 1}</div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 13, fontWeight: 600, color: t.text }}>{item.title}</p>
                <p style={{ fontSize: 11, color: t.text2 }}>{(item.view_count || item.views || 0).toLocaleString()} views · {item.clap_count || item.saves || 0} saves</p>
              </div>
            </div>
          ))
        }
      </Card>
    </div>
  );
};

// 5. PROFESSIONAL ACCOUNT
const Professional = ({ t, showToast }) => {
  const { user, refreshUser } = useAuth();
  const toLabel = (type) => type === "professional" ? "Professional" : "Personal";
  const [mode, setMode] = useState(toLabel(user?.account_type));
  const [saving, setSaving] = useState(false);
  const [hoveredMode, setHoveredMode] = useState(null);

  useEffect(() => { if (user?.account_type) setMode(toLabel(user.account_type)); }, [user?.id]);

  const options = [
    {
      key: "Personal",
      label: "Personal",
      icon: "user",
      desc: "Standard learning & personal use",
    },
    {
      key: "Professional",
      label: "Professional",
      icon: "briefcase",
      desc: "Creator tools, insights & public growth",
    },
  ];

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.patch("/account/type", { account_type: mode.toLowerCase() });
      await refreshUser();
      showToast(`Account type updated to ${mode}`, "success");
    } catch (e) {
      showToast(e?.response?.data?.error || "Failed to update account type", "error");
    } finally { setSaving(false); }
  };

  return (
    <div>
      <SectionHeader
        title="Professional Account"
        sub="Choose your creator mode and unlock the right tools"
        t={t}
      />

      <Card t={t} style={{ marginBottom: 20 }}>
        {/* Card label */}
        <div style={{ marginBottom: 20 }}>
          <p style={{
            fontSize: 15, fontWeight: 700, color: t.text,
            fontFamily: "'Space Grotesk',sans-serif", marginBottom: 4,
          }}>Account Type</p>
          <p style={{ fontSize: 13, color: t.text2 }}>
            Choose how your CPA profile functions
          </p>
        </div>

        {/* Two-option toggle row */}
        <div style={{
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
        }}>
          {options.map(opt => {
            const isActive = mode === opt.key;
            const isHovered = hoveredMode === opt.key && !isActive;

            return (
              <div
                key={opt.key}
                onClick={() => setMode(opt.key)}
                onMouseEnter={() => setHoveredMode(opt.key)}
                onMouseLeave={() => setHoveredMode(null)}
                style={{
                  flex: "1 1 140px",
                  minWidth: 140,
                  padding: "18px 16px",
                  borderRadius: 14,
                  cursor: "pointer",
                  userSelect: "none",
                  transition: "all .22s cubic-bezier(.4,0,.2,1)",

                  /* Background */
                  background: isActive
                    ? t.isDark
                      ? "rgba(124,58,237,0.13)"
                      : "rgba(109,40,217,0.07)"
                    : isHovered
                      ? t.isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)"
                      : t.isDark ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.025)",

                  /* Border */
                  border: isActive
                    ? `1.5px solid ${t.isDark ? "#7c3aed" : "#6d28d9"}`
                    : `1.5px solid ${t.isDark ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.09)"}`,

                  /* Glow */
                  boxShadow: isActive
                    ? t.isDark
                      ? "0 0 22px rgba(124,58,237,0.28), 0 2px 12px rgba(0,0,0,0.35)"
                      : "0 0 14px rgba(109,40,217,0.18), 0 2px 8px rgba(0,0,0,0.08)"
                    : isHovered
                      ? t.isDark ? "0 2px 12px rgba(0,0,0,0.3)" : "0 2px 8px rgba(0,0,0,0.07)"
                      : "none",

                  /* Press */
                  transform: isActive ? "translateY(-1px)" : "translateY(0)",
                }}
              >
                {/* Icon */}
                <div style={{
                  width: 38, height: 38, borderRadius: 10, marginBottom: 14,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  background: isActive
                    ? t.isDark ? "rgba(124,58,237,0.22)" : "rgba(109,40,217,0.12)"
                    : t.isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)",
                  transition: "background .22s",
                }}>
                  <Ic
                    p={I[opt.icon]}
                    s={17}
                    c={isActive ? (t.isDark ? "#a78bfa" : "#6d28d9") : t.text2}
                  />
                </div>

                {/* Label */}
                <p style={{
                  fontSize: 14, fontWeight: 700, marginBottom: 5,
                  fontFamily: "'Space Grotesk',sans-serif",
                  color: isActive ? t.text : t.text2,
                  transition: "color .2s",
                }}>{opt.label}</p>

                {/* Description */}
                <p style={{
                  fontSize: 12, lineHeight: 1.45,
                  color: isActive
                    ? t.isDark ? "rgba(167,139,250,0.8)" : "rgba(109,40,217,0.75)"
                    : t.text2,
                  transition: "color .2s",
                }}>{opt.desc}</p>

                {/* Active indicator dot */}
                {isActive && (
                  <div style={{
                    display: "flex", alignItems: "center", gap: 5, marginTop: 14,
                  }}>
                    <div style={{
                      width: 7, height: 7, borderRadius: "50%",
                      background: t.isDark ? "#a78bfa" : "#6d28d9",
                      boxShadow: t.isDark ? "0 0 6px #a78bfa" : "none",
                    }} />
                    <span style={{
                      fontSize: 11, fontWeight: 700, letterSpacing: ".05em",
                      color: t.isDark ? "#a78bfa" : "#6d28d9",
                      fontFamily: "'Space Grotesk',sans-serif",
                    }}>SELECTED</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Divider */}
        <div style={{
          height: 1, background: t.sep, margin: "22px 0",
        }} />

        {/* Save Button */}
        <button
          onClick={handleSave}
          disabled={saving}
          style={{
            width: "100%", padding: "12px 24px",
            borderRadius: 11, border: "none", cursor: saving ? "default" : "pointer",
            background: saving
              ? t.isDark ? "rgba(124,58,237,0.5)" : "rgba(109,40,217,0.5)"
              : `linear-gradient(135deg, ${t.isDark ? "#7c3aed" : "#6d28d9"} 0%, ${t.isDark ? "#5b21b6" : "#4c1d95"} 100%)`,
            color: "#fff", fontSize: 14, fontWeight: 700,
            fontFamily: "'Space Grotesk',sans-serif",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
            boxShadow: saving ? "none" : t.isDark
              ? "0 0 24px rgba(124,58,237,0.45)"
              : "0 4px 18px rgba(109,40,217,0.32)",
            transition: "all .25s",
            opacity: saving ? 0.75 : 1,
          }}
        >
          {saving ? (
            <>
              <div style={{
                width: 15, height: 15,
                border: "2px solid rgba(255,255,255,0.3)",
                borderTopColor: "#fff",
                borderRadius: "50%",
                animation: "spin .7s linear infinite",
              }} />
              Saving…
            </>
          ) : (
            <>
              <Ic p={I.check} s={15} c="#fff" />
              Save Changes
            </>
          )}
        </button>
      </Card>
    </div>
  );
};

// 6. SECURITY & AUTH
const Security = ({ t, showToast }) => {
  const { user } = useAuth();
  const [passShow, setPassShow] = useState({ cur: false, new: false, conf: false });
  const [pass, setPass] = useState({ cur: "", new: "", conf: "" });
  const [twoFa, setTwoFa] = useState(false);
  const [factorId, setFactorId] = useState(null);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [recoveryCodesRemaining, setRecoveryCodesRemaining] = useState(0);
  const [regeneratedCodes, setRegeneratedCodes] = useState(null);
  const [showMfaModal, setShowMfaModal] = useState(false);
  const [mfaModalMode, setMfaModalMode] = useState('enroll'); // 'enroll' | 'step_up' | 'verify'
  const [mfaStepUpAction, setMfaStepUpAction] = useState(null);
  const [enrollData, setEnrollData] = useState(null);
  const [pendingAction, setPendingAction] = useState(null);
  const [securityEvents, setSecurityEvents] = useState([]);
  const [securityEventsLoading, setSecurityEventsLoading] = useState(false);
  const [showDisable2faConfirm, setShowDisable2faConfirm] = useState(false);
  const [disable2faAction, setDisable2faAction] = useState(null);

  const strength = pass.new.length === 0 ? 0 : pass.new.length < 6 ? 1 : pass.new.length < 10 ? 2 : pass.new.length < 14 ? 3 : 4;
  const strengthColors = ["", t.danger, t.warning, "#f59e0b", t.success];
  const strengthLabels = ["", "Weak", "Fair", "Good", "Strong"];

  const [devices, setDevices] = useState([]);
  const [devicesLoading, setDevicesLoading] = useState(false);

  // 1. Fetch devices and MFA factors on mount
  useEffect(() => {
    setDevicesLoading(true);
    api.get('/auth/devices')
      .then(r => setDevices(r.data.devices || []))
      .catch(() => {
        api.get('/auth/sessions')
          .then(r => setDevices(r.data.sessions || r.data.devices || []))
          .catch(() => {});
      })
      .finally(() => setDevicesLoading(false));

    // Check MFA enrollment status via backend MFA service
    getMFAFactors()
      .then(data => {
        const activeTotp = data.totp?.find(f => f.status === 'verified') || data.all?.find(f => f.status === 'verified');
        setMfaRequired(Boolean(data.mfa_required));
        setRecoveryCodesRemaining(Number(data.recovery_codes_remaining || 0));
        if (activeTotp) {
          setTwoFa(true);
          setFactorId(activeTotp.id);
        } else {
          setTwoFa(false);
          setFactorId(null);
        }
      })
      .catch(() => {});

    setSecurityEventsLoading(true);
    api.get('/auth/security-events')
      .then(r => setSecurityEvents(Array.isArray(r.data?.events) ? r.data.events : []))
      .catch(() => setSecurityEvents([]))
      .finally(() => setSecurityEventsLoading(false));
  }, []);

  const revokeDevice = async (id) => {
    try {
      await api.delete(`/auth/devices/${id}`);
      setDevices(prev => prev.filter(d => d.id !== id));
      showToast('Device session terminated', 'success');
    } catch {
      try {
        await api.delete(`/auth/sessions/${id}`);
        setDevices(prev => prev.filter(d => d.id !== id));
        showToast('Device session terminated', 'success');
      } catch {
        showToast('Failed to terminate device session', 'error');
      }
    }
  };

  const revokeAllOtherDevices = async () => {
    try {
      await api.post('/auth/logout-all');
      setDevices(prev => prev.filter(d => d.is_current));
      showToast('All other device sessions terminated', 'success');
    } catch {
      showToast('Failed to revoke other sessions', 'error');
    }
  };

  // 2. TFA Enrollment & Disable with Step-Up
  const handleToggle2FA = async (newVal) => {
    if (newVal) {
      try {
        const enrollResult = await enrollMFA();
        setEnrollData(enrollResult);
        setFactorId(enrollResult.factor_id || enrollResult.id);
        setMfaStepUpAction(null);
        setMfaModalMode('enroll');
        setShowMfaModal(true);
      } catch (err) {
        showToast(err?.response?.data?.message || err.message || 'Failed to initiate 2FA enrollment', 'error');
      }
    } else {
      if (mfaRequired) {
        showToast('Two-Factor Authentication is mandatory for administrator accounts.', 'error');
        return;
      }
      {
        const executeDisable = async (stepUpToken = null) => {
          try {
            if (factorId) {
              await unenrollMFA({ factorId, stepUpToken });
            }
            setTwoFa(false);
            setFactorId(null);
            showToast('Two-Factor Authentication disabled', 'info');
          } catch (err) {
            const errCode = err?.response?.data?.error;
            if (errCode === 'STEP_UP_REQUIRED') {
              setPendingAction(() => (token) => executeDisable(token));
              setMfaStepUpAction('mfa_disable');
              setMfaModalMode('step_up');
              setShowMfaModal(true);
              return;
            }
            showToast(err?.response?.data?.message || err.message || 'Failed to disable 2FA', 'error');
          }
        };
        setDisable2faAction(() => () => executeDisable(null));
        setShowDisable2faConfirm(true);
      }
    }
  };

  const handleRegenerateCodes = () => {
    const executeRegenerate = async (stepUpToken = null) => {
      try {
        const res = await regenerateRecoveryCodes({ stepUpToken });
        const codes = Array.isArray(res?.recovery_codes) ? res.recovery_codes : [];
        setRegeneratedCodes(codes);
        setRecoveryCodesRemaining(codes.length);
        showToast('Generated 8 new recovery codes. Save them offline now.', 'success');
      } catch (err) {
        if (err?.response?.data?.error === 'STEP_UP_REQUIRED') {
          setPendingAction(() => (token) => executeRegenerate(token));
          setMfaStepUpAction('mfa_regenerate_recovery_codes');
          setMfaModalMode('step_up');
          setShowMfaModal(true);
          return;
        }
        showToast(err?.response?.data?.message || 'Failed to regenerate recovery codes', 'error');
      }
    };
    setPendingAction(() => (token) => executeRegenerate(token));
    setMfaStepUpAction('mfa_regenerate_recovery_codes');
    setMfaModalMode('step_up');
    setShowMfaModal(true);
  };

  const handleMfaSuccess = async (result) => {
    if (mfaModalMode === 'enroll') {
      setTwoFa(true);
      setRecoveryCodesRemaining(Array.isArray(result?.backupCodes) ? result.backupCodes.length : 8);
      showToast('Two-Factor Authentication successfully enabled!', 'success');
    } else if (pendingAction) {
      const action = pendingAction;
      setPendingAction(null);
      setMfaStepUpAction(null);
      await action(result?.step_up_token || null);
    }
  };

  // 3. Password update with action-scoped step-up check
  const executePasswordUpdate = async (stepUpToken = null) => {
    try {
      await api.patch(
        '/account/password',
        { current_password: pass.cur, new_password: pass.new },
        { headers: stepUpToken ? { 'X-Step-Up-Token': stepUpToken } : undefined }
      );
      showToast('Password updated successfully', 'success');
      setPass({ cur: '', new: '', conf: '' });
    } catch (err) {
      const errCode = err?.response?.data?.error;
      if (errCode === 'STEP_UP_REQUIRED') {
        setPendingAction(() => (token) => executePasswordUpdate(token));
        setMfaStepUpAction('account_password_change');
        setMfaModalMode('step_up');
        setShowMfaModal(true);
        return;
      }
      showToast(err.response?.data?.message || 'Failed to update password', 'error');
    }
  };

  const updatePassword = async () => {
    if (!pass.cur) return showToast('Please enter your current password', 'error');
    if (!pass.new) return showToast('Please enter a new password', 'error');
    if (pass.new !== pass.conf) return showToast('Passwords do not match', 'error');
    await executePasswordUpdate(null);
  };

  const riskScore = twoFa ? 95 : 68;

  return (
    <div>
      <ConfirmationDialog
        open={showDisable2faConfirm}
        variant="danger"
        title="Disable Two-Factor Authentication?"
        message="Your account will be less secure without Two-Factor Authentication."
        confirmLabel="Disable"
        cancelLabel="Cancel"
        isDark={t.isDark}
        onCancel={() => { setShowDisable2faConfirm(false); setDisable2faAction(null); }}
        onConfirm={() => { setShowDisable2faConfirm(false); const run = disable2faAction; setDisable2faAction(null); run?.(); }}
      />
      <SectionHeader title="Security & Auth" sub="Protect your account with enterprise-grade security" t={t} />

      {/* Two-Factor Modal */}
      <TwoFactorModal
        isOpen={showMfaModal}
        onClose={() => { setShowMfaModal(false); setPendingAction(null); setMfaStepUpAction(null); }}
        onSuccess={handleMfaSuccess}
        factorId={factorId}
        action={mfaStepUpAction}
        userEmail={user?.email}
        mode={mfaModalMode}
        enrollData={enrollData}
        title={mfaModalMode === 'enroll' ? 'Setup Two-Factor Authentication' : 'Confirm Identity (Step-Up Verification)'}
        description={mfaModalMode === 'enroll'
          ? 'Add the authenticator secret key in Google Authenticator, Authy, or 1Password and enter the 6-digit code to activate.'
          : 'Please verify with your 6-digit authenticator code or recovery code to perform this sensitive action.'}
      />

      {/* Risk Score */}
      <Card t={t} glow style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ position: "relative", width: 72, height: 72 }}>
            <svg width={72} height={72} viewBox="0 0 72 72">
              <circle cx={36} cy={36} r={28} fill="none" stroke={t.cardBorder} strokeWidth={6} />
              <circle cx={36} cy={36} r={28} fill="none" stroke={riskScore > 70 ? t.success : riskScore > 40 ? t.warning : t.danger} strokeWidth={6}
                strokeDasharray={`${2 * Math.PI * 28 * riskScore / 100} ${2 * Math.PI * 28}`}
                strokeLinecap="round" transform="rotate(-90 36 36)" />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 800, color: t.success, fontFamily: "'Space Grotesk',sans-serif" }}>{riskScore}</div>
          </div>
          <div>
            <p style={{ fontSize: 16, fontWeight: 800, color: t.text, fontFamily: "'Space Grotesk',sans-serif" }}>Account Security Health</p>
            <p style={{ fontSize: 13, color: twoFa ? t.success : t.warning }}>
              {twoFa ? '✓ Enterprise-grade TOTP protection active' : 'Recommended — Enable 2FA for maximum protection'}
            </p>
            <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
              <Badge label="✓ Strong Password" color={t.success} bg={t.successSoft} size={10} />
              <Badge 
                label={twoFa ? "✓ 2FA Enabled (TOTP)" : "2FA Off"} 
                color={twoFa ? t.success : t.warning} 
                bg={twoFa ? t.successSoft : t.warningSoft} 
                size={10} 
              />
            </div>
          </div>
        </div>
      </Card>

      {/* 2FA Section */}
      <Card t={t} style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: twoFa ? 14 : 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: twoFa ? t.successSoft : t.accentSoft, display: 'flex', alignItems: 'center', justifyContent: 'center', color: twoFa ? t.success : t.neon }}>
              {twoFa ? <ShieldCheck size={20} /> : <Shield size={20} />}
            </div>
            <div>
              <p style={{ fontSize: 14, fontWeight: 700, color: t.text, fontFamily: "'Space Grotesk',sans-serif", margin: 0 }}>
                Two-Factor Authentication (2FA)
              </p>
              <p style={{ fontSize: 12, color: t.text2, margin: '2px 0 0' }}>
                Protect your account with Google Authenticator or Authy
              </p>
            </div>
          </div>
          <Toggle on={twoFa} onChange={handleToggle2FA} t={t} />
        </div>

        {twoFa && (
          <div style={{ paddingTop: 10, borderTop: `1px solid ${t.sep}`, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', borderRadius: 10, background: t.accentSoft, border: `1px solid ${t.accent}33`, gap: 8, flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Smartphone size={18} color={t.neon} />
                <div>
                  <p style={{ fontSize: 13, fontWeight: 600, color: t.text, margin: 0 }}>Authenticator App Active</p>
                  <p style={{ fontSize: 11, color: t.text2, margin: 0 }}>
                    {recoveryCodesRemaining} unused recovery code{recoveryCodesRemaining === 1 ? '' : 's'} remaining{mfaRequired ? ' · Required for admin account' : ''}
                  </p>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  onClick={handleRegenerateCodes}
                  style={{ fontSize: 11, fontWeight: 700, padding: '5px 10px', borderRadius: 8, background: 'transparent', border: `1px solid ${t.cardBorder}`, color: t.text, cursor: 'pointer' }}
                >
                  Regenerate Recovery Codes
                </button>
                <Badge label="Active" color={t.success} bg={t.successSoft} />
              </div>
            </div>
            {regeneratedCodes && regeneratedCodes.length > 0 && (
              <div style={{ padding: '12px', borderRadius: 10, background: t.isDark ? 'rgba(245,158,11,0.08)' : 'rgba(245,158,11,0.1)', border: `1px solid ${t.warning}55` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <p style={{ fontSize: 11, fontWeight: 700, color: t.warning, margin: 0 }}>Save these single-use recovery codes (shown once)</p>
                  <button type="button" onClick={() => setRegeneratedCodes(null)} style={{ fontSize: 11, color: t.text2, background: 'none', border: 'none', cursor: 'pointer' }}>Dismiss</button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: 6 }}>
                  {regeneratedCodes.map((c, idx) => (
                    <code key={idx} style={{ fontSize: 11, padding: '4px 6px', borderRadius: 6, background: t.isDark ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.8)', color: t.text, textAlign: 'center', fontFamily: "'JetBrains Mono', monospace" }}>{c}</code>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Change Password */}
      <Card t={t} style={{ marginBottom: 14 }}>
        <p style={{ fontSize: 14, fontWeight: 700, color: t.text, fontFamily: "'Space Grotesk',sans-serif", marginBottom: 14 }}>🔑 Change Password</p>
        <Field label="Current Password" t={t}>
          <Input value={pass.cur} onChange={v => setPass(p => ({ ...p, cur: v }))} type={passShow.cur ? "text" : "password"} placeholder="Current password" t={t}
            suffix={<span onClick={() => setPassShow(p => ({ ...p, cur: !p.cur }))}><Ic p={passShow.cur ? I.eyeOff : I.eye} s={15} c={t.text2} /></span>} />
        </Field>
        <Field label="New Password" t={t}>
          <Input value={pass.new} onChange={v => setPass(p => ({ ...p, new: v }))} type={passShow.new ? "text" : "password"} placeholder="New password" t={t}
            suffix={<span onClick={() => setPassShow(p => ({ ...p, new: !p.new }))}><Ic p={passShow.new ? I.eyeOff : I.eye} s={15} c={t.text2} /></span>} />
          {pass.new.length > 0 && (
            <div style={{ marginTop: 8 }}>
              <div style={{ display: "flex", gap: 4, marginBottom: 4 }}>
                {[1, 2, 3, 4].map(i => <div key={i} style={{ flex: 1, height: 3, borderRadius: 2, background: i <= strength ? strengthColors[strength] : t.text3, transition: "background .3s" }} />)}
              </div>
              <p style={{ fontSize: 11, color: strengthColors[strength] }}>{strengthLabels[strength]} password</p>
            </div>
          )}
        </Field>
        <Field label="Confirm Password" t={t}>
          <div style={{ position: "relative" }}>
            <Input value={pass.conf} onChange={v => setPass(p => ({ ...p, conf: v }))} type={passShow.conf ? "text" : "password"} placeholder="Confirm password" t={t}
              suffix={<span onClick={() => setPassShow(p => ({ ...p, conf: !p.conf }))}><Ic p={passShow.conf ? I.eyeOff : I.eye} s={15} c={t.text2} /></span>} />
            {pass.conf && <div style={{ position: "absolute", right: 36, top: "50%", transform: "translateY(-50%)" }}>
              {pass.new === pass.conf ? <Ic p={I.check} s={14} c={t.success} /> : <Ic p={I.x} s={14} c={t.danger} />}
            </div>}
          </div>
        </Field>
        <Btn label="Update Password" t={t} icon="key" onClick={updatePassword} full />
      </Card>

      {/* Where you're logged in (Active Devices) */}
      <Card t={t} style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <p style={{ fontSize: 14, fontWeight: 700, color: t.text, fontFamily: "'Space Grotesk',sans-serif", margin: 0 }}>
              📱 Where You're Logged In
            </p>
            <p style={{ fontSize: 11, color: t.text2, margin: '2px 0 0' }}>
              Manage active device sessions across your accounts
            </p>
          </div>
          {devices.length > 1 && (
            <button 
              onClick={revokeAllOtherDevices} 
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px', background: t.dangerSoft, border: `1px solid ${t.danger}44`, borderRadius: 8, color: t.danger, fontSize: 11, cursor: 'pointer', fontWeight: 700 }}
            >
              <LogOut size={12} /> Log Out Others
            </button>
          )}
        </div>

        {devicesLoading ? (
          <p style={{ fontSize: 12, color: t.text2 }}>Loading active devices...</p>
        ) : devices.length === 0 ? (
          <p style={{ fontSize: 12, color: t.text2 }}>No active devices found.</p>
        ) : devices.map((d, i) => {
          const isMobile = /mobile|android|iphone|ipad/i.test(d.device_name || d.browser_name || '');
          const DeviceIcon = isMobile ? Smartphone : Laptop;
          const ipGeoLabel = d.ip_location && typeof d.ip_location === 'object'
            ? [d.ip_location.city, d.ip_location.region, d.ip_location.country].filter(Boolean).join(', ')
            : '';
          const locDisplay = (d.location_details && d.location_details.primary) || ipGeoLabel || (d.location && d.location !== 'Unknown Location' ? d.location : '');
          const locSource = d.location_source || (d.ip_location?.source === 'local_network' || d.ip_location?.is_private ? 'local_network' : (ipGeoLabel ? 'ip_estimate' : 'unavailable'));
          const locBadgeLabel = locSource === 'local_network' ? 'Local Network' : locSource === 'ip_estimate' ? 'Approximate - IP' : null;

          return (
            <div key={d.id || i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderBottom: i < devices.length - 1 ? `1px solid ${t.sep}` : "none" }}>
              <div style={{ width: 40, height: 40, borderRadius: 10, background: d.is_current ? t.accentSoft : t.isDark ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.05)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <DeviceIcon size={18} color={d.is_current ? t.neon : t.text2} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <p style={{ fontSize: 13, fontWeight: 700, color: t.text, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {d.device_name || d.browser_name || 'Device'}
                  </p>
                  {d.is_current && <Badge label="This device" color={t.success} bg={t.successSoft} size={9} />}
                  {locBadgeLabel && <Badge label={locBadgeLabel} color={t.text2} bg={t.isDark ? 'rgba(255,255,255,.08)' : 'rgba(15,23,42,.06)'} size={9} />}
                </div>
                <p style={{ fontSize: 11, color: t.text2, margin: '2px 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {d.browser_name && `${d.browser_name} · `}{d.ip_address || 'Unknown IP'}{locDisplay ? ` · ${locDisplay}` : ''}
                </p>
                <p style={{ fontSize: 10, color: t.text3, margin: '2px 0 0', fontFamily: 'var(--font-mono, monospace)' }}>
                  Active {d.last_active_at ? new Date(d.last_active_at).toLocaleString() : 'recently'}
                </p>
              </div>
              {!d.is_current && (
                <button 
                  onClick={() => revokeDevice(d.id)} 
                  style={{ fontSize: 11, color: t.danger, background: t.dangerSoft, border: "none", borderRadius: 7, padding: "5px 10px", cursor: "pointer", fontWeight: 700, flexShrink: 0 }}
                >
                  Log out
                </button>
              )}
            </div>
          );
        })}
      </Card>

      {/* Recent Security Events */}
      <Card t={t} style={{ marginBottom: 14 }}>
        <p style={{ fontSize: 14, fontWeight: 700, color: t.text, fontFamily: "'Space Grotesk',sans-serif", margin: '0 0 8px' }}>
          Recent Security Activity
        </p>
        {securityEventsLoading ? (
          <p style={{ fontSize: 12, color: t.text2 }}>Loading recent security events...</p>
        ) : securityEvents.length === 0 ? (
          <p style={{ fontSize: 12, color: t.text2 }}>No recent security events recorded.</p>
        ) : (
          securityEvents.slice(0, 8).map((ev, idx) => (
            <div key={ev.id || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: idx < Math.min(securityEvents.length, 8) - 1 ? `1px solid ${t.sep}` : 'none' }}>
              <div style={{ minWidth: 0 }}>
                <p style={{ fontSize: 12, fontWeight: 600, color: t.text, margin: 0 }}>{ev.event_type}</p>
                <p style={{ fontSize: 11, color: t.text2, margin: '2px 0 0' }}>
                  {ev.result}{ev.reason ? ` · ${ev.reason}` : ''}{ev.client_type ? ` · ${ev.client_type}` : ''}
                </p>
              </div>
              <span style={{ fontSize: 10, color: t.text3, whiteSpace: 'nowrap', fontFamily: "'JetBrains Mono', monospace" }}>
                {ev.created_at ? new Date(ev.created_at).toLocaleDateString() : ''}
              </span>
            </div>
          ))
        )}
      </Card>
    </div>
  );
};

// 7. MESSAGES
// No backend fields exist for DM permission / read receipts / typing /
// auto-reply / spam filter (the Mobile app keeps the same choices in local
// storage), so these persist on this device only and say so.
const MESSAGE_DEVICE_KEY = "fg_web_message_device_settings";
const Messages = ({ t, showToast }) => {
  const { user } = useAuth();
  const [dmPerm, setDmPerm] = useState("Followers Only");
  const [receipts, setReceipts] = useState(true);
  const [typing, setTyping] = useState(true);
  const [autoReply, setAutoReply] = useState(false);
  const [autoMsg, setAutoMsg] = useState("Hey! I'll get back to you shortly 👋");
  const [spamAI, setSpamAI] = useState(true);
  const dmOptions = ["Everyone", "Followers Only", "Mutuals Only", "Nobody"];
  const [blocked, setBlocked] = useState([]);

  useEffect(() => {
    const saved = readDeviceSettings(MESSAGE_DEVICE_KEY, null);
    if (saved) {
      if (saved.dmPerm) setDmPerm(saved.dmPerm);
      if (typeof saved.receipts === "boolean") setReceipts(saved.receipts);
      if (typeof saved.typing === "boolean") setTyping(saved.typing);
      if (typeof saved.autoReply === "boolean") setAutoReply(saved.autoReply);
      if (saved.autoMsg) setAutoMsg(saved.autoMsg);
      if (typeof saved.spamAI === "boolean") setSpamAI(saved.spamAI);
    }
  }, []);

  const handleSaveMessageSettings = () => {
    const ok = writeDeviceSettings(MESSAGE_DEVICE_KEY, {
      dmPerm, receipts, typing, autoReply, autoMsg, spamAI,
    });
    showToast(
      ok ? "Message settings saved on this device only." : "This browser blocked saving — settings were not saved.",
      ok ? "success" : "error"
    );
  };

  useEffect(() => {
    api.get("/account/blocked")
      .then(r => setBlocked(r.data.blocked || []))
      .catch(() => setBlocked([]));
  }, []);

  const unblock = async (userId) => {
    try {
      await api.delete(`/account/blocked/${userId}`);
      setBlocked(b => b.filter(u => u.id !== userId));
      showToast("User unblocked", "success");
    } catch { showToast("Failed to unblock", "error"); }
  };

  return (
    <div>
      <SectionHeader title="Message Settings" sub="Control who can reach you and how conversations work" t={t} />
      <DeviceOnlyNote t={t}>
        These choices save on this device only — there is no account setting for
        them yet, so they do not change who can message your account on other devices.
      </DeviceOnlyNote>
      <Card t={t} style={{ marginBottom: 14 }}>
        <Field label="Who can DM me" t={t}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {dmOptions.map(o => (
              <div key={o} onClick={() => setDmPerm(o)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: 10, cursor: "pointer", background: dmPerm === o ? t.accentSoft : "transparent", border: `1px solid ${dmPerm === o ? t.accent + "44" : "transparent"}` }}>
                <span style={{ fontSize: 14, color: t.text, fontWeight: dmPerm === o ? 600 : 400 }}>{o}</span>
                {dmPerm === o && <Ic p={I.check} s={14} c={t.neon} />}
              </div>
            ))}
          </div>
        </Field>
      </Card>

      <Card t={t} style={{ marginBottom: 14 }}>
        {[
          { k: "receipts", l: "Read Receipts", s: "Show when messages are read", val: receipts, set: setReceipts },
          { k: "typing", l: "Typing Indicators", s: "Show when you're typing", val: typing, set: setTyping },
          { k: "spamAI", l: "🤖 AI Spam Detection", s: "Auto-filter spam messages", val: spamAI, set: setSpamAI },
        ].map((item, i) => (
          <div key={item.k} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 0", borderBottom: i < 2 ? `1px solid ${t.sep}` : "none" }}>
            <div>
              <p style={{ fontSize: 14, fontWeight: 600, color: t.text }}>{item.l}</p>
              <p style={{ fontSize: 11, color: t.text2 }}>{item.s}</p>
            </div>
            <Toggle on={item.val} onChange={item.set} t={t} size="sm" />
          </div>
        ))}
      </Card>

      <Card t={t} style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: autoReply ? 14 : 0 }}>
          <div>
            <p style={{ fontSize: 14, fontWeight: 600, color: t.text }}>⚡ Auto Reply <Badge label="PRO" color={t.badgeText} bg={t.badgeBg} /></p>
            <p style={{ fontSize: 11, color: t.text2, marginTop: 2 }}>Auto-reply when you're away</p>
          </div>
          <Toggle on={autoReply} onChange={setAutoReply} t={t} size="sm" />
        </div>
        {autoReply && <Field label="Auto Reply Message" t={t}><textarea value={autoMsg} onChange={e => setAutoMsg(e.target.value)} rows={3} style={{ ...inputStyle(t, false), resize: "none" }} /></Field>}
      </Card>

      <Card t={t} style={{ marginBottom: 20 }}>
        <p style={{ fontSize: 14, fontWeight: 700, color: t.text, fontFamily: "'Space Grotesk',sans-serif", marginBottom: 12 }}>Blocked Users</p>
        {blocked.length === 0 ? <p style={{ fontSize: 13, color: t.text2 }}>No blocked users.</p> :
          blocked.map((u, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: t.dangerSoft, display: "flex", alignItems: "center", justifyContent: "center" }}><Ic p={I.user} s={16} c={t.danger} /></div>
              <div style={{ flex: 1 }}><p style={{ fontSize: 13, fontWeight: 600, color: t.text }}>{u.name || u.username}</p><p style={{ fontSize: 11, color: t.text2 }}>@{u.username}</p></div>
              <Btn label="Unblock" variant="ghost" t={t} small onClick={() => unblock(u.id)} />
            </div>
          ))}
      </Card>

      <Btn label="Save on This Device" onClick={handleSaveMessageSettings} t={t} icon="check" full />
    </div>
  );
};

// 8. SAVED SETTINGS
const Saved = ({ t, showToast }) => {
  const [folders, setFolders] = useState([]);
  const [newFolder, setNewFolder] = useState("");
  const [adding, setAdding] = useState(false);
  const [counts, setCounts] = useState({ posts: 0, courses: 0, resources: 0, creators: 0 });

  useEffect(() => {
    api.get("/account/saved/stats")
      .then(r => {
        const d = r.data;
        setCounts({
          posts: d.saved_posts ?? 0, courses: d.saved_courses ?? 0,
          resources: d.saved_resources ?? 0, creators: d.saved_creators ?? 0,
        });
        setFolders((d.folders || []).map((f, i) => ({
          id: f.id, name: f.name, items: f.item_count || 0,
          isPublic: f.is_public || false,
          color: ["#7c3aed", "#10b981", "#f59e0b", "#ec4899", "#0ea5e9"][i % 5],
        })));
      })
      .catch(() => {});
  }, []);

  const categories = [
    { label: "Saved Posts", count: counts.posts, icon: "bookmark", color: t.accent },
    { label: "Saved Courses", count: counts.courses, icon: "award", color: t.success },
    { label: "Resources", count: counts.resources, icon: "download", color: t.accentAlt },
    { label: "Creators", count: counts.creators, icon: "user", color: "#ec4899" },
  ];

  return (
    <div>
      <SectionHeader title="Saved Settings" sub="Organize your bookmarks, courses, and resources" t={t} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
        {categories.map(c => (
          <Card key={c.label} t={t} style={{ padding: 16, cursor: "pointer" }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: `${c.color}20`, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 10 }}>
              <Ic p={I[c.icon]} s={16} c={c.color} />
            </div>
            <p style={{ fontSize: 20, fontWeight: 800, color: t.text, fontFamily: "'Space Grotesk',sans-serif" }}>{c.count}</p>
            <p style={{ fontSize: 12, color: t.text2, marginTop: 2 }}>{c.label}</p>
          </Card>
        ))}
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <p style={{ fontSize: 14, fontWeight: 700, color: t.text, fontFamily: "'Space Grotesk',sans-serif" }}>Custom Folders</p>
        <Btn label="New Folder" variant="soft" t={t} icon="plus" small onClick={() => setAdding(!adding)} />
      </div>

      {adding && (
        <Card t={t} style={{ marginBottom: 12 }}>
          <div style={{ display: "flex", gap: 8 }}>
            <Input value={newFolder} onChange={setNewFolder} placeholder="Folder name..." t={t} />
            <Btn label="Create" t={t} small onClick={() => { if (newFolder.trim()) { setFolders([...folders, { id: Date.now(), name: newFolder.trim(), items: 0, isPublic: false, color: t.accent }]); setNewFolder(""); setAdding(false); showToast("Folder created", "success"); } }} />
          </div>
        </Card>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
        {folders.map(f => (
          <Card key={f.id} t={t}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 11, background: `${f.color}20`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Ic p={I.folder} s={18} c={f.color} />
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 14, fontWeight: 700, color: t.text, fontFamily: "'Space Grotesk',sans-serif" }}>{f.name}</p>
                <p style={{ fontSize: 12, color: t.text2 }}>{f.items} items · {f.isPublic ? "Public" : "Private"}</p>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={() => { setFolders(folders.map(x => x.id === f.id ? { ...x, isPublic: !x.isPublic } : x)); showToast(`Folder is now ${!f.isPublic ? "public" : "private"}`, "info"); }}
                  style={{ width: 28, height: 28, borderRadius: 8, border: `1px solid ${t.cardBorder}`, background: t.accentSoft, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Ic p={f.isPublic ? I.eye : I.eyeOff} s={12} c={t.neon} />
                </button>
                <button onClick={() => setFolders(folders.filter(x => x.id !== f.id))}
                  style={{ width: 28, height: 28, borderRadius: 8, border: `1px solid ${t.dangerSoft}`, background: t.dangerSoft, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Ic p={I.trash} s={12} c={t.danger} />
                </button>
              </div>
            </div>
          </Card>
        ))}
      </div>
      <Btn label="Export All Saves" variant="soft" t={t} icon="download" full onClick={() => showToast("Preparing export...", "info")} />
    </div>
  );
};

// 9. APPEARANCE
const Appearance = ({ t, isDark, setIsDark, showToast }) => {
  const [accent, setAccent] = useState("#7c3aed");
  const [fontSize, setFontSize] = useState("medium");
  const [radius, setRadius] = useState("16");
  const [density, setDensity] = useState("comfortable");
  const [motion, setMotion] = useState(true);
  const accentColors = ["#7c3aed", "#2563eb", "#06b6d4", "#10b981", "#f59e0b", "#ec4899", "#f43f5e"];
  const themes = [
  { id: "system", label: "System",      icon: "⚙️" },
  { id: "dark",   label: "Dark",        icon: "🌌" },
  { id: "light",  label: "Light",       icon: "☀️" },
];
  const { theme: activeTheme, setTheme } = useTheme();

  return (
    <div>
      <SectionHeader title="Appearance" sub="Personalize your visual experience" t={t} />
      <Card t={t} style={{ marginBottom: 14 }}>
        <p style={{ fontSize: 13, fontWeight: 700, color: t.text, fontFamily: "'Space Grotesk',sans-serif", marginBottom: 12 }}>Theme</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8 }}>
          {themes.map(th => (
           <div key={th.id} onClick={() => {
  setTheme(th.id);
  showToast(`${th.label} theme applied`, "success");
}}
              style={{ padding: "14px 8px", borderRadius: 12, textAlign: "center", cursor: "pointer", border: `1.5px solid ${activeTheme === th.id ? t.accent + "66" : t.cardBorder}`, background: activeTheme === th.id ? t.accentSoft : t.card, transition: "all .2s" }}>
              <div style={{ fontSize: 22, marginBottom: 6 }}>{th.icon}</div>
              <p style={{ fontSize: 11, fontWeight: 600, color: activeTheme === th.id ? t.neon : t.text2, fontFamily: "'Space Grotesk',sans-serif" }}>{th.label}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card t={t} style={{ marginBottom: 14 }}>
        <p style={{ fontSize: 13, fontWeight: 700, color: t.text, fontFamily: "'Space Grotesk',sans-serif", marginBottom: 12 }}>Accent Color</p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {accentColors.map(c => (
            <div key={c} onClick={() => setAccent(c)}
              style={{ width: 36, height: 36, borderRadius: "50%", background: c, cursor: "pointer", border: `3px solid ${accent === c ? "#fff" : "transparent"}`, boxShadow: accent === c ? `0 0 12px ${c}88` : "none", transition: "all .2s" }} />
          ))}
          <div style={{ width: 36, height: 36, borderRadius: "50%", background: t.card, border: `2px dashed ${t.cardBorder}`, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
            <Ic p={I.plus} s={14} c={t.text2} />
          </div>
        </div>
      </Card>

      <Card t={t} style={{ marginBottom: 14 }}>
        <Field label="Font Size" t={t}>
          <div style={{ display: "flex", gap: 8 }}>
            {["small", "medium", "large"].map(s => (
              <button key={s} onClick={() => setFontSize(s)} style={{ flex: 1, padding: "9px", borderRadius: 10, border: `1.5px solid ${fontSize === s ? t.accent + "55" : t.cardBorder}`, background: fontSize === s ? t.accentSoft : "transparent", color: fontSize === s ? t.neon : t.text2, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "'Space Grotesk',sans-serif", textTransform: "capitalize" }}>{s}</button>
            ))}
          </div>
        </Field>
        <Field label="Card Radius" t={t}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <input type="range" min={0} max={24} value={radius} onChange={e => setRadius(e.target.value)} style={{ flex: 1, accentColor: t.accent }} />
            <div style={{ width: 40, height: 40, borderRadius: `${radius}px`, background: t.accentSoft, border: `2px solid ${t.accent}44` }} />
          </div>
        </Field>
        <Field label="Density" t={t}>
          <div style={{ display: "flex", gap: 8 }}>
            {["compact", "comfortable"].map(d => (
              <button key={d} onClick={() => setDensity(d)} style={{ flex: 1, padding: "9px", borderRadius: 10, border: `1.5px solid ${density === d ? t.accent + "55" : t.cardBorder}`, background: density === d ? t.accentSoft : "transparent", color: density === d ? t.neon : t.text2, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "'Space Grotesk',sans-serif", textTransform: "capitalize" }}>{d}</button>
            ))}
          </div>
        </Field>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
          <div>
            <p style={{ fontSize: 14, fontWeight: 600, color: t.text }}>Reduce Motion</p>
            <p style={{ fontSize: 11, color: t.text2 }}>For accessibility or preference</p>
          </div>
          <Toggle on={!motion} onChange={v => setMotion(!v)} t={t} size="sm" />
        </div>
      </Card>

      <Btn label="Apply Appearance" onClick={() => showToast("Appearance settings saved", "success")} t={t} icon="check" full />
    </div>
  );
};

// 10. LANGUAGE
// No backend language/locale field exists yet, so these persist on this
// device only (and survive reload) and are labelled that way. Saving also
// sets the page language tag for assistive technology.
const LANGUAGE_DEVICE_KEY = "fg_web_language_device_settings";
const Language = ({ t, showToast }) => {
  const [lang, setLang] = useState("en-US");
  const [region, setRegion] = useState("IN");
  const [dateFormat, setDateFormat] = useState("DD/MM/YYYY");
  const [timeFormat, setTimeFormat] = useState("12h");
  const [autoTranslate, setAutoTranslate] = useState(false);
  const [subtitleLang, setSubtitleLang] = useState("en");

  useEffect(() => {
    const saved = readDeviceSettings(LANGUAGE_DEVICE_KEY, null);
    if (!saved) return;
    if (saved.lang) setLang(saved.lang);
    if (saved.region) setRegion(saved.region);
    if (saved.dateFormat) setDateFormat(saved.dateFormat);
    if (saved.timeFormat) setTimeFormat(saved.timeFormat);
    if (typeof saved.autoTranslate === "boolean") setAutoTranslate(saved.autoTranslate);
    if (saved.subtitleLang) setSubtitleLang(saved.subtitleLang);
    if (saved.lang && typeof document !== "undefined") document.documentElement.lang = saved.lang;
  }, []);

  const handleSaveLanguageSettings = () => {
    const ok = writeDeviceSettings(LANGUAGE_DEVICE_KEY, {
      lang, region, dateFormat, timeFormat, autoTranslate, subtitleLang,
    });
    if (ok && typeof document !== "undefined") document.documentElement.lang = lang;
    showToast(
      ok ? "Language settings saved on this device only." : "This browser blocked saving — settings were not saved.",
      ok ? "success" : "error"
    );
  };

  return (
    <div>
      <SectionHeader title="Language & Region" sub="Set your language, locale, and format preferences" t={t} />
      <DeviceOnlyNote t={t}>
        Saved on this device only and kept after reload. There is no account
        language setting yet, so the interface language does not change across devices.
      </DeviceOnlyNote>
      <Card t={t} style={{ marginBottom: 14 }}>
        <Field label="App Language" t={t}>
          <Select value={lang} onChange={setLang} t={t} options={[{ value: "en-US", label: "🇺🇸 English (US)" }, { value: "en-IN", label: "🇮🇳 English (India)" }, { value: "hi", label: "🇮🇳 हिंदी (Hindi)" }, { value: "mr", label: "🇮🇳 मराठी (Marathi)" }, { value: "es", label: "🇪🇸 Español" }, { value: "fr", label: "🇫🇷 Français" }, { value: "de", label: "🇩🇪 Deutsch" }, { value: "ja", label: "🇯🇵 日本語" }]} />
        </Field>
        <Field label="Region" t={t}>
          <Select value={region} onChange={setRegion} t={t} options={[{ value: "IN", label: "🇮🇳 India" }, { value: "US", label: "🇺🇸 United States" }, { value: "UK", label: "🇬🇧 United Kingdom" }, { value: "AU", label: "🇦🇺 Australia" }, { value: "CA", label: "🇨🇦 Canada" }]} />
        </Field>
        <Field label="Date Format" t={t}>
          <Select value={dateFormat} onChange={setDateFormat} t={t} options={[{ value: "DD/MM/YYYY", label: "DD/MM/YYYY" }, { value: "MM/DD/YYYY", label: "MM/DD/YYYY" }, { value: "YYYY-MM-DD", label: "YYYY-MM-DD (ISO)" }]} />
        </Field>
        <Field label="Time Format" t={t}>
          <div style={{ display: "flex", gap: 8 }}>
            {["12h", "24h"].map(f => (
              <button key={f} onClick={() => setTimeFormat(f)} style={{ flex: 1, padding: "9px", borderRadius: 10, border: `1.5px solid ${timeFormat === f ? t.accent + "55" : t.cardBorder}`, background: timeFormat === f ? t.accentSoft : "transparent", color: timeFormat === f ? t.neon : t.text2, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "'Space Grotesk',sans-serif" }}>{f}</button>
            ))}
          </div>
        </Field>
      </Card>
      <Card t={t} style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
          <div>
            <p style={{ fontSize: 14, fontWeight: 600, color: t.text }}>🌐 Auto-Translate Posts</p>
            <p style={{ fontSize: 11, color: t.text2, marginTop: 2 }}>Translate foreign language content</p>
          </div>
          <Toggle on={autoTranslate} onChange={setAutoTranslate} t={t} size="sm" />
        </div>
        <Field label="Preferred Subtitle Language" t={t}>
          <Select value={subtitleLang} onChange={setSubtitleLang} t={t} options={[{ value: "en", label: "English" }, { value: "hi", label: "हिंदी" }, { value: "es", label: "Español" }]} />
        </Field>
      </Card>
      <Btn label="Save on This Device" onClick={handleSaveLanguageSettings} t={t} icon="check" full />
    </div>
  );
};

// 11. DANGER ZONE
// Delete is wired to the same backend contract the Mobile app uses:
// DELETE /account with { password }, behind the account_delete step-up
// check (MFA-enrolled accounts must confirm with an authenticator code).
// The backend deletes the account immediately — there is no grace period,
// so the copy must not promise one. Deactivation has no backend endpoint
// at all (only an unimplemented admin stub), so it is honestly disabled
// instead of faking success with a toast.
const DangerZone = ({ t, showToast }) => {
  const { user } = useAuth();
  const dangerUsername = user?.username || "yourusername";
  const [step, setStep] = useState(0);
  const [passConfirm, setPassConfirm] = useState("");
  const [usernameConfirm, setUsernameConfirm] = useState("");
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showStepUpModal, setShowStepUpModal] = useState(false);
  const steps = ["Download Data", "Confirm Password", "Type Username", "Final Warning"];

  const handleExport = async () => {
    setExporting(true);
    try {
      const response = await api.get('/account/privacy/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `cpa_my_data_${user?.id || "export"}.json`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      showToast('Data export downloaded.', 'success');
    } catch (e) {
      showToast(e?.response?.data?.message || 'Failed to export data.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const executeDelete = async (stepUpToken = null) => {
    setDeleting(true);
    try {
      await api.delete('/account', {
        data: passConfirm ? { password: passConfirm } : {},
        headers: stepUpToken ? { 'X-Step-Up-Token': stepUpToken } : undefined,
      });
      clearStoredAuthCredentials();
      showToast('Your account has been deleted.', 'success');
      window.location.href = "/login";
    } catch (err) {
      const errCode = err?.response?.data?.error;
      if (errCode === 'STEP_UP_REQUIRED') {
        setShowStepUpModal(true);
        return;
      }
      if (errCode === 'WRONG_PASSWORD') {
        showToast('That password is incorrect — account was not deleted.', 'error');
        setStep(2);
        return;
      }
      if (errCode === 'PASSWORD_REQUIRED') {
        showToast('Enter your password to confirm deletion.', 'error');
        setStep(2);
        return;
      }
      showToast(err?.response?.data?.message || 'Failed to delete account. Nothing was deleted.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <SectionHeader title="⚠️ Danger Zone" sub="Irreversible actions — proceed with extreme caution" t={t} />

      <TwoFactorModal
        isOpen={showStepUpModal}
        onClose={() => setShowStepUpModal(false)}
        onSuccess={async (result) => {
          setShowStepUpModal(false);
          await executeDelete(result?.step_up_token || null);
        }}
        action="account_delete"
        userEmail={user?.email}
        mode="step_up"
        title="Confirm Identity (Step-Up Verification)"
        description="Please verify with your 6-digit authenticator code or recovery code to delete your account."
      />

      {/* Download Data */}
      <Card t={t} style={{ marginBottom: 14, borderColor: t.warning + "44" }}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          <div style={{ width: 40, height: 40, borderRadius: 11, background: t.warningSoft, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Ic p={I.download} s={18} c={t.warning} />
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ fontWeight: 700, fontSize: 14, color: t.text, fontFamily: "'Space Grotesk',sans-serif", marginBottom: 4 }}>Download Account Data</p>
            <p style={{ fontSize: 12, color: t.text2, marginBottom: 12 }}>Export all your posts, certs, saved items, and profile data before any action.</p>
            <Btn label={exporting ? "Preparing…" : "Download Data Export"} variant="soft" t={t} icon="download" loading={exporting} disabled={exporting} onClick={handleExport} />
          </div>
        </div>
      </Card>

      {/* Deactivate — no backend endpoint exists yet */}
      <Card t={t} style={{ marginBottom: 14, borderColor: t.warning + "44" }}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          <div style={{ width: 40, height: 40, borderRadius: 11, background: t.warningSoft, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Ic p={I.eye} s={18} c={t.warning} />
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ fontWeight: 700, fontSize: 14, color: t.text, fontFamily: "'Space Grotesk',sans-serif", marginBottom: 4 }}>Deactivate Account</p>
            <p style={{ fontSize: 12, color: t.text2, marginBottom: 12 }}>
              Temporarily hiding your profile is not available yet — there is no
              backend support for deactivation, so this button is disabled rather
              than pretending to work. You can log out for now, or delete your
              account permanently below.
            </p>
            <Btn label="Deactivation Not Available Yet" variant="danger" t={t} icon="eyeOff" disabled />
          </div>
        </div>
      </Card>

      {/* Delete Account */}
      <Card t={t} style={{ borderColor: t.danger + "44", background: t.isDark ? "rgba(244,63,94,.04)" : "rgba(220,38,38,.03)" }}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          <div style={{ width: 40, height: 40, borderRadius: 11, background: t.dangerSoft, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Ic p={I.trash} s={18} c={t.danger} />
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ fontWeight: 700, fontSize: 14, color: t.danger, fontFamily: "'Space Grotesk',sans-serif", marginBottom: 4 }}>Delete Account Permanently</p>
            <p style={{ fontSize: 12, color: t.text2, marginBottom: 14 }}>This permanently deletes your account and all its data immediately. There is no grace period and it cannot be undone.</p>

            {step === 0 && <Btn label="Begin Deletion Process" danger t={t} icon="trash" onClick={() => setStep(1)} />}

            {step > 0 && (
              <div>
                {/* Progress */}
                <div style={{ display: "flex", gap: 4, marginBottom: 16 }}>
                  {steps.map((s, i) => (
                    <div key={i} style={{ flex: 1, height: 3, borderRadius: 2, background: i < step ? t.danger : t.text3 }} />
                  ))}
                </div>
                <p style={{ fontSize: 12, color: t.danger, fontWeight: 700, marginBottom: 12 }}>Step {step} of {steps.length}: {steps[step - 1]}</p>

                {step === 1 && (
                  <div>
                    <p style={{ fontSize: 12, color: t.text2, marginBottom: 10 }}>We strongly recommend downloading your data first.</p>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <Btn label={exporting ? "Preparing…" : "Download Data Export"} variant="soft" t={t} small icon="download" loading={exporting} disabled={exporting} onClick={handleExport} />
                      <Btn label="Back" variant="ghost" t={t} small onClick={() => setStep(0)} />
                      <Btn label="Continue" danger t={t} small onClick={() => setStep(2)} />
                    </div>
                  </div>
                )}
                {step === 2 && (
                  <div>
                    <Field label="Enter Your Password" t={t} hint="Leave blank only if you sign in with Google/GitHub and never set a password."><Input value={passConfirm} onChange={setPassConfirm} type="password" placeholder="Current password" t={t} /></Field>
                    <div style={{ display: "flex", gap: 8 }}>
                      <Btn label="Back" variant="ghost" t={t} small onClick={() => setStep(1)} />
                      <Btn label="Continue" danger t={t} small onClick={() => setStep(3)} />
                    </div>
                  </div>
                )}
                {step === 3 && (
                  <div>
                    <Field label={`Type "@${dangerUsername}" to confirm`} t={t}><Input value={usernameConfirm} onChange={setUsernameConfirm} placeholder={`@${dangerUsername}`} t={t} /></Field>
                    <div style={{ display: "flex", gap: 8 }}>
                      <Btn label="Back" variant="ghost" t={t} small onClick={() => setStep(2)} />
                      <Btn label="Continue" danger t={t} small disabled={usernameConfirm !== `@${dangerUsername}`} onClick={() => usernameConfirm === `@${dangerUsername}` && setStep(4)} />
                    </div>
                  </div>
                )}
                {step === 4 && (
                  <div style={{ background: t.dangerSoft, borderRadius: 12, padding: 14 }}>
                    <p style={{ fontSize: 13, color: t.danger, fontWeight: 700, marginBottom: 6 }}>⚠️ Final Warning</p>
                    <p style={{ fontSize: 12, color: t.text2, marginBottom: 12 }}>Your account will be deleted immediately and permanently. If two-factor authentication is on, you will be asked for an authenticator code first.</p>
                    <div style={{ display: "flex", gap: 8 }}>
                      <Btn label="Cancel" variant="ghost" t={t} small disabled={deleting} onClick={() => { setStep(0); setPassConfirm(""); setUsernameConfirm(""); }} />
                      <Btn label={deleting ? "Deleting…" : "Delete My Account"} danger t={t} small loading={deleting} disabled={deleting} onClick={() => executeDelete(null)} />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};

// 12. LOGOUT
const Logout = ({ t, showToast }) => {
  const { user } = useAuth();
  const [remember, setRemember] = useState(true);
  const displayName = user?.name || user?.username || "Account";
  const handle = user?.username ? `@${user.username}` : "";
  const accountLabel = user?.account_type === "professional" ? "Pro Account" : "Personal Account";
  const initial = displayName.charAt(0).toUpperCase();
  return (
    <div>
      <SectionHeader title="Sign Out" sub="Manage your session and device access" t={t} />
      <Card t={t} style={{ marginBottom: 14, textAlign: "center", padding: "32px 20px" }}>
        <div style={{ width: 72, height: 72, borderRadius: 20, background: `linear-gradient(135deg,${t.accent},${t.accentAlt})`, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", fontSize: 28, fontWeight: 800, color: "#fff", fontFamily: "'Space Grotesk',sans-serif" }}>
          {initial}
        </div>
        <p style={{ fontSize: 18, fontWeight: 800, color: t.text, fontFamily: "'Space Grotesk',sans-serif", marginBottom: 8 }}>{displayName}</p>
        <p style={{ fontSize: 13, color: t.text2, marginBottom: 20 }}>{handle}{handle ? " · " : ""}{accountLabel}</p>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, marginBottom: 24, padding: "12px 16px", background: t.isDark ? "rgba(255,255,255,.04)" : "rgba(0,0,0,.04)", borderRadius: 12 }}>
          <Toggle on={remember} onChange={setRemember} t={t} size="sm" />
          <span style={{ fontSize: 13, color: t.text2 }}>Remember this device</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <Btn label="Logout This Device" t={t} icon="logout" danger full onClick={async () => {
            try { await api.post("/auth/logout"); window.location.href = "/login"; }
            catch { showToast("Logout failed", "error"); }
          }} />
          <Btn label="Logout All Devices" variant="danger" t={t} icon="refresh" full onClick={async () => {
            try { await api.post("/auth/logout-all"); window.location.href = "/login"; }
            catch { showToast("Failed to sign out all devices", "error"); }
          }} />
        </div>
      </Card>
    </div>
  );
};

// ─── NAV CONFIG ───────────────────────────────────────────────────────────────
const NAV = [
  { id: "profile", label: "Edit Profile", icon: "user", group: "Identity" },
  { id: "education", label: "Education & Certs", icon: "award", group: "Identity" },
  { id: "notifications", label: "Notifications", icon: "bell", group: "Activity" },
  { id: "insights", label: "Your Insights", icon: "chart", group: "Activity" },
  { id: "professional", label: "Professional Account", icon: "briefcase", group: "Business" },
  { id: "security", label: "Security & Auth", icon: "lock", group: "Privacy" },
  { id: "messages", label: "Messages", icon: "msg", group: "Interactions" },
  { id: "saved", label: "Saved Settings", icon: "bookmark", group: "Interactions" },
  { id: "appearance", label: "Appearance", icon: "palette", group: "Preferences" },
  { id: "language", label: "Language", icon: "globe", group: "Preferences" },
  { id: "privacy", label: "Privacy & Data", icon: "shield", group: "Preferences" },
  { id: "danger", label: "Danger Zone", icon: "trash", group: "System", isDanger: true },
  { id: "logout", label: "Logout", icon: "logout", group: "System", isDanger: true },
];

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function Settings({ initialSection = "profile" }) {
  const { resolvedTheme, setTheme } = useTheme();
  const { user } = useAuth();
  const isDark = resolvedTheme === 'dark';
  const setIsDark = (v) => setTheme(v ? 'dark' : 'light');
  const [active, setActive] = useState(() => {
    // Deep link support: /settings?section=security (e.g. profile 2FA card)
    if (typeof window !== 'undefined') {
      const section = new URLSearchParams(window.location.search).get('section');
      if (section && NAV.some(n => n.id === section)) return section;
    }
    return initialSection;
  });
  const [search, setSearch] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [toasts, setToasts] = useState([]);
  const t = isDark ? THEMES.dark : THEMES.light;

  // Real user display values — used in sidebar and mobile header
  const displayName = user?.name || user?.username || "Account";
  const displayHandle = user?.username ? `@${user.username}` : "";
  const avatarInitial = displayName.charAt(0).toUpperCase();
  const accountType = user?.account_type === "professional" ? "PRO" : "PERSONAL";

  const showToast = useCallback((message, type = "success") => {
    const id = Date.now();
    setToasts(p => [...p, { id, message, type }]);
    setTimeout(() => setToasts(p => p.filter(x => x.id !== id)), 3000);
  }, []);

  const filtered = search ? NAV.filter(n => n.label.toLowerCase().includes(search.toLowerCase())) : NAV;
  const groups = [...new Set(filtered.map(n => n.group))];

  const renderPanel = () => {
    const props = { t, showToast, isDark, setIsDark };
    switch (active) {
      case "profile": return <EditProfile {...props} />;
      case "education": return <EducationCerts {...props} />;
      case "notifications": return <Notifications {...props} />;
      case "insights": return <Insights {...props} />;
      case "professional": return <Professional {...props} />;
      case "security": return <Security {...props} />;
      case "messages": return <Messages {...props} />;
      case "saved": return <Saved {...props} />;
      case "appearance": return <Appearance {...props} />;
      case "language": return <Language {...props} />;
      case "privacy": return <PrivacySettings {...props} />;
      case "danger": return <DangerZone {...props} />;
      case "logout": return <Logout {...props} />;
      default: return null;
    }
  };

  return (
    <div style={{ fontFamily: "'Manrope','Manrope',sans-serif", background: t.bg, minHeight: "100vh", color: t.text, transition: "background .4s,color .4s" }}>
      <GlobalStyles />

      {/* CPA Background Ambient — matches login dark bg depth */}
      {isDark && <>
        <div style={{ position: "fixed", top: -120, left: -80, width: 480, height: 480, borderRadius: "50%", background: "radial-gradient(circle, rgba(138,43,255,0.07) 0%, transparent 68%)", pointerEvents: "none", zIndex: 0, animation: "glowPulse 5s ease infinite" }} />
        <div style={{ position: "fixed", bottom: -60, right: -80, width: 380, height: 380, borderRadius: "50%", background: "radial-gradient(circle, rgba(77,163,255,0.05) 0%, transparent 68%)", pointerEvents: "none", zIndex: 0 }} />
        <div style={{ position: "fixed", top: "40%", left: "30%", width: 200, height: 200, borderRadius: "50%", background: "radial-gradient(circle, rgba(98,0,234,0.04) 0%, transparent 70%)", pointerEvents: "none", zIndex: 0 }} />
      </>}

      {/* ── MOBILE HEADER ── */}
      <style>{`
        .cpa-mobile-header { display: none !important; }
        .cpa-desktop-sidebar { display: flex !important; }
        @media (max-width: 768px) {
          .cpa-mobile-header  { display: flex !important; }
          .cpa-desktop-sidebar { display: none !important; }
          .cpa-desktop-layout { flex-direction: column !important; }
          .cpa-content-panel  { padding: 20px 16px 100px !important; max-height: unset !important; overflow-y: unset !important; }
        }
        @keyframes slideInFromLeft {
          from { transform: translateX(-100%); opacity: 0; }
          to   { transform: translateX(0); opacity: 1; }
        }
      `}</style>
      <div className="cpa-mobile-header" style={{
        position: "sticky", top: 0, zIndex: 50,
        background: t.headerBg, backdropFilter: "blur(24px)",
        WebkitBackdropFilter: "blur(24px)",
        borderBottom: `1px solid ${t.sep}`,
        padding: "0 16px", height: 56,
        alignItems: "center", justifyContent: "space-between",
      }}>
        {/* Left purple accent bar */}
        <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 1, background: `linear-gradient(90deg, ${t.accent}, transparent)`, opacity: .5 }} />
        <button onClick={() => setMobileNav(true)} style={{
          width: 36, height: 36, borderRadius: 9,
          border: `1px solid ${t.cardBorder}`, background: t.isDark ? "rgba(255,255,255,0.04)" : t.card,
          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Ic p={I.settings2} s={16} c={t.text2} />
        </button>
        <div style={{
          fontWeight: 700, fontSize: 15,
          fontFamily: "'Space Grotesk', sans-serif",
          letterSpacing: ".01em", color: t.text,
        }}>
          {NAV.find(n => n.id === active)?.label || "Settings"}
        </div>
        <button onClick={() => setIsDark(!isDark)} style={{
          width: 36, height: 36, borderRadius: 9,
          border: `1px solid ${t.isDark ? "rgba(138,43,255,0.35)" : "rgba(123,44,255,0.25)"}`,
          background: t.accentSoft,
          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: t.isDark ? `0 0 12px rgba(138,43,255,0.25)` : "none",
        }}>
          <Ic p={isDark ? I.sun : I.moon} s={15} c={t.neon} />
        </button>
      </div>

      {/* ── MOBILE NAV OVERLAY ── */}
      {mobileNav && (
        <div className="mobile-nav-overlay" style={{ position: "fixed", inset: 0, zIndex: 200, display: "flex" }}>
          <div onClick={() => setMobileNav(false)} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.75)", backdropFilter: "blur(6px)" }} />
          <div style={{
            position: "relative", width: 272, background: t.sidebarBg,
            height: "100%", overflowY: "auto", padding: "20px 10px",
            borderRight: `1px solid ${t.sep}`,
            animation: "slideInFromLeft .25s cubic-bezier(.34,1.56,.64,1)",
            boxShadow: t.isDark ? `4px 0 40px rgba(0,0,0,0.8)` : `4px 0 24px rgba(0,0,0,0.12)`,
          }}>
            {/* Logo area */}
            <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 8px 18px", borderBottom: `1px solid ${t.sep}`, marginBottom: 14 }}>
              <div style={{
                width: 38, height: 38, borderRadius: 10,
                background: `linear-gradient(135deg, #8a2bff 0%, #4da3ff 100%)`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 16, fontWeight: 700, color: "#fff",
                fontFamily: "'Space Grotesk', sans-serif",
                boxShadow: t.isDark ? `0 0 18px rgba(138,43,255,0.5)` : t.shadowSm,
              }}>{avatarInitial}</div>
              <div>
                <p style={{ fontSize: 13, fontWeight: 700, color: t.text, fontFamily: "'Space Grotesk', sans-serif", letterSpacing: "-.01em" }}>{displayName}</p>
                <p style={{ fontSize: 10.5, color: t.text2, fontFamily: "'Manrope', sans-serif", letterSpacing: ".03em" }}>{displayHandle}</p>
              </div>
            </div>
            <div style={{ padding: "4px 0" }}>
              {groups.map(g => (
                <div key={g} style={{ marginBottom: 16 }}>
                  <p style={{
                    fontSize: 9.5, color: t.isDark ? "rgba(138,43,255,0.7)" : t.accent,
                    fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase",
                    fontFamily: "'Space Grotesk', sans-serif",
                    padding: "0 10px", marginBottom: 4,
                  }}>{g}</p>
                  {filtered.filter(n => n.group === g).map(n => (
                    <button key={n.id} className="cpa-nav-btn" onClick={() => { setActive(n.id); setMobileNav(false); }}
                      style={{
                        width: "100%", display: "flex", alignItems: "center", gap: 9,
                        padding: "9px 12px", borderRadius: 9, border: "none", cursor: "pointer",
                        background: active === n.id
                          ? n.isDanger ? t.dangerSoft : t.accentSoft
                          : "transparent",
                        color: active === n.id
                          ? n.isDanger ? t.danger : t.neon
                          : n.isDanger ? t.danger : t.text2,
                        marginBottom: 1,
                        fontFamily: "'Space Grotesk', sans-serif",
                        fontSize: 13.5, fontWeight: active === n.id ? 600 : 400,
                        letterSpacing: ".01em",
                        transition: "all .15s ease",
                        position: "relative",
                      }}>
                      {active === n.id && !n.isDanger && (
                        <div style={{ position: "absolute", left: 0, top: "20%", bottom: "20%", width: 3, borderRadius: "0 2px 2px 0", background: t.neon, boxShadow: `0 0 8px ${t.accentGlow}` }} />
                      )}
                      <Ic p={I[n.icon]} s={14} c={active === n.id ? (n.isDanger ? t.danger : t.neon) : (n.isDanger ? t.danger : t.text2)} />
                      {n.label}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── DESKTOP LAYOUT ── */}
      <div className="cpa-desktop-layout" style={{ display: "flex", maxWidth: 1240, margin: "0 auto", minHeight: "100vh", position: "relative", zIndex: 1 }}>

        {/* ── SIDEBAR ── */}
        <div className="desktop-sidebar cpa-desktop-sidebar" style={{
          width: 252, flexShrink: 0,
          position: "sticky", top: 0, height: "100vh", overflowY: "auto",
          background: t.sidebarBg,
          borderRight: `1px solid ${t.sep}`,
          padding: "22px 10px",
          flexDirection: "column",
        }}>
          {/* Subtle top neon line matching login header */}
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: `linear-gradient(90deg, ${t.accent}, ${t.accent2}, transparent)`, opacity: t.isDark ? .6 : .4 }} />

          {/* Logo */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 8px 18px", borderBottom: `1px solid ${t.sep}`, marginBottom: 18 }}>
            <div style={{
              width: 40, height: 40, borderRadius: 10,
              background: `linear-gradient(135deg, #8a2bff 0%, #4da3ff 100%)`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 17, fontWeight: 700, color: "#fff",
              fontFamily: "'Space Grotesk', sans-serif",
              boxShadow: t.isDark ? `0 0 20px rgba(138,43,255,0.52)` : t.shadowSm,
              flexShrink: 0,
            }}>{avatarInitial}</div>
            <div>
              <p style={{ fontSize: 13.5, fontWeight: 700, color: t.text, fontFamily: "'Space Grotesk', sans-serif", letterSpacing: "-.01em" }}>{displayName}</p>
              <div style={{ display: "flex", gap: 4, marginTop: 3 }}>
                <Badge label={accountType} color={t.badgeText} bg={t.badgeBg} />
              </div>
            </div>
          </div>

          {/* Search — terminal inspired */}
          <div style={{ position: "relative", marginBottom: 18 }}>
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search settings..."
              onFocus={() => setSearchFocused(true)} onBlur={() => setSearchFocused(false)}
              style={{
                width: "100%", padding: "8px 12px 8px 34px",
                background: searchFocused
                  ? t.isDark ? "rgba(138,43,255,0.08)" : "rgba(123,44,255,0.05)"
                  : t.inputBg,
                border: `1.5px solid ${searchFocused ? t.accent : t.inputBorder}`,
                borderRadius: 9, color: t.text, fontSize: 12.5,
                fontFamily: "'Manrope', sans-serif", outline: "none",
                transition: "all .2s",
                boxShadow: searchFocused && t.isDark ? `0 0 14px rgba(138,43,255,0.2)` : "none",
              }}
            />
            <div style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
              <Ic p={I.search} s={13} c={searchFocused ? t.neon : t.text3} />
            </div>
          </div>

          {/* Nav Groups */}
          <div style={{ flex: 1 }}>
            {groups.map(g => (
              <div key={g} style={{ marginBottom: 20 }}>
                {/* Group label — uppercase system label style */}
                <p style={{
                  fontSize: 9.5, fontWeight: 700, letterSpacing: ".13em",
                  textTransform: "uppercase", padding: "0 10px", marginBottom: 5,
                  fontFamily: "'Space Grotesk', sans-serif",
                  color: t.isDark ? "rgba(138,43,255,0.65)" : t.accent,
                }}>{g}</p>
                {filtered.filter(n => n.group === g).map(n => {
                  const isActive = active === n.id;
                  return (
                    <button key={n.id} className="cpa-nav-btn" onClick={() => setActive(n.id)}
                      style={{
                        width: "100%", display: "flex", alignItems: "center", gap: 9,
                        padding: "8px 10px 8px 14px", borderRadius: 9,
                        border: "none", cursor: "pointer",
                        background: isActive
                          ? n.isDanger ? t.dangerSoft : t.accentSoft
                          : "transparent",
                        color: isActive
                          ? n.isDanger ? t.danger : t.neon
                          : n.isDanger ? t.danger : t.text2,
                        marginBottom: 1,
                        transition: "all .15s ease",
                        fontFamily: "'Space Grotesk', sans-serif",
                        fontSize: 13, fontWeight: isActive ? 600 : 400,
                        letterSpacing: ".01em", textAlign: "left",
                        position: "relative",
                      }}>
                      {/* Active left indicator bar */}
                      {isActive && !n.isDanger && (
                        <div style={{
                          position: "absolute", left: 0, top: "18%", bottom: "18%",
                          width: 3, borderRadius: "0 2px 2px 0",
                          background: `linear-gradient(to bottom, ${t.accent}, ${t.accent2})`,
                          boxShadow: t.isDark ? `0 0 10px ${t.accentGlow}` : "none",
                        }} />
                      )}
                      <div style={{
                        width: 26, height: 26, borderRadius: 7, flexShrink: 0,
                        background: isActive
                          ? n.isDanger ? t.dangerSoft : t.isDark ? "rgba(138,43,255,0.2)" : "rgba(123,44,255,0.12)"
                          : "transparent",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        transition: "background .15s",
                      }}>
                        <Ic p={I[n.icon]} s={13} c={isActive ? (n.isDanger ? t.danger : t.neon) : (n.isDanger ? t.danger : t.text2)} />
                      </div>
                      <span style={{ flex: 1 }}>{n.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Theme Toggle at bottom */}
          <div style={{
            borderTop: `1px solid ${t.sep}`,
            paddingTop: 14, marginTop: 4,
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "14px 8px 0",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Ic p={isDark ? I.moon : I.sun} s={13} c={t.text2} />
              <span style={{ fontSize: 12, color: t.text2, fontFamily: "'Space Grotesk', sans-serif", letterSpacing: ".03em" }}>
                {isDark ? "DARK" : "LIGHT"}
              </span>
            </div>
            <Toggle on={isDark} onChange={setIsDark} t={t} size="sm" />
          </div>
        </div>

        {/* ── MAIN CONTENT PANEL ── */}
        <div className="cpa-content-panel" style={{
          flex: 1, padding: "36px 36px 64px",
          overflowY: "auto", maxHeight: "100vh",
          background: t.isDark ? "rgba(0,0,0,0.18)" : "transparent",
        }}>
          {/* Neon top accent line on content panel */}
          <div style={{
            position: "sticky", top: -36, zIndex: 10,
            height: 1, marginBottom: 36,
            background: t.isDark
              ? `linear-gradient(90deg, transparent, ${t.accent}55, ${t.accent2}33, transparent)`
              : `linear-gradient(90deg, transparent, ${t.accent}22, transparent)`,
            marginLeft: -36, marginRight: -36,
          }} />

          <div style={{ maxWidth: 672, margin: "0 auto", animation: "fadeIn .28s ease" }} key={active}>
            {renderPanel()}
          </div>
        </div>
      </div>

      {/* Toasts */}
      <Toast toasts={toasts} />
    </div>
  );
}
