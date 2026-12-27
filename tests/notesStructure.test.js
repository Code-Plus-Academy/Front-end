import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const home = read('app/notes/page.jsx');
const directory = read('app/notes/colleges/page.jsx');
const departments = read('app/notes/departments/page.jsx');
const upload = read('app/notes/upload/page.jsx');
const detail = read('app/notes/resource/[resourceSlug]/page.jsx');
const noteCard = read('src/components/notes/NoteCard.jsx');
const sections = read('src/components/notes/NotesSections.jsx');

test('home: no mock/invented fallback data, real fields, honest empties', () => {
  assert.doesNotMatch(home, /MOCK_NOTES|MOCK_COLLEGES|MOCK_FIELDS|INITIAL_STATS/);
  assert.match(home, /queryTable\(\s*'notes_fields'/);
  assert.match(home, /resolveStatCount\(notesCount, 0\)/);
  assert.match(home, /NotesEmptyState/);
  assert.match(home, /Find the material/);
});

test('home: benefit trio, numbered journey, contrast, dual path wired', () => {
  for (const name of ['NotesBenefitTrio', 'NotesJourney', 'NotesContrast', 'NotesDualPath']) {
    assert.match(home, new RegExp(`<${name} />`));
    assert.match(sections, new RegExp(`export function ${name}`));
  }
  for (const step of ['01', '02', '03', '04']) assert.match(sections, new RegExp(`'${step}'`));
  for (const label of ['Upload', 'Classify', 'Discover', 'Reuse']) assert.match(sections, new RegExp(label));
});

test('directory: search + type/state filters + pagination via searchCollegesPage', () => {
  assert.match(directory, /searchCollegesPage\(\{ q, limit: PAGE_SIZE, offset, institutionType: type, state \}\)/);
  assert.match(directory, /name="q"/);
  assert.match(directory, /normalizeInstitutionType\(sp\.type\)/);
  assert.match(directory, /normalizeState\(sp\.state\)/);
  assert.match(directory, /<select name="state" defaultValue=\{state\}/);
  assert.match(directory, /INDIAN_STATES\.map/);
  assert.match(directory, /pageHref\(\{ q, type: value, state, page: 1 \}\)/);
  assert.match(directory, /pageHref\(\{ q, type, state, page: page \+ 1 \}\)/);
  assert.match(directory, /directory-pagination/);
  assert.match(directory, /InstitutionLogo/);
  assert.doesNotMatch(directory, /searchColleges\(''\)/);
});

test('departments: exact counts, no fetch-all counting', () => {
  assert.match(departments, /countTable\('field_topics'/);
  assert.match(departments, /countTable\('notes'/);
  assert.doesNotMatch(departments, /allTopics|allNotes/);
});

test('upload: numbered steps header', () => {
  assert.match(upload, /<UploadSteps \/>/);
  assert.match(sections, /01 · Upload/);
  assert.match(sections, /03 · Publish/);
});

test('detail: institution logo header, no invented institution fallback', () => {
  assert.match(detail, /InstitutionLogo[^>]*college_logo_url/);
  assert.match(detail, /'id,name,slug,university,logo_url'/);
  assert.doesNotMatch(detail, /Fallback mock record|sppu-comp-sem-5-os-pyqs/);
});

test('cards: views are real only, never derived from downloads', () => {
  assert.doesNotMatch(noteCard, /downloadsCount \* 3/);
  assert.match(noteCard, /viewsCount > 0/);
});
