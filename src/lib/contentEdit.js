// Own-profile content edit — shared pure logic (unit-tested).
// Limits mirror PR #152 inputLimits values (that PR is unmerged, so the
// constants are duplicated here with this note instead of importing it):
// video title 200, video description 2000, article/material title 150,
// article/material description 1000, post caption 2200.
export const CONTENT_EDIT_LIMITS = {
  post: { title: 2200, description: 2200 },
  quick: { title: 200, description: 2000 },
  deep: { title: 200, description: 2000 },
  notes: { title: 150, description: 1000 },
  articles: { title: 150, description: 1000 },
};

export const CONTENT_EDIT_LABELS = {
  post: 'Post',
  quick: 'Quick Bite',
  deep: 'Deep Bite',
  notes: 'Material',
  articles: 'Article',
};

// ContentActionMenu contentType per profile kind.
export const MENU_CONTENT_TYPE = {
  post: 'post', quick: 'short', deep: 'video', notes: 'resource', articles: 'article',
};

export const VISIBILITY_OPTIONS = [
  ['public', 'Public — anyone can see'],
  ['unlisted', 'Unlisted — anyone with the link'],
  ['private', 'Private — only you'],
];

// Which fields each type can really save through existing backend APIs
// (verified in Back-end routes/controllers 2026-12-31):
// - post: PATCH /posts/:id {description,tags,visibility} (title derived)
// - quick/deep: PUT /videos/:id full-row update (title,description,tags,visibility)
// - notes: PUT /notes/:id full update (title,description; no tags/visibility)
// - articles: PATCH /articles/:id {title,meta.description}; visibility only
//   via publish endpoint (republishes) so it is NOT offered here.
export function editFieldsFor(kind) {
  switch (kind) {
    case 'post': return { title: false, caption: true, description: false, visibility: true, tags: true };
    case 'quick':
    case 'deep': return { title: true, caption: false, description: true, visibility: true, tags: true };
    case 'notes': return { title: true, caption: false, description: true, visibility: false, tags: false };
    case 'articles': return { title: true, caption: false, description: true, visibility: false, tags: false };
    default: return { title: true, caption: false, description: true, visibility: false, tags: false };
  }
}

export function menuOptionsFor(isOwner) {
  return isOwner
    ? ['edit', 'delete', 'save', 'share', 'copy-link']
    : ['report', 'save', 'share', 'copy-link'];
}

const cleanTags = (tags) => [...new Set((Array.isArray(tags) ? tags : [])
  .map(t => String(t).trim().replace(/^#/, '')).filter(Boolean))].slice(0, 8);

export function parseTagsInput(value) {
  return cleanTags(String(value || '').split(','));
}

export function validateEdit(kind, form) {
  const limits = CONTENT_EDIT_LIMITS[kind] || CONTENT_EDIT_LIMITS.post;
  const fields = editFieldsFor(kind);
  if (fields.title && !String(form.title || '').trim()) return 'Title is required.';
  if (fields.caption && !String(form.caption || '').trim()) return 'Caption is required.';
  if (String(form.title || '').length > limits.title) return `Title must be ${limits.title} characters or less.`;
  if (String(form.description || '').length > limits.description) return `Description must be ${limits.description} characters or less.`;
  if (String(form.caption || '').length > limits.description) return `Caption must be ${limits.description} characters or less.`;
  if (fields.visibility && form.visibility
    && !VISIBILITY_OPTIONS.some(([v]) => v === form.visibility)) return 'Choose a valid visibility.';
  return '';
}

// Build the exact save request. `record` is the full fetched row; video and
// notes PUT endpoints overwrite every column, so untouched fields are
// preserved from the record instead of being sent as null/undefined.
export function buildEditRequest(kind, id, record = {}, form = {}) {
  const tags = cleanTags(form.tags);
  if (kind === 'post') {
    return {
      method: 'patch', url: `/posts/${id}`,
      data: { description: String(form.caption || '').trim(), tags, visibility: form.visibility || 'public' },
    };
  }
  if (kind === 'quick' || kind === 'deep') {
    return {
      method: 'put', url: `/videos/${id}`,
      data: {
        title: String(form.title || '').trim(),
        description: String(form.description || '').trim(),
        video_url: record.video_url ?? null,
        thumbnail_url: record.thumbnail_url ?? null,
        duration: record.duration ?? 0,
        tags,
        category: record.category ?? null,
        difficulty: record.difficulty || 'beginner',
        learning_outcomes: record.learning_outcomes || [],
        resource_links: record.resource_links || [],
        visibility: form.visibility || record.visibility || 'public',
        language: record.language || 'English',
        source_url: record.source_url ?? null,
        source_platform: record.source_platform ?? null,
        original_creator_name: record.original_creator_name ?? null,
        original_creator_handle: record.original_creator_handle ?? null,
        original_creator_url: record.original_creator_url ?? null,
        content_type: record.content_type || (kind === 'quick' ? 'short' : 'video'),
      },
    };
  }
  if (kind === 'notes') {
    return {
      method: 'put', url: `/notes/${id}`,
      data: {
        title: String(form.title || '').trim(),
        description: String(form.description || '').trim(),
        type: record.type || 'notes',
        file_url: record.file_url ?? null,
        file_type: record.file_type || 'pdf',
        scope: record.scope || 'global',
        college_id: record.college_id ?? null,
        course_id: record.course_id ?? null,
        semester: record.semester ?? null,
        subject_id: record.subject_id ?? null,
        field_id: record.field_id ?? null,
        topic_id: record.topic_id ?? null,
        college_suggestion_id: record.college_suggestion_id ?? null,
        course_suggestion_id: record.course_suggestion_id ?? null,
        subject_suggestion_id: record.subject_suggestion_id ?? null,
        field_suggestion_id: record.field_suggestion_id ?? null,
        topic_suggestion_id: record.topic_suggestion_id ?? null,
      },
    };
  }
  // articles
  const meta = { ...(record.meta || {}), description: String(form.description || '').trim() };
  return {
    method: 'patch', url: `/articles/${id}`,
    data: { title: String(form.title || '').trim(), meta },
  };
}

export function deleteEndpointFor(kind, id) {
  if (kind === 'quick' || kind === 'deep') return `/videos/${id}`;
  if (kind === 'notes') return `/notes/${id}`;
  if (kind === 'articles') return `/articles/${id}`;
  return `/posts/${id}`;
}

// Initial form values from the fetched full record (falls back to card item).
export function formFromRecord(kind, record = {}, item = {}) {
  const meta = record.meta || {};
  return {
    title: record.title ?? item.title ?? '',
    caption: record.description ?? record.caption ?? item.description ?? item.title ?? '',
    description: kind === 'articles'
      ? (meta.description ?? item.description ?? '')
      : (record.description ?? item.description ?? ''),
    visibility: record.visibility || item.visibility || 'public',
    tags: cleanTags(record.tags ?? item.tags ?? []),
  };
}
