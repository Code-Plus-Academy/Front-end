import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  pickLogoUrl,
  getInstitutionInitials,
  resolveNoteInstitution,
} from '../src/lib/institutionLogo.js';

test('pickLogoUrl: first usable URL wins, junk is treated as no logo', () => {
  assert.equal(pickLogoUrl(null, '', '  ', 'https://x.edu/logo.png'), 'https://x.edu/logo.png');
  assert.equal(pickLogoUrl(' http://x.edu/a.jpg '), 'http://x.edu/a.jpg');
  assert.equal(pickLogoUrl('//cdn.example.com/logo.svg'), '//cdn.example.com/logo.svg');
  assert.equal(pickLogoUrl('/logos/sppu.png'), '/logos/sppu.png');
  assert.equal(pickLogoUrl('data:image/png;base64,AAAA'), 'data:image/png;base64,AAAA');
  assert.equal(pickLogoUrl('javascript:alert(1)'), null);
  assert.equal(pickLogoUrl('logo.png'), null);
  assert.equal(pickLogoUrl(undefined, null, 42, {}), null);
});

test('getInstitutionInitials: two letters, stop words skipped, safe fallback', () => {
  assert.equal(getInstitutionInitials('Savitribai Phule Pune University'), 'SP');
  assert.equal(getInstitutionInitials('University of Mumbai'), 'UM');
  assert.equal(getInstitutionInitials('Delhi University'), 'DU');
  assert.equal(getInstitutionInitials('IIT Bombay'), 'IB');
  assert.equal(getInstitutionInitials('  K.G.D.M. Arts College '), 'KA');
  assert.equal(getInstitutionInitials(''), 'C');
  assert.equal(getInstitutionInitials(null), 'C');
  assert.equal(getInstitutionInitials(undefined, 'U'), 'U');
});

test('resolveNoteInstitution: university name+logo preferred when both present', () => {
  assert.deepEqual(
    resolveNoteInstitution({
      college_name: 'Some College',
      college_logo_url: 'https://x.edu/college.png',
      university_name: 'Pune University',
      university_logo_url: 'https://x.edu/uni.png',
    }),
    { name: 'Pune University', logoUrl: 'https://x.edu/uni.png' },
  );
  assert.deepEqual(
    resolveNoteInstitution({ university: { name: 'DU', logo_url: 'https://x.edu/du.png' } }),
    { name: 'DU', logoUrl: 'https://x.edu/du.png' },
  );
});

test('resolveNoteInstitution: never pairs a college logo with the university name', () => {
  // University name known but only the college logo is available: credit the
  // college (name+logo pair) rather than mislabelling its logo.
  assert.deepEqual(
    resolveNoteInstitution({
      college_name: 'Some College',
      college_logo_url: 'https://x.edu/college.png',
      university_name: 'Pune University',
    }),
    { name: 'Some College', logoUrl: 'https://x.edu/college.png' },
  );
  // No logo anywhere: name alone, initials fallback renders.
  assert.deepEqual(
    resolveNoteInstitution({ college_name: 'Some College', university_name: 'Pune University' }),
    { name: 'Pune University', logoUrl: null },
  );
  assert.deepEqual(
    resolveNoteInstitution({ university: 'Mumbai University' }),
    { name: 'Mumbai University', logoUrl: null },
  );
});

test('resolveNoteInstitution: graceful when institution fields are absent', () => {
  assert.equal(resolveNoteInstitution({}), null);
  assert.equal(resolveNoteInstitution(null), null);
  assert.equal(resolveNoteInstitution(undefined), null);
  assert.deepEqual(
    resolveNoteInstitution({ logo_url: 'https://x.edu/only.png' }),
    { name: 'Institution', logoUrl: 'https://x.edu/only.png' },
  );
  assert.deepEqual(
    resolveNoteInstitution({ college: { name: 'Nested College', logo_url: '/c.png' } }),
    { name: 'Nested College', logoUrl: '/c.png' },
  );
});

test('InstitutionLogo component: lazy object-contain img, alt=name, error fallback', () => {
  const src = readFileSync(
    new URL('../src/components/notes/InstitutionLogo.jsx', import.meta.url),
    'utf8',
  );
  assert.match(src, /loading="lazy"/);
  assert.match(src, /objectFit: 'contain'/);
  assert.match(src, /alt=\{name \|\| ''\}/);
  assert.match(src, /onError=/);
  assert.match(src, /getInstitutionInitials\(name\)/);
});

test('surfaces render InstitutionLogo instead of plain initials/icons', () => {
  const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
  for (const rel of [
    '../app/notes/page.jsx',
    '../app/notes/colleges/page.jsx',
    '../app/notes/colleges/[collegeSlug]/CollegeHubClient.jsx',
    '../app/notes/university/page.jsx',
    '../app/notes/university/[uniSlug]/UniversityHubClient.jsx',
    '../src/components/notes/CollegeAutocomplete.jsx',
    '../src/components/notes/NoteCard.jsx',
  ]) {
    assert.match(read(rel), /InstitutionLogo/, rel);
  }
  // Material cards resolve the respective university/college from API fields.
  assert.match(read('../src/components/notes/NoteCard.jsx'), /resolveNoteInstitution\(item\)/);
});
