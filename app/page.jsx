'use client';

import { useState } from 'react';
import { Navbar } from '@/src/components/navbar_landing';
import { Hero } from '@/src/components/hero_landing';
import { Footer } from '@/src/components/footer_landing';
import { VantaGlobeBackground } from '@/src/components/vanta_globe_landing';
import { ThemeProvider } from '@/src/context/ThemeContext';

const FEATURES = [
  { title: 'Feed', text: 'Posts and updates from people you follow, in one place.' },
  { title: 'Quick Bites', text: 'Short videos for one concept at a time.' },
  { title: 'Deep Bites', text: 'Longer videos when a topic needs depth.' },
  { title: 'Notes', text: 'Study notes and PDFs you can read and revisit.' },
  { title: 'Articles', text: 'Longer reads that explain ideas step by step.' },
  { title: 'Messages & Network', text: 'Talk with your study circle and find people with shared goals.' },
];

export default function LandingPage() {
  const [activeTab, setActiveTab] = useState('feed');
  return (
    <ThemeProvider>
      <div className="min-h-screen text-slate-900 dark:text-slate-100 font-sans selection:bg-cyan-500 selection:text-white transition-colors duration-300 relative overflow-x-hidden">
        <VantaGlobeBackground />
        <Navbar activeTab={activeTab} onSelectTab={setActiveTab} />
        <main>
          <Hero onSelectTab={setActiveTab} />
          <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <h2 className="text-3xl font-black text-center">Everything points the same way</h2>
            <p className="mt-3 text-center text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">One app for the moments you open your phone to learn something — and want to stay with it.</p>
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {FEATURES.map((f) => (
                <div key={f.title} className="bg-white dark:bg-slate-900/80 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                  <h3 className="font-bold text-lg">{f.title}</h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{f.text}</p>
                </div>
              ))}
            </div>
            <p className="mt-8 text-center text-sm text-slate-500">Creator Studio is available in an early, basic form for uploading and managing content.</p>
          </section>
        </main>
        <Footer onSelectTab={setActiveTab} />
      </div>
    </ThemeProvider>
  );
}
