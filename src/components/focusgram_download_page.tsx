'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle, ArrowDownToLine, CalendarDays, ChevronDown, Copy,
  Download, ExternalLink, FileText, History, Loader2, Moon, RefreshCw,
  ShieldCheck, Smartphone, Sun, TerminalSquare,
} from 'lucide-react';
import { motion } from 'framer-motion';
import api, { baseApiUrl } from '../api/axios';
import { useTheme } from '../context/ThemeContext';
import FocusGramBrand, { FocusGramIcon } from './brand/FocusGramBrand';
import {
  androidRequirement, buildDownloadEndpoint, formatFileSize,
  formatPublishedDate,
} from '../utils/appReleaseDownload';

const PAGE_SIZE = 20;

function ReleaseBadge({ status, latest = false }: { status?: string; latest?: boolean }) {
  const label = latest ? 'Latest' : String(status || 'Published').toLowerCase() === 'deprecated' ? 'Deprecated' : 'Published';
  return <span className={latest ? 'fg-release-badge fg-release-badge-latest' : 'fg-release-badge'}>{label}</span>;
}

function ReleaseSkeleton(): React.ReactElement {
  return (
    <div className="fg-release-skeleton" aria-label="Loading latest FocusGram release">
      <div className="fg-skeleton-line fg-skeleton-wide" />
      <div className="fg-skeleton-line fg-skeleton-medium" />
      <div className="fg-skeleton-line fg-skeleton-short" />
      <div className="fg-skeleton-button" />
    </div>
  );
}

function Changelog({ items, compact = false }: { items?: unknown[]; compact?: boolean }) {
  if (!Array.isArray(items) || !items.length) return <p className="fg-muted">No changelog was provided for this release.</p>;
  return (
    <ul className={compact ? 'fg-changelog fg-changelog-compact' : 'fg-changelog'}>
      {items.map((item, index) => <li key={index}>{String(item)}</li>)}
    </ul>
  );
}

function downloadVersion(versionCode: number | string): void {
  const url = buildDownloadEndpoint(baseApiUrl, versionCode);
  window.location.assign(url);
}

