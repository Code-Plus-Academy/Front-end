'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import api from '@/src/api/axios';
import { recordConsivaFormConsent } from '@/src/utils/consivaConsent';

const POPULAR_UNIVERSITIES = [
  'Savitribai Phule Pune University (SPPU)',
  'Delhi University (DU)',
  'Mumbai University (MU)',
  'Visvesvaraya Technological University (VTU)',
  'JNTU Hyderabad',
  'Anna University',
  'Gujarat Technological University (GTU)',
  'Maharshi Dayanand University (MDU)',
  'Dr. A.P.J. Abdul Kalam Technical University (AKTU)',
];

export default function AddCollegeForm({ action }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [university, setUniversity] = useState('');
  const [location, setLocation] = useState('');
  const [existingColleges, setExistingColleges] = useState([]);
  const [logoUrl, setLogoUrl] = useState('');
  const [logoPreview, setLogoPreview] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);

  useEffect(() => {
    fetch('/api/notes/autosuggest/college')
      .then(r => r.json())
      .then(data => {
        if (data && data.colleges) {
          setExistingColleges(data.colleges);
        }
      })
      .catch(() => {});
  }, []);

  // Deduplication suggestions
  const getCollegeSuggestions = () => {
    if (!name || name.trim().length < 2) return [];
    const q = name.toLowerCase().trim();
    return existingColleges.filter(c => c.name.toLowerCase().includes(q)).slice(0, 3);
  };

  const getUniversitySuggestions = () => {
    if (!university || university.trim().length < 2) return [];
    const q = university.toLowerCase().trim();
    return POPULAR_UNIVERSITIES.filter(u => u.toLowerCase().includes(q)).slice(0, 3);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.target);

    try {
      const result = await action(formData);
      if (result?.error) {
        toast.error(result.error);
      } else {
        void recordConsivaFormConsent({
          formType: 'college_submission',
          formLabel: 'Add College Request',
          consentText: 'I agree to the terms and conditions.',
          consentGiven: true,
          fieldsDisclosed: ['name', 'university', 'phone', 'email', 'address', 'website'],
        });
        toast.success('Request submitted successfully!');
        router.push('/notes/colleges');
      }
    } catch (err) {
      toast.error('Failed to submit request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <label htmlFor="name" style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
          College / Institute Name <span style={{ color: 'var(--red)' }}>*</span>
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Pune Institute of Computer Technology"
          style={{ width: '100%' }}
        />

        {getCollegeSuggestions().length > 0 && (
          <div style={{ marginTop: 8, padding: 12, borderRadius: 8, background: 'rgba(0, 180, 216, 0.08)', border: '1px solid var(--green)' }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--green)', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
              <span className="material-symbols-rounded" style={{ fontSize: 16 }}>lightbulb</span>
              <span>Existing Indexed Colleges Found (Check before requesting):</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {getCollegeSuggestions().map(c => (
                <div
                  key={c.id}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 6,
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    fontSize: 13,
                    display: 'flex',
                    justify: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <div>
                    <strong style={{ color: 'var(--text)' }}>{c.name}</strong>
                    <span style={{ fontSize: 11, color: 'var(--sub)', marginLeft: 8 }}>{c.location || 'India'}</span>
                  </div>
                  <Link
                    href={`/notes/colleges/${c.slug}`}
                    target="_blank"
                    className="btn-ghost"
                    style={{ fontSize: 11, padding: '2px 8px', color: 'var(--green)' }}
                  >
                    View College ↗
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        <div>
          <label htmlFor="university" style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
            Affiliated University
          </label>
          <input
            id="university"
            name="university"
            type="text"
            value={university}
            onChange={(e) => setUniversity(e.target.value)}
            placeholder="e.g. SPPU"
            style={{ width: '100%' }}
          />

          {getUniversitySuggestions().length > 0 && (
            <div style={{ marginTop: 6, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {getUniversitySuggestions().map(u => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUniversity(u)}
                  style={{
                    fontSize: 11,
                    padding: '4px 8px',
                    borderRadius: 4,
                    background: 'var(--s2)',
                    border: '1px solid var(--border)',
                    color: 'var(--green)',
                    cursor: 'pointer'
                  }}
                >
                  + Use {u.split(' (')[1]?.replace(')', '') || u}
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <label htmlFor="location" style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
            Location / City <span style={{ color: 'var(--red)' }}>*</span>
          </label>
          <input
            id="location"
            name="location"
            type="text"
            required
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Pune, Maharashtra"
            style={{ width: '100%' }}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
        <div>
          <label htmlFor="website" style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
            Official Website URL
          </label>
          <input
            id="website"
            name="website"
            type="url"
            placeholder="e.g. https://www.pict.edu"
            style={{ width: '100%' }}
          />
        </div>

        <div>
          <label htmlFor="phone" style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
            Contact Phone Number
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={15}
            pattern="[+0-9][0-9 ]{9,14}"
            title="Enter a valid phone number (digits, optional +91)"
            onInput={(e) => { e.target.value = e.target.value.replace(/[^+0-9 ]/g, '').slice(0, 15); }}
            placeholder="e.g. +91 20 2437 1101"
            style={{ width: '100%' }}
          />
        </div>
      </div>

      <div>
        <label htmlFor="email" style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
          Contact Email Address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          placeholder="e.g. info@pict.edu"
          style={{ width: '100%' }}
        />
      </div>

      <div>
        <label htmlFor="address" style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
          Full Campus Address
        </label>
        <textarea
          id="address"
          name="address"
          rows={2}
          placeholder="e.g. Survey No. 27, Near Trimurti Chowk, Dhankawadi, Pune, Maharashtra 411043"
          style={{ width: '100%', resize: 'vertical' }}
        />
      </div>

      <div>
        <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
          Institution Logo / Profile Picture
        </label>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          {logoPreview ? (
            <div style={{ position: 'relative', width: 64, height: 64, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--s2)' }}>
              <img src={logoPreview} alt="Logo Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              <button
                type="button"
                onClick={() => { setLogoPreview(''); setLogoUrl(''); }}
                style={{ position: 'absolute', top: 2, right: 2, background: 'rgba(0,0,0,0.7)', color: '#fff', border: 'none', borderRadius: '50%', width: 18, height: 18, fontSize: 10, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                ✕
              </button>
            </div>
          ) : (
            <div style={{ width: 64, height: 64, borderRadius: 12, border: '2px dashed var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--s2)', color: 'var(--sub)' }}>
              <span className="material-symbols-rounded" style={{ fontSize: 28 }}>school</span>
            </div>
          )}

          <div style={{ flex: 1, minWidth: 200, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <input
              type="file"
              accept="image/*"
              id="logo_file"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setUploadingLogo(true);
                try {
                  const fd = new FormData();
                  fd.append('file', file);
                  fd.append('folder', 'colleges');
                  const res = await api.post('/upload/media', fd, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                  });
                  const data = res.data || {};
                  if (data.url || data.secure_url || data.file_url) {
                    const url = data.url || data.secure_url || data.file_url;
                    setLogoUrl(url);
                    setLogoPreview(url);
                    toast.success('Logo uploaded!');
                  } else {
                    // Fallback to local object URL preview
                    const localUrl = URL.createObjectURL(file);
                    setLogoPreview(localUrl);
                  }
                } catch {
                  const localUrl = URL.createObjectURL(file);
                  setLogoPreview(localUrl);
                } finally {
                  setUploadingLogo(false);
                }
              }}
              style={{ display: 'none' }}
            />
            <div style={{ display: 'flex', gap: 8 }}>
              <label
                htmlFor="logo_file"
                className="btn-secondary"
                style={{ fontSize: 12, padding: '6px 12px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
              >
                <span className="material-symbols-rounded" style={{ fontSize: 16 }}>upload</span>
                {uploadingLogo ? 'Uploading...' : 'Upload Image'}
              </label>
              <span style={{ fontSize: 12, color: 'var(--sub)', alignSelf: 'center' }}>or paste URL below</span>
            </div>
            <input
              id="logo_url"
              name="logo_url"
              type="url"
              value={logoUrl}
              onChange={(e) => { setLogoUrl(e.target.value); setLogoPreview(e.target.value); }}
              placeholder="https://example.com/college-logo.png"
              style={{ width: '100%', fontSize: 12 }}
            />
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="description" style={{ display: 'block', fontSize: 13, fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>
          College Description / About
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          placeholder="e.g. Autonomous engineering institute offering undergraduate & postgraduate degrees."
          style={{ width: '100%', resize: 'vertical' }}
        />
      </div>

      <label
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 8,
          fontSize: 13,
          lineHeight: 1.45,
          color: 'var(--sub)',
          cursor: 'pointer',
        }}
      >
        <input type="checkbox" name="consent" required style={{ marginTop: 2, flexShrink: 0 }} />
        <span>I agree to the terms and conditions.</span>
      </label>

      <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
        <button
          type="submit"
          disabled={loading}
          className="btn-primary"
          style={{ flex: 1, padding: '12px' }}
        >
          {loading ? 'Submitting...' : 'Submit Request'}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="btn-secondary"
          style={{ flex: 1, padding: '12px' }}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
