import React from 'react';
import { CoursesPageB } from '../../src/components/static/StaticGroupB';

// NEW index route: app/courses previously had only [slug] (detail), so
// /courses 404'd and there is no prior metadata to preserve. Noindex until
// a real course catalogue exists — flip robots when courses launch.
export const metadata = {
  title: 'Courses | FocusGram',
  description: 'Your FocusGram learning journey — courses from professional creators, plus notes, articles, Quick Bites and Deep Bites to learn from today.',
  alternates: {
    canonical: '/courses',
  },
  robots: { index: false, follow: true },
  openGraph: {
    title: 'Courses | FocusGram',
    description: 'Your FocusGram learning journey — courses from professional creators, plus notes, articles, Quick Bites and Deep Bites to learn from today.',
    url: '/courses',
  }
};

export default function Page() {
  return <CoursesPageB />;
}