export default function FocusGramDownloadPage(): React.ReactElement {
  const { resolvedTheme, toggleTheme } = useTheme();
  const [latest, setLatest] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [historyOffset, setHistoryOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [channels, setChannels] = useState<any[]>([]);
  const [expandedVersion, setExpandedVersion] = useState<number | string | null>(null);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState('');
  const [historyError, setHistoryError] = useState('');
  const [empty, setEmpty] = useState(false);
  const [copiedChecksum, setCopiedChecksum] = useState(false);
  const [copyAnnouncement, setCopyAnnouncement] = useState('');

  const loadLatest = useCallback(async () => {
    setLoading(true);
    setError('');
    setEmpty(false);
    try {
      const response = await api.get('/v1/app-releases/android/latest', {
        params: { channel: 'stable' },
        headers: { 'Cache-Control': 'no-cache' },
      });
      const payload = response.data;
      if (!payload?.release || payload?.channel !== 'stable') {
        setLatest(null);
        setEmpty(true);
      } else {
        setLatest(payload.release);
      }
    } catch (err) {
      if (err?.response?.status === 404) {
        setLatest(null);
        setEmpty(true);
      } else {
        setError('FocusGram release information is temporarily unavailable. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async (offset: number = 0, append: boolean = false) => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const response = await api.get('/v1/app-releases/android/history', {
        params: { channel: 'stable', limit: PAGE_SIZE, offset },
        headers: { 'Cache-Control': 'no-cache' },
      });
      const payload = response.data;
      const items = Array.isArray(payload?.releases) ? payload.releases : (Array.isArray(payload?.history) ? payload.history : []);
      setHistory((current) => append ? [...current, ...items] : items);
      setHistoryOffset(offset + items.length);
      setHasMore(Boolean(payload?.pagination?.has_more));
    } catch (_) {
      setHistoryError('Version history could not be loaded. Please retry.');
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const loadChannels = useCallback(async () => {
    try {
      const response = await api.get('/v1/app-releases/android/channels');
      setChannels(Array.isArray(response.data?.channels) ? response.data.channels.filter((item) => item.access_policy === 'public') : []);
    } catch (_) {
      setChannels([]);
    }
  }, []);

  const refresh = useCallback(async () => {
    await Promise.all([loadLatest(), loadHistory(0, false), loadChannels()]);
  }, [loadLatest, loadHistory, loadChannels]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const minimumAndroid = latest?.min_sdk != null ? androidRequirement(latest.min_sdk) : 'Android version requirement unavailable';

  async function copyChecksum(checksum: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(String(checksum));
      setCopiedChecksum(true);
      setCopyAnnouncement('SHA-256 checksum copied to clipboard.');
      window.setTimeout(() => setCopiedChecksum(false), 2200);
    } catch (_) {
      setCopyAnnouncement('Clipboard access is unavailable. Select and copy the checksum manually.');
    }
  }

  function beginDownload(versionCode: number | string): void {
    try {
      downloadVersion(versionCode);
    } catch (_) {
      setError('This download link is not available securely. Refresh the page and try again.');
    }
  }

  return (
    <main className="fg-download-page">
      <div className="fg-download-background" aria-hidden="true" />
      <header className="fg-download-header">
        <a href="/" className="fg-download-brand" aria-label="FocusGram home"><FocusGramBrand size={36} /></a>
        <div className="fg-header-actions">
          <span className="fg-stable-indicator"><span /> Official Android release</span>
          <button className="fg-theme-toggle" onClick={toggleTheme} aria-label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
            {resolvedTheme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </header>

      <section className="fg-download-hero">
        <motion.div className="fg-download-hero-copy" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .45 }}>
          <div className="fg-eyebrow"><span className="fg-eyebrow-dot" /> FOCUSGRAM FOR ANDROID</div>
          <h1>Your Focus.<br /><span>Your Gram.</span></h1>
          <p className="fg-hero-description">Get the official FocusGram Android app. Download verified releases directly from Code Plus Academy.</p>
          <div className="fg-trust-points">
            <span><ShieldCheck size={15} /> Verified APK</span>
            <span><Download size={15} /> Direct download</span>
            <span><Smartphone size={15} /> Android</span>
          </div>
        </motion.div>

        <motion.div className="fg-latest-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .5, delay: .08 }}>
          <div className="fg-latest-card-top"><div className="fg-app-icon"><FocusGramIcon size={42} /></div><div><span className="fg-card-kicker">LATEST STABLE RELEASE</span><h2>FocusGram Android</h2></div><ReleaseBadge latest /></div>
          {loading ? <ReleaseSkeleton /> : empty ? (
            <div className="fg-release-empty">
              <div className="fg-empty-icon"><Smartphone size={23} /></div>
              <strong>First release is on its way</strong>
              <p>There is no stable Android release available yet. Check back soon.</p>
              <button className="fg-download-button fg-download-button-muted" onClick={refresh}><RefreshCw size={16} /> Check again</button>
            </div>
          ) : error ? (
            <div className="fg-release-empty">
              <AlertTriangle size={24} />
              <strong>Could not load the latest release</strong>
              <p>{error}</p>
              <button className="fg-download-button fg-download-button-muted" onClick={refresh}><RefreshCw size={16} /> Retry</button>
            </div>
          ) : latest ? (
            <>
              <div className="fg-version-line"><strong>v{latest.version_name}</strong><span>Build {latest.version_code}</span></div>
              <div className="fg-release-meta">
                <span><FileText size={14} /> {formatFileSize(latest.file_size)}</span>
                <span><CalendarDays size={14} /> {formatPublishedDate(latest.published_at)}</span>
                <span><Smartphone size={14} /> {minimumAndroid}</span>
              </div>
              {latest.mandatory_update ? <div className="fg-mandatory-banner"><AlertTriangle size={16} /><span>This release is marked as a mandatory update. Install it to stay on a supported version.</span></div> : null}
              <button className="fg-download-button" onClick={() => beginDownload(latest.version_code)} aria-label={'Download FocusGram Android version ' + latest.version_name}>
                <ArrowDownToLine size={18} /> Download APK <span>{formatFileSize(latest.file_size)}</span>
              </button>
              <p className="fg-download-caption">Official FocusGram release · Secure CloudFront delivery</p>
              {channels.length ? <div className="fg-public-channels">Public channels: {channels.map((channel) => channel.channel).join(' · ')}</div> : null}
              {latest.sha256 ? <div className="fg-checksum">
                <div className="fg-checksum-head"><span>SHA-256 CHECKSUM</span><button onClick={() => copyChecksum(latest.sha256)} aria-label="Copy SHA-256 checksum"><Copy size={14} /> {copiedChecksum ? 'Copied' : 'Copy'}</button></div>
                <code>{latest.sha256}</code>
                <p>Use this checksum to confirm the APK you downloaded matches the verified release.</p>
                <span className="fg-sr-only" aria-live="polite">{copyAnnouncement}</span>
              </div> : null}
            </>
          ) : null}
        </motion.div>
      </section>

      {latest?.changelog?.length ? <section className="fg-download-section fg-changelog-section">
        <div className="fg-section-heading"><div><span>WHAT'S NEW</span><h2>Latest release notes</h2></div><span className="fg-section-version">v{latest.version_name}</span></div>
        <Changelog items={latest.changelog} />
      </section> : null}

      <section className="fg-download-section fg-history-section">
        <div className="fg-section-heading"><div><span>RELEASE ARCHIVE</span><h2>Version history</h2><p>Previously published FocusGram Android releases.</p></div><History size={23} /></div>
        {historyError ? <div className="fg-inline-error" role="alert">{historyError}<button onClick={() => loadHistory(0, false)}>Retry</button></div> : null}
        {history.length ? (
          <div className="fg-history-list">
            {history.map((item, index) => {
              const expanded = expandedVersion === item.version_code;
              const isLatest = latest?.version_code === item.version_code;
              const canDownload = ['published', 'deprecated'].includes(String(item.status || 'published').toLowerCase());
              return <article className="fg-history-item" key={item.version_code || index}>
                <div className="fg-history-main">
                  <div className="fg-history-version"><div className="fg-history-icon"><Smartphone size={17} /></div><div><strong>v{item.version_name}</strong><small>Build {item.version_code} · {formatPublishedDate(item.published_at)}</small></div></div>
                  <div className="fg-history-info"><span>{formatFileSize(item.file_size)}</span><ReleaseBadge status={item.status} latest={isLatest} /></div>
                  <div className="fg-history-actions">
                    <button className="fg-history-download" disabled={!canDownload} onClick={() => beginDownload(item.version_code)} aria-label={'Download version ' + item.version_name}><Download size={15} /> Download</button>
                    <button className="fg-history-expand" onClick={() => setExpandedVersion(expanded ? null : item.version_code)} aria-expanded={expanded} aria-label={'Show details for version ' + item.version_name}><ChevronDown size={17} className={expanded ? 'fg-chevron-open' : ''} /></button>
                  </div>
                </div>
                {expanded ? <div className="fg-history-expanded">
                  <Changelog items={item.changelog} compact />
                  {item.sha256 ? <div className="fg-history-checksum"><span>SHA-256</span><code>{item.sha256}</code><button onClick={() => copyChecksum(item.sha256)} aria-label={'Copy checksum for version ' + item.version_name}><Copy size={13} /> Copy</button></div> : null}
                </div> : null}
              </article>;
            })}
          </div>
        ) : historyLoading ? <div className="fg-history-loading"><Loader2 className="fg-spin" size={20} /> Loading version history…</div> : <div className="fg-history-empty">No published version history is available yet.</div>}
        {hasMore ? <button className="fg-load-more" disabled={historyLoading} onClick={() => loadHistory(historyOffset, true)}>{historyLoading ? <Loader2 className="fg-spin" size={16} /> : <ChevronDown size={16} />} Load more versions</button> : null}
      </section>

      <section className="fg-download-section fg-install-section">
        <div className="fg-section-heading"><div><span>QUICK SETUP</span><h2>Install FocusGram</h2><p>Install the official APK on your Android device.</p></div><TerminalSquare size={23} /></div>
        <div className="fg-install-steps">
          <div><span>01</span><div><strong>Download the APK</strong><p>Tap the Download APK button and wait for the file to finish downloading.</p></div></div>
          <div><span>02</span><div><strong>Allow this browser to install apps</strong><p>If Android asks, open Settings and allow your browser to install unknown apps. The exact setting name can vary by device.</p></div></div>
          <div><span>03</span><div><strong>Open and install</strong><p>Open the downloaded APK and follow Android's installation prompts. If updating, install over your existing FocusGram app.</p></div></div>
          <div><span>04</span><div><strong>Verify the release</strong><p>Compare the APK's SHA-256 checksum with the value shown above before installing if you need an integrity check.</p></div></div>
        </div>
        <div className="fg-install-note"><ShieldCheck size={17} /><p>Only install APKs downloaded from the official FocusGram distribution page. Android may show a security prompt for apps installed outside Google Play.</p></div>
      </section>

      <footer className="fg-download-footer">
        <FocusGramBrand size={32} />
        <p>Built by Code Plus Academy</p>
        <a href="https://codeplusacademy.in" target="_blank" rel="noopener noreferrer">Code Plus Academy <ExternalLink size={12} /></a>
      </footer>
    </main>
  );
}
