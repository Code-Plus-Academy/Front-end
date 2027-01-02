'use client';

import React from 'react';
import { FileText, Download } from 'lucide-react';

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return '';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

export default function DocumentMessageCard({ attachment, isMine }) {
  if (!attachment) return null;

  const fileName = attachment.file_name || attachment.title || 'Document';
  const fileExt = (attachment.file_extension || fileName.split('.').pop() || 'FILE').toUpperCase();
  const fileSize = formatBytes(attachment.file_size);
  const fileUrl = attachment.url;

  const handleDownload = (e) => {
    e.stopPropagation();
    if (!fileUrl) return;
    const link = document.createElement('a');
    link.href = fileUrl;
    link.download = fileName;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      onClick={handleDownload}
      className="flex items-center gap-3 p-3 rounded-2xl cursor-pointer transition-transform hover:scale-[1.01] active:scale-[0.99]"
      data-document-card={isMine ? 'mine' : 'theirs'}
      style={{
        // The card sits on the chat wallpaper (transparent bubble), so it
        // must carry its own readable surface: brand gradient + white text
        // for mine, white surface + dark text for theirs. The old
        // near-transparent white + white text was invisible on the light
        // wallpaper (founder screenshot 2027-01-02).
        background: isMine
          ? 'linear-gradient(135deg, #7A00FF 0%, #2563EB 100%)'
          : 'rgba(255, 255, 255, 0.96)',
        border: isMine
          ? '1px solid rgba(255, 255, 255, 0.18)'
          : '1px solid rgba(15, 23, 42, 0.10)',
        boxShadow: '0 2px 10px rgba(15, 23, 42, 0.10)',
        maxWidth: '340px',
        width: '100%',
        boxSizing: 'border-box',
      }}
    >
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-[11px] uppercase tracking-wider flex-shrink-0"
        style={{
          backgroundColor: fileExt === 'PDF' ? '#EF4444' : (fileExt.startsWith('DOC') ? '#3B82F6' : (fileExt.startsWith('XLS') ? '#10B981' : '#6366F1')),
          color: '#FFFFFF',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
        }}
      >
        {fileExt.slice(0, 4)}
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold truncate leading-snug" style={{ color: isMine ? '#FFFFFF' : '#0F172A' }}>
          {fileName}
        </p>
        <div className="flex items-center gap-2 mt-0.5 text-[10.5px] font-mono" style={{ color: isMine ? 'rgba(255,255,255,0.85)' : '#475569' }}>
          {fileSize && <span>{fileSize}</span>}
          <span>•</span>
          <span>{fileExt} Document</span>
        </div>
      </div>

      <button
        type="button"
        onClick={handleDownload}
        title="Download file"
        className="w-9 h-9 rounded-full flex items-center justify-center transition-colors flex-shrink-0"
        style={{
          backgroundColor: isMine ? 'rgba(255,255,255,0.18)' : 'rgba(109,40,217,0.12)',
          color: isMine ? '#FFFFFF' : '#6D28D9',
        }}
      >
        <Download size={14} />
      </button>
    </div>
  );
}
