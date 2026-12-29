import React from 'react';
import Link from 'next/link';
import UploadAuthGuard from '../../../src/components/notes/UploadAuthGuard';
import { UploadSteps } from '../../../src/components/notes/NotesSections';
import { createNote } from '../actions';

export const metadata = {
  title: 'Upload Study Material | Notes Arena',
  description: 'Contribute lecture notes, previous year question papers, lab manuals or cheatsheets to Notes Arena.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      'max-video-preview': -1,
      'max-image-preview': 'none',
      'max-snippet': -1,
    },
  },
};

export const dynamic = 'force-dynamic';

export default function UploadPage() {
  return (
    <>
      <style>{`
        .upload-container {
          max-width: 680px;
          margin: 0 auto;
          background: var(--surface);
          border: 1px solid var(--border-bright);
          border-radius: 24px;
          padding: clamp(20px, 5vw, 32px);
          box-shadow: var(--shadow-modal);
        }
        .upload-header {
          margin-bottom: 24px;
        }
        .upload-title {
          font-family: var(--font-display);
          font-size: 26px;
          font-weight: 700;
          color: var(--text);
          margin-bottom: 6px;
        }
      `}</style>

      <div style={{ display: 'flex', gap: 6, fontSize: 12, color: 'var(--sub)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 20 }}>
        <Link href="/notes">Notes</Link>
        <span>/</span>
        <span style={{ color: 'var(--green)' }}>Upload</span>
      </div>

      <div className="upload-container">
        <header className="upload-header">
          <h1 className="upload-title">Upload material, help the next learner</h1>
          <p style={{ color: 'var(--sub)', fontSize: 14 }}>
            Share notes, PYQs, cheatsheets or lab manuals. Upload a PDF file or link directly to Google Drive, YouTube, or GitHub — then classify it so learners from your college can find it.
          </p>
        </header>

        <UploadSteps />
        <UploadAuthGuard action={createNote} />
      </div>
    </>
  );
}
