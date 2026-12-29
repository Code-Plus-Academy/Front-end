'use server';

import { revalidatePath } from 'next/cache';
import { fetchApi, getCurrentUser } from '../../src/utils/notesApi';

const isValidUuid = (val) => typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val.trim());

async function resolveSubjectUuid(subjectId, courseId, semester) {
  if (!subjectId || subjectId === 'other') return null;
  if (isValidUuid(subjectId)) return subjectId;

  // Search local SPPU NEP syllabus data first for instant matching UUID
  try {
    const semNum = parseInt(String(semester).replace(/[^0-9]/g, ''), 10) || 1;
    const { SPPU_BSC_CS_NEP_SUBJECTS } = await import('../../src/data/sppuSyllabus');
    const semSubjects = SPPU_BSC_CS_NEP_SUBJECTS[semNum] || [];
    const localMatch = semSubjects.find(s => 
      s.code === subjectId || 
      s.slug === subjectId || 
      s.id === subjectId
    );
    if (localMatch && isValidUuid(localMatch.id)) {
      return localMatch.id;
    }
  } catch (err) {
    console.warn('[UUID Resolver] Local syllabus lookup failed:', err.message);
  }

  // Fallback: Attempt to resolve subject UUID from live DB API by slug / code
  try {
    const semNum = parseInt(String(semester).replace(/[^0-9]/g, ''), 10) || 1;
    const targetCourse = courseId || 'bachelor-of-computer-science-nep';
    const res = await fetchApi(`/notes/courses/${targetCourse}/semesters/${semNum}/subjects`);
    if (res.ok) {
      const data = await res.json();
      const list = data.subjects || [];
      const match = list.find(s => 
        (s.id && isValidUuid(s.id)) ||
        (s.slug && s.slug === subjectId) ||
        (s.code && s.code.toLowerCase() === subjectId.toLowerCase())
      );
      if (match && isValidUuid(match.id)) {
        return match.id;
      }
    }
  } catch (err) {
    console.warn('[UUID Resolver] Live API subject UUID lookup failed:', err.message);
  }

  return null;
}

const KNOWN_COLLEGE_MAP = {
  'sppu': '3c667ec5-734b-4bda-a782-57b1dbecc286',
  '1': '3c667ec5-734b-4bda-a782-57b1dbecc286',
  'du': '600a2781-0f14-4302-8ff1-e9ec3a8bc39e',
  '2': '600a2781-0f14-4302-8ff1-e9ec3a8bc39e',
  'karmaveer-ganpat-data-more-arts-commerce-and-science-college-niphad-422303-4fe1f4': '174b07af-e6c8-45a1-874b-df7a7cdfeb91',
  '3': '174b07af-e6c8-45a1-874b-df7a7cdfeb91',
  'mvps-karamveer-raosaheb-thorat-arts-badhiraharaj-hiray-commerce-and-annasaheb-murkute-science-college-nashik-ef17b1': 'a5e850e7-2efe-44d9-abe9-3bce17d1bf9e',
};

const KNOWN_COURSE_MAP = {
  'bsc-cs': '64d02ead-1a17-4de6-9882-8f3d5c4ffac4',
  'c1': '64d02ead-1a17-4de6-9882-8f3d5c4ffac4',
  'bachelor-of-computer-science-nep': 'c703b532-e9c4-4728-8711-0ad6f84f63a8',
  'c2': 'c703b532-e9c4-4728-8711-0ad6f84f63a8',
};

const KNOWN_FIELD_MAP = {
  'computer-science': '85665ae3-d2dc-43f3-b4d6-1040b2645850',
  'f1': '85665ae3-d2dc-43f3-b4d6-1040b2645850',
  '1': '85665ae3-d2dc-43f3-b4d6-1040b2645850',
  'engineering': '54ba8ca1-5b5c-498f-a583-445bc09d5ee6',
  'f2': '54ba8ca1-5b5c-498f-a583-445bc09d5ee6',
  '2': '54ba8ca1-5b5c-498f-a583-445bc09d5ee6',
};

const KNOWN_TOPIC_MAP = {
  'dbms': 'c066e189-40d5-458e-a499-467fe3726dcd',
  't1': 'c066e189-40d5-458e-a499-467fe3726dcd',
  'digital-logic-and-design': '4ddb0806-f312-438c-8cf9-f9edb8a6ffd0',
  't2': '4ddb0806-f312-438c-8cf9-f9edb8a6ffd0',
};

function resolveUuid(id, knownMap) {
  if (!id || id === 'other') return null;
  if (isValidUuid(id)) return id;
  if (knownMap && knownMap[id]) return knownMap[id];
  return null;
}

