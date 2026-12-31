'use client';

// Own-profile content edit sheet — modelled on the founder's YouTube
// "Edit video" screenshot (2026-12-31): cover preview + duration,
// Title, Visibility, Description, Tags, Save top-right.
// Only fields with a real backend save path are shown (see
// src/lib/contentEdit.js editFieldsFor); cover is preview-only because
// there is no thumbnail-replace upload wired for these types on web.
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Globe, Lock, Link2, Loader2, Play, Tag, AlignLeft, Type } from 'lucide-react';
import api from '../../api/axios';
import {
  CONTENT_EDIT_LABELS, CONTENT_EDIT_LIMITS, VISIBILITY_OPTIONS,
  buildEditRequest, editFieldsFor, formFromRecord, parseTagsInput, validateEdit,
} from '../../lib/contentEdit';

const FETCHERS = {
  post: async (id) => (await api.get(`/posts/${id}`)).data?.post,
  quick: async (id) => (await api.get(`/videos/${id}`)).data?.video,
  deep: async (id) => (await api.get(`/videos/${id}`)).data?.video,
  notes: async (id) => (await api.get(`/notes/${id}/edit`)).data?.note,
  articles: async (id) => (await api.get(`/articles/${id}/edit`)).data?.article,
};

function fmtDuration(item) {
  const s = Number(item?.duration_seconds || item?.duration || 0);
  if (!s) return '';
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}

