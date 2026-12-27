'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  COLLEGE_PAGE_SIZE,
  buildCollegeSearchUrl,
  normalizeCollegeSearchResponse,
} from '../../lib/collegeSearch';
import InstitutionLogo from './InstitutionLogo';

const TYPE_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'university', label: 'University' },
  { value: 'college', label: 'College' },
  { value: 'institute', label: 'Institute' },
];
const DEBOUNCE_MS = 300;

/**
 * Searchable college picker replacing the native <select> that rendered all
 * ~1305 universities at once. Server-side search + pagination:
 *   GET /api/notes/autosuggest/college?q=&limit=&offset=&type=
 * Combobox/listbox ARIA pattern: ArrowUp/Down, Home/End, Enter, Escape;
 * type filter as a radio group; 44px touch targets and 16px input text so
 * mobile Safari does not zoom on focus.
 *
 * Props: value (college id), selectedCollege ({id,name,slug,...}|null),
 * onSelect(college|null), labelId (id of the visible <label>).
 */
export default function CollegeAutocomplete({ value, selectedCollege, onSelect, labelId }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const listboxId = `college-listbox-${uid}`;
  const inputId = `college-input-${uid}`;
  const statusId = `college-status-${uid}`;

  const [query, setQuery] = useState(selectedCollege?.name || '');
  const [institutionType, setInstitutionType] = useState('all');
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState([]);
  const [total, setTotal] = useState(null);
  const [nextOffset, setNextOffset] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);

  const rootRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const requestSeq = useRef(0);

  // Keep the input in sync when the parent preselects a college (edit flow).
  useEffect(() => {
    if (selectedCollege?.name) setQuery(selectedCollege.name);
  }, [selectedCollege?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchPage = useCallback(async ({ q, type, offset, append }) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const seq = ++requestSeq.current;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(
        buildCollegeSearchUrl({ q, limit: COLLEGE_PAGE_SIZE, offset, institutionType: type }),
        { signal: controller.signal },
      );
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload?.error || `Search failed (${res.status})`);
      if (seq !== requestSeq.current) return; // a newer search superseded this one
      const page = normalizeCollegeSearchResponse(payload, { limit: COLLEGE_PAGE_SIZE, offset });
      setOptions((prev) => {
        if (!append) return page.colleges;
        const seen = new Set(prev.map((c) => String(c.id)));
        return [...prev, ...page.colleges.filter((c) => !seen.has(String(c.id)))];
      });
      setTotal(page.total);
      setNextOffset(page.nextOffset);
      if (!append) setActiveIndex(page.colleges.length ? 0 : -1);
    } catch (err) {
      if (err.name === 'AbortError' || seq !== requestSeq.current) return;
      setError('College search is unavailable right now. Please retry.');
      if (!append) setOptions([]);
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, []);

  // Debounced search whenever the list is open and query/type changes.
  // A selected college's own name is not treated as a search query.
  const searchText = selectedCollege && query === selectedCollege.name ? '' : query.trim();
  useEffect(() => {
    if (!open) return undefined;
    const timer = setTimeout(
      () => fetchPage({ q: searchText, type: institutionType, offset: 0, append: false }),
      DEBOUNCE_MS,
    );
    return () => clearTimeout(timer);
  }, [open, searchText, institutionType, fetchPage]);

  useEffect(() => {
    const onPointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      abortRef.current?.abort();
    };
  }, []);

  const choose = (college) => {
    onSelect(college);
    setQuery(college.name);
    setOpen(false);
    setActiveIndex(-1);
  };

  const clear = () => {
    onSelect(null);
    setQuery('');
    setOptions([]);
    setTotal(null);
    setNextOffset(null);
    inputRef.current?.focus();
    setOpen(true);
  };

  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) { setOpen(true); return; }
      if (!options.length) return;
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((i) => (i + delta + options.length) % options.length);
    } else if (event.key === 'Home' && open && options.length) {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === 'End' && open && options.length) {
      event.preventDefault();
      setActiveIndex(options.length - 1);
    } else if (event.key === 'Enter' && open && activeIndex >= 0 && options[activeIndex]) {
      event.preventDefault();
      choose(options[activeIndex]);
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false);
      if (selectedCollege) setQuery(selectedCollege.name);
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  };

  const statusText = loading
    ? 'Searching colleges…'
    : error
      ? error
      : open
        ? options.length
          ? `${total ?? options.length} matching institution${(total ?? options.length) === 1 ? '' : 's'}`
          : 'No institutions match. Try a different name or type.'
        : '';

  return (
    <div ref={rootRef} className="college-autocomplete">
      <div className="college-type-filter" role="radiogroup" aria-label="Institution type">
        {TYPE_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={institutionType === opt.value}
            className={`college-type-chip${institutionType === opt.value ? ' active' : ''}`}
            onClick={() => { setInstitutionType(opt.value); setOpen(true); }}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="college-input-wrap">
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && activeIndex >= 0 && options[activeIndex]
              ? `${listboxId}-option-${options[activeIndex].id}`
              : undefined
          }
          aria-labelledby={labelId}
          aria-describedby={statusId}
          autoComplete="off"
          placeholder="Search university, college or institute…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            if (value) onSelect(null); // typing invalidates the previous pick
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
        />
        {(query || value) && (
          <button type="button" className="college-clear" aria-label="Clear selected college" onClick={clear}>
            ×
          </button>
        )}
      </div>

      <p id={statusId} className="college-status" role="status" aria-live="polite">
        {statusText}
      </p>

      {open && (
        <div className="college-listbox-wrap">
          <ul id={listboxId} role="listbox" aria-label="Institutions" className="college-listbox">
            {options.map((college, index) => (
              <li
                key={college.id}
                id={`${listboxId}-option-${college.id}`}
                role="option"
                aria-selected={String(college.id) === String(value)}
                className={`college-option${index === activeIndex ? ' active' : ''}`}
                onMouseEnter={() => setActiveIndex(index)}
                onPointerDown={(event) => { event.preventDefault(); choose(college); }}
              >
                <InstitutionLogo name={college.name} logo_url={college.logo_url} size={36} radius={9} />
                <span className="college-option-text">
                  <span className="college-option-name">{college.name}</span>
                  <span className="college-option-meta">
                    {[college.institution_type, college.location || college.state, college.university]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
              </li>
            ))}
            {!loading && !options.length && (
              <li className="college-empty" aria-hidden="true">
                {error ? 'Search unavailable — retry in a moment.' : 'No matches. Check the spelling or switch type to All.'}
              </li>
            )}
          </ul>
          {nextOffset != null && (
            <button
              type="button"
              className="college-load-more"
              disabled={loading}
              onClick={() => fetchPage({ q: searchText, type: institutionType, offset: nextOffset, append: true })}
            >
              {loading ? 'Loading…' : `Show more${total != null ? ` (${options.length} of ${total})` : ''}`}
            </button>
          )}
        </div>
      )}

      <style jsx>{`
        .college-autocomplete { position: relative; width: 100%; }
        .college-type-filter { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
        .college-type-chip {
          min-height: 36px; padding: 6px 14px; border-radius: 999px; cursor: pointer;
          border: 1px solid var(--border); background: var(--s2); color: var(--sub);
          font-size: 13px; font-weight: 600;
        }
        .college-type-chip.active { background: var(--surface); color: var(--green); border-color: var(--green); }
        .college-type-chip:focus-visible, .college-clear:focus-visible, .college-load-more:focus-visible {
          outline: 2px solid var(--green); outline-offset: 2px;
        }
        .college-input-wrap { position: relative; }
        .college-input-wrap input {
          width: 100%; box-sizing: border-box; min-height: 48px;
          padding: 12px 44px 12px 12px; font-size: 16px; /* prevents iOS focus zoom */
        }
        .college-clear {
          position: absolute; right: 4px; top: 50%; transform: translateY(-50%);
          width: 40px; height: 40px; border: 0; background: transparent;
          color: var(--sub); font-size: 22px; cursor: pointer; border-radius: 8px;
        }
        .college-status { margin: 6px 0 0; font-size: 12px; color: var(--sub); min-height: 16px; }
        .college-listbox-wrap {
          position: absolute; left: 0; right: 0; top: calc(100% + 4px); z-index: 50;
          background: var(--surface); border: 1px solid var(--border); border-radius: 10px;
          box-shadow: var(--shadow-card, 0 12px 32px rgba(0,0,0,0.18)); overflow: hidden;
        }
        .college-listbox {
          list-style: none; margin: 0; padding: 4px; overflow-y: auto;
          max-height: min(320px, 50vh); -webkit-overflow-scrolling: touch;
        }
        .college-option {
          display: flex; flex-direction: row; align-items: center; gap: 10px;
          min-height: 48px; padding: 8px 10px; border-radius: 8px; cursor: pointer;
          color: var(--text);
        }
        .college-option.active { background: var(--s2); }
        .college-option-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
        .college-option-name { font-size: 14px; font-weight: 600; overflow-wrap: anywhere; }
        .college-option-meta { font-size: 12px; color: var(--sub); text-transform: capitalize; }
        .college-empty { padding: 14px 10px; font-size: 13px; color: var(--sub); }
        .college-load-more {
          width: 100%; min-height: 48px; border: 0; border-top: 1px solid var(--border);
          background: var(--s2); color: var(--green); font-size: 14px; font-weight: 700; cursor: pointer;
        }
        .college-load-more:disabled { opacity: 0.6; cursor: wait; }
        @media (max-width: 640px) {
          .college-type-chip { flex: 1 1 auto; min-height: 44px; }
          .college-listbox { max-height: 45vh; }
        }
      `}</style>
    </div>
  );
}