export async function createNote(formData) {
  const user = await getCurrentUser();
  if (!user) {
    return { error: 'You must be signed in to upload notes.' };
  }

  const title = formData.get('title');
  const description = formData.get('description');
  const type = formData.get('type');
  const fileUrl = formData.get('fileUrl');
  const fileType = formData.get('fileType');
  const rawOriginalFilename = formData.get('originalFilename') || formData.get('original_filename');
  const original_filename = rawOriginalFilename
    ? String(rawOriginalFilename).trim()
    : (title ? `${title.trim()}.pdf` : 'Document.pdf');
  const pathType = formData.get('pathType');
  const copyrightConsent = formData.get('copyright_consent') === 'true';

  if (!title || title.trim().length < 3) return { error: 'Title must be at least 3 characters.' };
  if (!type) return { error: 'Please select a resource type.' };
  if (!fileUrl) return { error: 'Please upload a file or provide a valid link.' };
  if (!copyrightConsent) return { error: 'Copyright compliance declaration is required.' };

  const collegeId = formData.get('collegeId');
  const courseId = formData.get('courseId');
  const semester = formData.get('semester');
  const subjectId = formData.get('subjectId');
  const fieldId = formData.get('fieldId');
  const topicId = formData.get('topicId');
  const customCourseName = formData.get('customCourseName');
  const customSubjectName = formData.get('customSubjectName');
  const customTopicName = formData.get('customTopicName');

  const college_id = pathType !== 'department' ? resolveUuid(collegeId, KNOWN_COLLEGE_MAP) : null;
  const course_id = pathType !== 'department' ? resolveUuid(courseId, KNOWN_COURSE_MAP) : null;
  const field_id = pathType !== 'college' ? resolveUuid(fieldId, KNOWN_FIELD_MAP) : null;
  const topic_id = pathType !== 'college' ? resolveUuid(topicId, KNOWN_TOPIC_MAP) : null;

  let subject_id = null;
  let finalCustomSubjectName = customSubjectName || null;
  if (pathType !== 'department' && subjectId && subjectId !== 'other') {
    if (isValidUuid(subjectId)) {
      subject_id = subjectId;
    } else {
      const resolvedUuid = await resolveSubjectUuid(subjectId, courseId, semester);
      if (resolvedUuid) {
        subject_id = resolvedUuid;
      } else {
        finalCustomSubjectName = finalCustomSubjectName || subjectId;
      }
    }
  }

  const payload = {
    title: title.trim(),
    description: description?.trim() || '',
    type,
    file_url: fileUrl,
    file_type: fileType || 'pdf',
    original_filename,
    scope: pathType === 'both' ? 'both' : (pathType === 'college' ? 'college' : 'global'),
    college_id,
    course_id,
    semester: pathType !== 'department' ? (semester ? parseInt(semester, 10) : null) : null,
    subject_id,
    field_id,
    topic_id,
    custom_course_name: customCourseName || null,
    custom_subject_name: finalCustomSubjectName,
    custom_topic_name: customTopicName || null,
    copyright_consent: copyrightConsent,
  };

  try {
    const res = await fetchApi('/notes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const resData = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        success: false,
        error: resData.message || resData.error || 'Failed to submit resource. Please try again.',
      };
    }

    const note = resData.note || resData;
    const createdSlug = note.slug || resData.slug;
    const createdId = note.id || resData.id || '';
    if (!createdSlug) {
      return { success: false, error: 'The server accepted the request but did not return a resource identifier.' };
    }

    revalidatePath('/notes');
    const collegeSlug = formData.get('collegeSlug');
    if (payload.college_id && collegeSlug) {
      revalidatePath(`/notes/colleges/${collegeSlug}`);
    }

    return { success: true, data: { noteId: String(createdId), slug: createdSlug } };
  } catch (err) {
    console.error('[createNote] Authenticated API submission failed:', err);
    return { success: false, error: 'Failed to submit resource to the server. Please try again.' };
  }
}

export async function requestNewCollege(formData) {
  const user = await getCurrentUser();
  if (!user) {
    return { error: 'You must be signed in to submit this request.' };
  }

  const name = formData.get('name');
  const university = formData.get('university');
  const location = formData.get('location');
  const website = formData.get('website');
  const phone = formData.get('phone');
  const email = formData.get('email');
  const address = formData.get('address');
  const description = formData.get('description');
  const logo_url = formData.get('logo_url');

  if (!name || name.trim().length < 3) return { error: 'College name is too short.' };
  if (!location) return { error: 'Location is required.' };

  const payload = {
    name: name.trim(),
    university: university?.trim() || '',
    location: location.trim(),
    website: website?.trim() || '',
    phone: phone?.trim() || '',
    email: email?.trim() || '',
    address: address?.trim() || '',
    description: description?.trim() || '',
    logo_url: logo_url?.trim() || '',
  };

  try {
    const res = await fetchApi('/notes/colleges/request', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const response = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        success: false,
        error: response.message || response.error || 'Failed to submit college request. Please try again.',
      };
    }

    revalidatePath('/notes/colleges');
    revalidatePath('/notes/upload');
    return { success: true, data: response };
  } catch (err) {
    console.error('[requestNewCollege] Authenticated API submission failed:', err);
    return { success: false, error: 'Failed to submit college request. Please try again.' };
  }
}