export default function ContentEditSheet({ kind, item, C, isDark, onClose, onSaved }) {
  const label = CONTENT_EDIT_LABELS[kind] || 'Content';
  const limits = CONTENT_EDIT_LIMITS[kind] || CONTENT_EDIT_LIMITS.post;
  const fields = editFieldsFor(kind);
  const [record, setRecord] = useState(null);
  const [form, setForm] = useState(() => formFromRecord(kind, {}, item));
  const [tagsText, setTagsText] = useState(() => (form.tags || []).join(', '));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [initial, setInitial] = useState(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const rec = await FETCHERS[kind](item.id);
        if (!alive) return;
        if (!rec) throw new Error('not-found');
        const f = formFromRecord(kind, rec, item);
        setRecord(rec); setForm(f); setTagsText((f.tags || []).join(', '));
        setInitial(JSON.stringify({ ...f, tagsText: (f.tags || []).join(', ') }));
      } catch {
        if (alive) setError('Could not load this content for editing. Close and try again.');
      } finally { if (alive) setLoading(false); }
    })();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { alive = false; document.body.style.overflow = prev; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, item.id]);

  const dirty = useMemo(() => initial !== null
    && JSON.stringify({ ...form, tagsText }) !== initial, [form, tagsText, initial]);
  const validationError = validateEdit(kind, { ...form, tags: parseTagsInput(tagsText) });
  const canSave = dirty && !validationError && !saving && !loading && !!record;

  const requestClose = () => {
    if (dirty && !window.confirm('Discard unsaved changes?')) return;
    onClose();
  };

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') requestClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty]);

  const save = async () => {
    if (!canSave) return;
    setSaving(true); setError('');
    try {
      const req = buildEditRequest(kind, item.id, record, { ...form, tags: parseTagsInput(tagsText) });
      const res = await api[req.method](req.url, req.data);
      const saved = res.data?.video || res.data?.note || res.data?.article || res.data?.post || {};
      onSaved({
        ...item,
        title: fields.title ? form.title.trim() : (saved.title || item.title),
        description: fields.caption ? form.caption.trim() : form.description.trim(),
        visibility: fields.visibility ? form.visibility : item.visibility,
        tags: parseTagsInput(tagsText),
        slug: saved.slug || item.slug,
      });
    } catch (e) {
      setError(e?.response?.data?.message || e?.response?.data?.error || 'Could not save changes. Try again.');
      setSaving(false);
    }
  };

  const row = {
    display: 'flex', gap: 14, alignItems: 'flex-start', width: '100%',
    padding: '16px 2px', borderBottom: `1px solid ${C.border}`, boxSizing: 'border-box',
  };
  const fieldLabel = { fontSize: 12.5, color: C.textMuted, fontWeight: 600, marginBottom: 4 };
  const input = {
    width: '100%', boxSizing: 'border-box', border: 'none', outline: 'none',
    background: 'transparent', color: C.text, fontSize: 16, fontFamily: 'inherit',
    padding: 0, resize: 'vertical', lineHeight: 1.4,
  };
  const counter = (value, max) => (
    <div style={{ fontSize: 11.5, color: String(value).length > max ? '#EF4444' : C.textMuted, textAlign: 'right', marginTop: 4 }}>
      {String(value).length}/{max}
    </div>
  );
  const cover = record?.thumbnail_url || record?.og_image_url || item.thumbnail_url;

  return (
    <div role="dialog" aria-modal="true" aria-label={`Edit ${label}`}
      style={{ position: 'fixed', inset: 0, zIndex: 1400, background: C.bg, overflowY: 'auto', WebkitOverflowScrolling: 'touch' }}>
      <div style={{ maxWidth: 720, margin: '0 auto', padding: '0 16px calc(40px + env(safe-area-inset-bottom))', boxSizing: 'border-box' }}>
        <div style={{
          position: 'sticky', top: 0, background: C.bg, zIndex: 2,
          display: 'flex', alignItems: 'center', gap: 10,
          paddingTop: 'calc(12px + env(safe-area-inset-top))', paddingBottom: 12,
        }}>
          <button type="button" aria-label="Back" onClick={requestClose}
            style={{ width: 40, height: 40, borderRadius: '50%', border: 'none', background: 'none', color: C.text, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ArrowLeft size={22} />
          </button>
          <h2 style={{ flex: 1, margin: 0, fontSize: 20, fontWeight: 900, color: C.text }}>Edit {label.toLowerCase()}</h2>
          <button type="button" disabled={!canSave} onClick={save}
            style={{
              padding: '10px 26px', borderRadius: 999, border: 'none', fontFamily: 'inherit',
              fontSize: 15, fontWeight: 800, cursor: canSave ? 'pointer' : 'not-allowed',
              background: canSave ? '#8B3DFF' : (isDark ? 'rgba(255,255,255,0.14)' : '#E5E7EB'),
              color: canSave ? '#fff' : C.textMuted,
            }}>
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>

        {loading ? (
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'center', padding: '64px 0', color: C.textMuted }}>
            <Loader2 size={20} className="animate-spin" /> Loading…
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', padding: '6px 2px 16px' }}>
              <div style={{
                position: 'relative', flex: '0 0 108px', width: 108, aspectRatio: kind === 'quick' ? '9/16' : '16/10',
                borderRadius: 12, overflow: 'hidden', background: isDark ? 'rgba(139,61,255,0.16)' : '#EEF2FF',
              }}>
                {cover
                  ? <img src={cover} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Play size={30} color="#8B3DFF" /></div>}
                {fmtDuration(item) && (
                  <span style={{ position: 'absolute', right: 6, bottom: 6, background: 'rgba(0,0,0,.75)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '2px 7px', borderRadius: 999 }}>{fmtDuration(item)}</span>
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={fieldLabel}>{fields.caption ? 'Caption' : 'Title'}</div>
                {fields.caption ? (
                  <>
                    <textarea value={form.caption} rows={4} maxLength={limits.description}
                      onChange={e => setForm(f => ({ ...f, caption: e.target.value }))}
                      aria-label="Caption" style={input} />
                    {counter(form.caption, limits.description)}
                  </>
                ) : (
                  <>
                    <textarea value={form.title} rows={3} maxLength={limits.title}
                      onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                      aria-label="Title" style={input} />
                    {counter(form.title, limits.title)}
                  </>
                )}
              </div>
            </div>

            {fields.visibility && (
              <div style={row}>
                {form.visibility === 'private' ? <Lock size={24} color={C.text} /> : form.visibility === 'unlisted' ? <Link2 size={24} color={C.text} /> : <Globe size={24} color={C.text} />}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={fieldLabel}>Visibility</div>
                  <select value={form.visibility} aria-label="Visibility"
                    onChange={e => setForm(f => ({ ...f, visibility: e.target.value }))}
                    style={{ ...input, fontWeight: 700, cursor: 'pointer' }}>
                    {VISIBILITY_OPTIONS.map(([v, text]) => <option key={v} value={v}>{text}</option>)}
                    {!VISIBILITY_OPTIONS.some(([v]) => v === form.visibility) && (
                      <option value={form.visibility}>{form.visibility}</option>
                    )}
                  </select>
                </div>
              </div>
            )}

            {fields.description && (
              <div style={row}>
                <AlignLeft size={24} color={C.text} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={fieldLabel}>Description</div>
                  <textarea value={form.description} rows={4} maxLength={limits.description}
                    placeholder="Add description"
                    onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                    aria-label="Description" style={input} />
                  {counter(form.description, limits.description)}
                </div>
              </div>
            )}

            {fields.tags && (
              <div style={row}>
                <Tag size={24} color={C.text} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={fieldLabel}>Tags (comma separated, max 8)</div>
                  <input value={tagsText} onChange={e => setTagsText(e.target.value)}
                    placeholder="e.g. React, System Design" aria-label="Tags" style={input} />
                </div>
              </div>
            )}

            <div style={row}>
              <Type size={24} color={C.textMuted} />
              <div style={{ fontSize: 13.5, color: C.textMuted, lineHeight: 1.5 }}>
                Cover, audience, location, playlists, paid promotion, comments and AI-use
                settings are not editable for {label.toLowerCase()}s on web yet — no backend
                field exists for them, so they are not shown as fake controls.
              </div>
            </div>

            {(error || (dirty && validationError)) && (
              <div role="alert" style={{ marginTop: 16, padding: '12px 16px', borderRadius: 14, background: 'rgba(239,68,68,0.12)', color: '#DC2626', fontSize: 14, fontWeight: 600 }}>
                {error || validationError}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
