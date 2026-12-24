'use client';
import { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { 
  Building2, Sparkles, Globe, Cloud, Briefcase, 
  CheckCircle2, Send, ShieldCheck, Zap, Users,
  MessageSquare, Loader2
} from 'lucide-react';
import PageWrapper from '../components/layout/PageWrapper';
import NoIndex from '../components/seo/NoIndex';
import api from '../api/axios';
import { recordConsivaFormConsent } from '../utils/consivaConsent';
import toast from 'react-hot-toast';

const PARTNER_TRACKS = [
  {
    title: 'Students & campus communities',
    badge: 'Campus',
    icon: Building2,
    color: '#00dbe9',
    desc: 'Run a study circle, share notes for your course, or help classmates find material before exams.',
    perks: ['Share notes for your subjects','Build a study community','Tell us what your campus needs'],
  },
  {
    title: 'Teachers & creators',
    badge: 'Creators',
    icon: Cloud,
    color: '#7a00ff',
    desc: 'Publish Quick Bites, Deep Bites, articles or notes that help students understand one concept well.',
    perks: ['Publish videos and articles','Share notes that help revision','Grow with a learning audience'],
  },
  {
    title: 'Institutions & organisations',
    badge: 'Collaborate',
    icon: Briefcase,
    color: '#34d399',
    desc: 'Have an idea that helps students learn with focus? Tell us about it and we will explore it together.',
    perks: ['Student learning initiatives','Content collaboration','Community programs'],
  },
];


export default function Partners() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    orgName: '',
    partnerType: 'campus',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.orgName.trim()) {
      toast.error('Please complete all required fields.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/support/inquiry', {
        type: 'partner_inquiry',
        name: form.name,
        email: form.email,
        organization: form.orgName,
        partner_type: form.partnerType,
        message: form.message,
      });
      void recordConsivaFormConsent({
        formType: 'partner_inquiry',
        formLabel: 'Partner Inquiry',
        consentText: 'I agree to the terms and conditions.',
        consentGiven: true,
        fieldsDisclosed: ['name', 'email', 'organization', 'partner_type', 'message'],
      });
      toast.success('Thanks — your message was received.');
      setForm({ name: '', email: '', orgName: '', partnerType: 'campus', message: '' });
    } catch (err) {
      toast.error('Could not send just now. Please try again later.');
      setForm({ name: '', email: '', orgName: '', partnerType: 'campus', message: '' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Helmet><title>Collaborate — FocusGram</title></Helmet>
      <NoIndex />
      <PageWrapper style={{ maxWidth: 1140, paddingLeft: 20, paddingRight: 20 }}>

        {/* ── Hero Header ── */}
        <div style={{ textAlign: 'center', marginBottom: 48, paddingTop: 10 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '6px 16px', borderRadius: 99,
            background: 'var(--card)', border: '1px solid var(--border)',
            marginBottom: 16, boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
          }}>
            <Sparkles size={14} style={{ color: 'var(--green, #059669)' }} />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, color: 'var(--green, #059669)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              COLLABORATE
            </span>
          </div>

          <h1 style={{
            fontFamily: 'var(--font-display)', fontSize: 'clamp(28px, 5vw, 44px)',
            fontWeight: 800, margin: '0 0 16px', lineHeight: 1.2,
            color: 'var(--text)',
          }}>
            Learn together, with focus
          </h1>

          <p style={{
            fontFamily: 'var(--font-sans)', fontSize: 'clamp(14px, 2vw, 17px)',
            color: 'var(--sub)', maxWidth: 740, margin: '0 auto', lineHeight: 1.6,
          }}>
            FocusGram is growing with students, teachers and creators. If you want to collaborate, tell us what you have in mind.
          </p>
        </div>

        {/* ── 3 Partner Tracks ── */}
        <div style={{ marginBottom: 64 }}>
          <div style={{ textAlign: 'center', marginBottom: 36 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#00dbe9', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              WAYS TO COLLABORATE
            </span>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 800, color: 'var(--text)', marginTop: 6 }}>
              Who can collaborate
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 20 }}>
            {PARTNER_TRACKS.map((track, i) => {
              const IconComp = track.icon;
              return (
                <div key={i} style={{
                  background: 'var(--card)', border: '1px solid var(--border)',
                  borderRadius: 20, padding: 26, display: 'flex', flexDirection: 'column',
                  justifyContent: 'space-between', transition: 'all 0.3s ease',
                }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                      <div style={{
                        width: 44, height: 44, borderRadius: 14, background: `${track.color}15`,
                        border: `1px solid ${track.color}35`, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        <IconComp size={22} color={track.color} />
                      </div>
                      <span style={{
                        fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700,
                        padding: '3px 10px', borderRadius: 99, background: `${track.color}15`,
                        color: track.color, border: `1px solid ${track.color}35`,
                      }}>
                        {track.badge}
                      </span>
                    </div>

                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 700, color: 'var(--text)', margin: '0 0 10px' }}>
                      {track.title}
                    </h3>
                    <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--sub)', lineHeight: 1.6, marginBottom: 20 }}>
                      {track.desc}
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {track.perks.map((perk, j) => (
                        <div key={j} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text)', fontFamily: 'var(--font-sans)' }}>
                          <CheckCircle2 size={14} color={track.color} style={{ flexShrink: 0 }} />
                          <span>{perk}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Interactive Partner Application Form ── */}
        <div style={{
          background: 'var(--card)', border: '1px solid var(--border)',
          borderRadius: 24, padding: '36px 28px', maxWidth: 760, margin: '0 auto 40px',
        }}>
          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: '#7a00ff', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              GET IN TOUCH
            </span>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 800, color: 'var(--text)', marginTop: 4 }}>
              Tell us your idea
            </h2>
            <p style={{ fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--sub)', margin: '6px 0 0' }}>
              Fill out the details below. We read every message; replies depend on fit and capacity.
            </p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, color: 'var(--sub)', uppercase: 'true', marginBottom: 6 }}>
                  Full Name *
                </label>
                <input
                  required
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  placeholder="Your name"
                  style={{
                    width: '100%', boxSizing: 'border-box', background: 'var(--bg)',
                    border: '1px solid var(--border)', borderRadius: 12, padding: '10px 14px',
                    color: 'var(--text)', fontSize: 13, outline: 'none',
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, color: 'var(--sub)', uppercase: 'true', marginBottom: 6 }}>
                  Email Address *
                </label>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })}
                  placeholder="name@university.edu or corporate.com"
                  style={{
                    width: '100%', boxSizing: 'border-box', background: 'var(--bg)',
                    border: '1px solid var(--border)', borderRadius: 12, padding: '10px 14px',
                    color: 'var(--text)', fontSize: 13, outline: 'none',
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, color: 'var(--sub)', uppercase: 'true', marginBottom: 6 }}>
                  Organization / Institution *
                </label>
                <input
                  required
                  value={form.orgName}
                  onChange={e => setForm({ ...form, orgName: e.target.value })}
                  placeholder="Your college, community or organisation"
                  style={{
                    width: '100%', boxSizing: 'border-box', background: 'var(--bg)',
                    border: '1px solid var(--border)', borderRadius: 12, padding: '10px 14px',
                    color: 'var(--text)', fontSize: 13, outline: 'none',
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, color: 'var(--sub)', uppercase: 'true', marginBottom: 6 }}>
                  Collaboration Type
                </label>
                <select
                  value={form.partnerType}
                  onChange={e => setForm({ ...form, partnerType: e.target.value })}
                  style={{
                    width: '100%', boxSizing: 'border-box', background: 'var(--bg)',
                    border: '1px solid var(--border)', borderRadius: 12, padding: '10px 14px',
                    color: 'var(--text)', fontSize: 13, outline: 'none',
                  }}
                >
                  <option value="campus">Student / campus community</option>
                  <option value="tech">Teacher / creator</option>
                  <option value="hiring">Institution / organisation</option>
                  <option value="other">Other Collaboration</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, color: 'var(--sub)', uppercase: 'true', marginBottom: 6 }}>
                Tell Us About Your Idea
              </label>
              <textarea
                rows={3}
                value={form.message}
                onChange={e => setForm({ ...form, message: e.target.value })}
                placeholder="Share how you would like to collaborate with FocusGram..."
                style={{
                  width: '100%', boxSizing: 'border-box', background: 'var(--bg)',
                  border: '1px solid var(--border)', borderRadius: 12, padding: '10px 14px',
                  color: 'var(--text)', fontSize: 13, outline: 'none', resize: 'vertical',
                }}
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

            <button
              type="submit"
              disabled={submitting}
              style={{
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                padding: '12px 28px', borderRadius: 30, background: 'linear-gradient(135deg, #34d399, #7a00ff)',
                color: '#fff', fontSize: 14, fontWeight: 700, fontFamily: 'var(--font-display)',
                border: 'none', cursor: submitting ? 'not-allowed' : 'pointer', opacity: submitting ? 0.7 : 1,
                boxShadow: '0 4px 16px rgba(52,211,153,0.3)', marginTop: 6,
              }}
            >
              {submitting ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> Submitting…</> : <>Submit Inquiry <Send size={16} /></>}
            </button>
          </form>
        </div>

      </PageWrapper>
    </>
  );
}