export async function updateNoteAction(noteId, formData) {
  const user = await getCurrentUser();
  if (!user) {
    return { error: 'You must be signed in to update notes.' };
  }

  const title = formData.get('title');
  const description = formData.get('description');
  const type = formData.get('type');
  const fileUrl = formData.get('fileUrl');
  const fileType = formData.get('fileType');
  const rawOriginalFilename = formData.get('originalFilename') || formData.get('original_filename');
  const original_filename = rawOriginalFilename
    ? String(rawOriginalFilename).trim()
    : (title ? `${title.trim()}.pdf` : 'Document.pdf');
  const pathType = formData.get('pathType');

  const collegeId = formData.get('collegeId');
  const courseId = formData.get('courseId');
  const semester = formData.get('semester');
  const subjectId = formData.get('subjectId');
  const fieldId = formData.get('fieldId');
  const topicId = formData.get('topicId');
  const customCourseName = formData.get('customCourseName');
  const customSubjectName = formData.get('customSubjectName');
  const customTopicName = formData.get('customTopicName');

  if (!title || title.trim().length < 3) return { error: 'Title must be at least 3 characters.' };
  if (!type) return { error: 'Please select a resource type.' };
  if (!fileUrl) return { error: 'Please upload a file or provide a valid link.' };

  const college_id = (pathType !== 'department' && isValidUuid(collegeId)) ? collegeId : null;
  const course_id = (pathType !== 'department' && isValidUuid(courseId)) ? courseId : null;
  const field_id = (pathType !== 'college' && isValidUuid(fieldId)) ? fieldId : null;
  const topic_id = (pathType !== 'college' && isValidUuid(topicId)) ? topicId : null;

  let subject_id = null;
  let finalCustomSubjectName = customSubjectName || null;
  if (pathType !== 'department' && subjectId && subjectId !== 'other') {
    if (isValidUuid(subjectId)) {
      subject_id = subjectId;
    } else {
      const resolvedUuid = await resolveSubjectUuid(subjectId, courseId, semester);
      if (resolvedUuid) {
        subject_id = resolvedUuid;
      } else {
        finalCustomSubjectName = finalCustomSubjectName || subjectId;
      }
    }
  }

  const payload = {
    title: title.trim(),
    description: description?.trim() || '',
    type,
    file_url: fileUrl,
    file_type: fileType || 'pdf',
    original_filename,
    scope: pathType === 'both' ? 'both' : (pathType === 'college' ? 'college' : 'global'),
    college_id,
    course_id,
    semester: pathType !== 'department' ? (semester ? parseInt(semester, 10) : null) : null,
    subject_id,
    field_id,
    topic_id,
    custom_course_name: customCourseName || null,
    custom_subject_name: finalCustomSubjectName,
    custom_topic_name: customTopicName || null,
  };

  try {
    const res = await fetchApi(`/notes/${encodeURIComponent(noteId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    const response = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        success: false,
        error: response.message || response.error || 'Failed to update resource. Please try again.',
      };
    }

    const note = response.note || response;
    const updatedSlug = note.slug || response.slug || null;
    const updatedId = note.id || response.id || noteId;
    revalidatePath('/notes');
    if (updatedSlug) revalidatePath(`/notes/resource/${updatedSlug}`);

    return { success: true, data: { noteId: String(updatedId), slug: updatedSlug } };
  } catch (err) {
    console.error('[updateNoteAction] Authenticated API update failed:', err);
    return { success: false, error: 'Failed to update resource on the server. Please try again.' };
  }
}

export async function deleteNoteAction(noteId) {
  const user = await getCurrentUser();
  if (!user) {
    return { error: 'You must be signed in to delete notes.' };
  }

  try {
    const res = await fetchApi(`/notes/${encodeURIComponent(noteId)}`, {
      method: 'DELETE',
    });
    const response = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        success: false,
        error: response.message || response.error || 'Failed to delete resource. Please try again.',
      };
    }

    revalidatePath('/notes');
    return { success: true };
  } catch (err) {
    console.error('[deleteNoteAction] Authenticated API delete failed:', err);
    return { success: false, error: 'Failed to delete resource from the server.' };
  }
}
