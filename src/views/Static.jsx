'use client';
import { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { ChevronDown, Send, AlertCircle, Clock, ShieldAlert, Scale, AlertTriangle, ArrowRight, CheckCircle } from 'lucide-react';
import PageWrapper from '../components/layout/PageWrapper';
import api from '../api/axios';
import { recordConsivaFormConsent } from '../utils/consivaConsent';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const faqData = [
  {
    category: 'General & Accounts',
    items: [
      {
        q: 'Who can create an account?',
        a: 'You must be at least 18 to create an account yourself. If you\'re between 13 and 18, you can use the Platform, but a parent or legal guardian needs to verify their identity and give consent first — a checkbox alone isn\'t enough under Indian law. We don\'t permit accounts for anyone under 13.'
      },
      {
        q: 'Does FocusGram track or advertise to users under 18?',
        a: 'No. Accounts belonging to Users under 18 have analytics tracking, profiling, and targeted advertising switched off by default, and this cannot be enabled.'
      },
      {
        q: 'How can I access, correct, or delete my personal data?',
        a: 'Go to Account Settings → My Data to request an export, correct your details, or request deletion — or contact our Grievance Officer directly. We may retain certain data as required by Indian law (e.g., financial records) even after a deletion request.'
      },
      {
        q: 'Does FocusGram use cookies?',
        a: 'Yes — see our Cookie Policy for the categories we use and how to manage your preferences. Analytics and advertising cookies are always off for accounts under 18.'
      }
    ]
  },
  {
    category: 'Content & Copyright',
    items: [
      {
        q: 'Can I upload any PDF, book, or note I find online?',
        a: 'No. You may only upload content you created yourself, that\'s in the public domain, or that you have explicit written permission to share. Uploading pirated textbooks, scanned books, or paid course materials is strictly prohibited.'
      },
      {
        q: 'Does FocusGram own the notes or documents I upload?',
        a: 'No. You retain full ownership. By uploading, you grant us a license to store, display, and distribute your content on the Platform.'
      },
      {
        q: 'What happens if someone claims my uploaded document infringes their copyright?',
        a: 'It depends on how the complaint reaches us. If it\'s a court order or an authorized government notice, we act within 36 hours as required by law. For an ordinary complaint from a rightsholder, we acknowledge it within 24 hours and resolve it within 15 days, usually faster for clear-cut cases. See our Copyright Policy for the full process, including how to appeal.'
      },
      {
        q: 'How do I report a copyright violation on the Platform?',
        a: 'Use the "Report" button next to the specific content, or email our Grievance Officer at grievance@focusgram.in with the details outlined in our Copyright Policy.'
      },
      {
        q: 'Do you check every uploaded file for copyright before it goes live?',
        a: 'No. We act as an intermediary and don\'t pre-screen every upload — responsibility for the content rests with the User who uploads it. We act quickly once we receive a valid complaint.'
      }
    ]
  },
  {
    category: 'Moderation & Outcomes',
    items: [
      {
        q: 'What if I disagree with a moderation decision?',
        a: 'You can file an appeal with our Grievance Officer, as described in our Copyright Policy. If you\'re still not satisfied, you can escalate to the government\'s Grievance Appellate Committee.'
      },
      {
        q: 'Do you guarantee I will get a job or pass an exam using your resources?',
        a: 'No. FocusGram and Code Plus Academy provide educational resources for learning purposes only. We don\'t guarantee outcomes, certifications, or employment, and code/technical content is provided "AS IS."'
      }
    ]
  }
];

function AccordionItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ borderBottom: '1px solid var(--border)' }}>
      <button onClick={() => setOpen(v => !v)} style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        width: '100%', padding: '16px 0', background: 'none', border: 'none',
        cursor: 'pointer', textAlign: 'left', gap: 12,
      }}>
        <span style={{ fontSize: 15, fontWeight: 500, color: 'var(--text)' }}>{q}</span>
        <ChevronDown size={16} color="var(--dim)" style={{ flexShrink: 0, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
      </button>
      {open && <p style={{ fontSize: 14, color: 'var(--sub)', lineHeight: 1.8, paddingBottom: 16 }}>{a}</p>}
    </div>
  );
}

export function FAQ() {
  return (
    <>
      <Helmet><title>FAQ — FocusGram</title></Helmet>
      <PageWrapper style={{ maxWidth: 720 }}>
        <div style={{ marginBottom: 36, textAlign: 'center' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--green)', marginBottom: 4 }}>// faq</div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 36 }}>Frequently Asked Questions</h1>
          <p style={{ color: 'var(--sub)', marginTop: 8 }}>Can't find an answer? <a href="/support" style={{ color: 'var(--green)' }}>Contact us</a></p>
        </div>
        {faqData.map(({ category, items }) => (
          <div key={category} style={{ marginBottom: 32 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--green)', marginBottom: 12 }}>// {category.toLowerCase()}</div>
            <div className="card" style={{ padding: '0 20px' }}>
              {items.map(({ q, a }) => <AccordionItem key={q} q={q} a={a} />)}
            </div>
          </div>
        ))}
      </PageWrapper>
    </>
  );
}

export function Privacy() {
  const thStyle = {
    textAlign: 'left',
    padding: '10px 12px',
    borderBottom: '1px solid var(--border)',
    fontFamily: 'var(--font-mono)',
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    color: 'var(--text)',
    whiteSpace: 'nowrap',
  };
  const tdStyle = {
    padding: '10px 12px',
    borderBottom: '1px solid var(--border)',
    color: 'var(--sub)',
    fontSize: 13,
    lineHeight: 1.6,
    verticalAlign: 'top',
  };
  const h2Style = {
    fontFamily: 'var(--font-display)',
    fontWeight: 600,
    fontSize: 20,
    marginBottom: 12,
    color: 'var(--text)',
  };

  return (
    <>
      <Helmet><title>Privacy Notice — Codeplusacademy.in | FocusGram</title></Helmet>
      <PageWrapper style={{ maxWidth: 820 }}>
        <div style={{ marginBottom: 32 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--green)', marginBottom: 4 }}>// legal</div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 'clamp(1.75rem, 4vw, 2.25rem)' }}>
            Privacy Notice — Codeplusacademy.in
          </h1>
          <p style={{ color: 'var(--dim)', fontSize: 12, fontFamily: 'var(--font-mono)', marginTop: 8 }}>
            Effective Date: December 22, 2026 | Last Updated: December 22, 2026 | Version: 2.0
          </p>
        </div>

        <div className="card" style={{ padding: 'clamp(20px, 4vw, 32px)' }}>
          <div className="prose" style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
                This standalone Privacy Notice explains how <strong>Code Plus Academy Private Limited</strong> (&ldquo;we&rdquo;, &ldquo;us&rdquo;, &ldquo;our&rdquo;) collects, uses, stores, shares, protects, and deletes digital Personal Data when you visit or use <strong>codeplusacademy.in</strong> and the <strong>FocusGram</strong> platform (powered by Code Plus Academy).
              </p>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
                Under India&apos;s <strong>Digital Personal Data Protection Act, 2023 (&ldquo;DPDP Act&rdquo;)</strong> and the <strong>Digital Personal Data Protection Rules, 2025 (&ldquo;DPDP Rules&rdquo;)</strong>, we act as the <strong>Data Fiduciary</strong> (equivalent to a &ldquo;data controller&rdquo; under GDPR) and you are the <strong>Data Principal</strong> (equivalent to a &ldquo;data subject&rdquo;). This Notice is presented independently of our Terms and Conditions. To request this Notice in a language listed in the <strong>Eighth Schedule</strong> of the Constitution of India, email{' '}
                <a href="mailto:grievance@focusgram.in" style={{ color: 'var(--green)' }}>grievance@focusgram.in</a>.
              </p>
            </div>

            <div>
              <h2 style={h2Style}>1. Personal Data We Collect, Purposes &amp; Lawful Basis</h2>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 12 }}>
                Under <strong>Section 4 of the DPDP Act</strong>, we process digital Personal Data solely on two lawful grounds: <strong>(a) Consent (Section 6)</strong> — free, specific, informed, unconditional, and unambiguous affirmative action; and <strong>(b) Certain Legitimate Uses (Section 7)</strong> — narrow statutory categories such as legal compliance or processing data you voluntarily provide for a specified purpose without objecting.
              </p>
              <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: 10 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 620 }}>
                  <thead>
                    <tr style={{ background: 'var(--s2, rgba(255,255,255,0.03))' }}>
                      <th style={thStyle}>Category</th>
                      <th style={thStyle}>Personal Data</th>
                      <th style={thStyle}>Purpose</th>
                      <th style={thStyle}>DPDP Basis</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={tdStyle}><strong>Account &amp; Registration</strong></td>
                      <td style={tdStyle}>Name, username, email, hashed password, date of birth, education details, interests, avatar/banner</td>
                      <td style={tdStyle}>Create and operate your account, personalize your workspace, and verify age eligibility under Section 9</td>
                      <td style={tdStyle}>Section 6 (opt-in consent) &amp; Section 7(c) (age-gate obligation)</td>
                    </tr>
                    <tr>
                      <td style={tdStyle}><strong>OAuth Sign-In</strong></td>
                      <td style={tdStyle}>Name, email, profile photo, and provider ID from Google or GitHub</td>
                      <td style={tdStyle}>Authenticate your account when you choose third-party sign-in</td>
                      <td style={tdStyle}>Section 6 (affirmative OAuth action)</td>
                    </tr>
                    <tr>
                      <td style={tdStyle}><strong>Auth, 2FA &amp; Security</strong></td>
                      <td style={tdStyle}>Email, hashed credentials, TOTP/2FA status, session tokens, IP address, device/browser metadata, security logs</td>
                      <td style={tdStyle}>Account security, fraud prevention, password recovery, and statutory security logging</td>
                      <td style={tdStyle}>Section 6 &amp; Section 7(a)/(c)</td>
                    </tr>
                    <tr>
                      <td style={tdStyle}><strong>Community Content &amp; DMs</strong></td>
                      <td style={tdStyle}>Posts, code snippets, images, videos, comments, stories, direct messages, profile links (GitHub, YouTube)</td>
                      <td style={tdStyle}>Host, display, moderate, and deliver requested social and messaging features</td>
                      <td style={tdStyle}>Section 6 / Section 7(a)</td>
                    </tr>
                    <tr>
                      <td style={tdStyle}><strong>Academic Notes &amp; Uploads</strong></td>
                      <td style={tdStyle}>Uploaded files, file metadata (name, upload time, ID/hash), subject/college tags, copyright declaration</td>
                      <td style={tdStyle}>Publish, verify, and serve academic resources and document copyright compliance</td>
                      <td style={tdStyle}>Section 6 &amp; Section 7(c) (Copyright Act &amp; IT Rules)</td>
                    </tr>
                    <tr>
                      <td style={tdStyle}><strong>Newsletter &amp; Waitlist</strong></td>
                      <td style={tdStyle}>Email address and consent timestamp</td>
                      <td style={tdStyle}>Send product updates, launch access, and opted-in newsletters</td>
                      <td style={tdStyle}>Section 6 (explicit opt-in consent)</td>
                    </tr>
                    <tr>
                      <td style={tdStyle}><strong>Careers &amp; Hiring</strong></td>
                      <td style={tdStyle}>Name, email, phone (optional), resume/portfolio URL, application messages</td>
                      <td style={tdStyle}>Evaluate applications and communicate about hiring</td>
                      <td style={tdStyle}>Section 6 &amp; Section 7(a)/(i)</td>
                    </tr>
                    <tr>
                      <td style={tdStyle}><strong>Partners &amp; College Claims</strong></td>
                      <td style={tdStyle}>Name, official designation, work email, phone, campus address, ID/proof URL, inquiry notes</td>
                      <td style={tdStyle}>Verify institutional authority, process college additions, and respond to partnership inquiries</td>
                      <td style={tdStyle}>Section 6 &amp; Section 7(a)</td>
                    </tr>
                    <tr>
                      <td style={tdStyle}><strong>Support, Grievance &amp; DPDP</strong></td>
                      <td style={tdStyle}>Reporter email (if logged out), account ID, ticket type, description, appeal text, evidence URLs</td>
                      <td style={tdStyle}>Acknowledge, investigate, resolve, and audit support, copyright, and privacy requests</td>
                      <td style={tdStyle}>Section 7(c) (IT Rules &amp; DPDP Sec. 13) &amp; Section 6</td>
                    </tr>
                    <tr>
                      <td style={tdStyle}><strong>Creator Payouts</strong></td>
                      <td style={tdStyle}>PAN, banking details, signed licensing agreement (Aadhaar only if legally mandated, stored separately per UIDAI norms)</td>
                      <td style={tdStyle}>Execute creator agreements, remit payouts, and comply with tax/TDS obligations</td>
                      <td style={tdStyle}>Section 6 &amp; Section 7(c)</td>
                    </tr>
                    <tr>
                      <td style={tdStyle}><strong>Consent Records</strong></td>
                      <td style={tdStyle}>Domain ID, preference state, timestamp, notice version, granted/withdrawn categories</td>
                      <td style={tdStyle}>Enforce preferences and maintain auditable records of consent and withdrawal</td>
                      <td style={tdStyle}>Section 7(c) (DPDP accountability)</td>
                    </tr>
                    <tr>
                      <td style={tdStyle}><strong>Usage Analytics &amp; Telemetry</strong></td>
                      <td style={tdStyle}>Page paths, sanitized URLs (credentials stripped), engagement time, browser/device info, IP address</td>
                      <td style={tdStyle}>Diagnose issues and improve platform performance (never for under-18 behavioral tracking)</td>
                      <td style={tdStyle}>Section 6 (opt-in analytics consent)</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p style={{ color: 'var(--sub)', lineHeight: 1.7, marginTop: 12, fontSize: 13 }}>
                <strong>We do not sell your Personal Data.</strong> We do not collect biometric data, health records, or Aadhaar numbers for standard Platform accounts.
              </p>
            </div>

            <div>
              <h2 style={h2Style}>2. Consent Management, Cookies &amp; Withdrawal</h2>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 12 }}>
                We use <strong>Consiva (consiva.ai)</strong> as our Consent Management Platform to present cookie controls, record consent decisions, and enforce your preferences across <strong>codeplusacademy.in</strong>.
              </p>
              <ul style={{ color: 'var(--sub)', lineHeight: 1.8, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
                <li><strong>Essential:</strong> Authentication, security, theme persistence, and storing consent choices (always active).</li>
                <li><strong>Functional:</strong> Optional UI and editor preferences.</li>
                <li><strong>Analytics:</strong> Aggregated usage and engagement measurement (Google Analytics 4 via Google Tag Manager), active only with consent and disabled for accounts under 18.</li>
                <li><strong>Marketing / Advertising:</strong> Promotional or ad measurement tags, if enabled in the future (third-party ad tags are currently removed from this website; strictly prohibited for users under 18).</li>
              </ul>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
                <strong>Withdrawing Consent (Section 6(4)):</strong> Withdrawing consent is as easy as giving it. You may revoke cookie/analytics preferences at any time via the Consiva consent controls, unsubscribe from newsletters using the link in emails or <strong>Account Settings &rarr; My Data</strong> (<a href="/settings" style={{ color: 'var(--green)' }}>/settings</a>), or email{' '}
                <a href="mailto:grievance@focusgram.in" style={{ color: 'var(--green)' }}>grievance@focusgram.in</a>. Withdrawal does not affect lawful processing performed before withdrawal. Once withdrawn, we cease processing and instruct our Data Processors to do the same unless Indian law requires retention. See also our{' '}
                <a href="/cookie-policy" style={{ color: 'var(--green)' }}>Cookie Policy</a>.
              </p>
            </div>

            <div>
              <h2 style={h2Style}>3. Children&apos;s Personal Data (Section 9)</h2>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 12 }}>
                Any individual under <strong>18 years of age</strong> is a &ldquo;child&rdquo; under the DPDP Act. We do not permit accounts for anyone under <strong>13 years of age</strong>. During registration, we collect date of birth to determine whether Section 9 applies. Before activating an account for a child, we require <strong>verifiable consent from a parent or lawful guardian</strong>. Until verification is complete, we process only the minimum data required to complete verification.
              </p>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 8 }}>For users under 18, we strictly do <strong>not</strong>:</p>
              <ul style={{ color: 'var(--sub)', lineHeight: 1.8, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
                <li>Undertake tracking or behavioral monitoring;</li>
                <li>Direct targeted advertisements; or</li>
                <li>Engage in any processing likely to cause detrimental effect on a child&apos;s well-being.</li>
              </ul>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
                A parent or lawful guardian may review, correct, erase, or withdraw consent for a child&apos;s account at any time by emailing{' '}
                <a href="mailto:grievance@focusgram.in" style={{ color: 'var(--green)' }}>grievance@focusgram.in</a>.
              </p>
            </div>

            <div>
              <h2 style={h2Style}>4. Sharing of Personal Data &amp; Data Processors</h2>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 12 }}>
                We do not sell, rent, or trade your Personal Data. We engage Data Processors only under written contracts specifying purpose limitation, confidentiality, security safeguards, and deletion obligations (<strong>Section 8(2)</strong>):
              </p>
              <ul style={{ color: 'var(--sub)', lineHeight: 1.8, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <li><strong>Cloudflare, Inc.</strong> — edge hosting, CDN, DNS, and DDoS/network security.</li>
                <li><strong>Supabase, Inc.</strong> — managed database and application content storage.</li>
                <li><strong>Amazon Web Services (AWS S3)</strong> — object storage for uploaded documents, media, and attachments (bucket <code>cpacontentstream</code>).</li>
                <li><strong>Consiva.ai</strong> — Consent Management Platform for capturing, enforcing, and auditing DPDP and cookie preferences.</li>
                <li><strong>Google LLC</strong> — optional Google OAuth sign-in, Google Tag Manager, Google Analytics 4 (gated by consent settings), and Google Fonts.</li>
                <li><strong>GitHub, Inc.</strong> — optional GitHub OAuth sign-in.</li>
                <li><strong>Fontshare (Indian Type Foundry)</strong> — web font delivery.</li>
                <li><strong>YouTube (Google LLC)</strong> — embedded video playback (acts as an independent third party when you interact with embeds).</li>
                <li><strong>Transactional Email, Notification &amp; Payment Partners</strong> — OTP delivery, password reset, support updates, opted-in newsletters, and (where applicable) creator payouts and TDS/GST compliance.</li>
                <li><strong>Courts, Regulators &amp; Law Enforcement</strong> — when disclosure is legally required by court order, statute, or valid government directive (including CERT-In).</li>
              </ul>
            </div>

            <div>
              <h2 style={h2Style}>5. Cross-Border Data Transfers (Section 16)</h2>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
                Your Personal Data is processed primarily for users in India using cloud infrastructure operated by the Data Processors listed in Section 4 (some of which may operate servers outside India). Under <strong>Section 16 of the DPDP Act</strong>, Personal Data may be transferred outside India to any country or territory except those notified as restricted by the Central Government of India, subject to contractual safeguards and any applicable sectoral data-localisation laws.
              </p>
            </div>

            <div>
              <h2 style={h2Style}>6. Data Retention &amp; Erasure Schedule (Section 8(7))</h2>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 12 }}>
                We retain Personal Data only for as long as required for the specified purpose or under Indian law. When the purpose ends, consent is withdrawn, or erasure is validly requested, we delete or irreversibly anonymize Personal Data and instruct our Data Processors to do the same:
              </p>
              <div style={{ overflowX: 'auto', border: '1px solid var(--border)', borderRadius: 10 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 500 }}>
                  <thead>
                    <tr style={{ background: 'var(--s2, rgba(255,255,255,0.03))' }}>
                      <th style={thStyle}>Data Category</th>
                      <th style={thStyle}>Retention Period</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={tdStyle}>Account profile &amp; credentials</td>
                      <td style={tdStyle}>While active; erased after account deletion following the 7-day recovery grace period unless legal retention applies</td>
                    </tr>
                    <tr>
                      <td style={tdStyle}>Security, access &amp; system logs</td>
                      <td style={tdStyle}>Minimum <strong>180 days</strong> rolling (CERT-In Direction No. 20(3)/2022)</td>
                    </tr>
                    <tr>
                      <td style={tdStyle}>Creator payout, invoice &amp; tax records</td>
                      <td style={tdStyle}><strong>8 financial years</strong> (Companies Act, 2013 &amp; Income-tax Act, 1961)</td>
                    </tr>
                    <tr>
                      <td style={tdStyle}>Newsletter &amp; waitlist emails</td>
                      <td style={tdStyle}>Until you unsubscribe or withdraw consent</td>
                    </tr>
                    <tr>
                      <td style={tdStyle}>Support, copyright, grievance &amp; consent audit logs</td>
                      <td style={tdStyle}>Retained as long as necessary for statutory audit, dispute defense, or legal proceedings, then erased</td>
                    </tr>
                    <tr>
                      <td style={tdStyle}>Careers, partnership &amp; college verification proofs</td>
                      <td style={tdStyle}>Retained while the application/verification is active or under review, and erased once no longer needed unless legal retention applies</td>
                    </tr>
                    <tr>
                      <td style={tdStyle}>Anonymized / aggregated analytics</td>
                      <td style={tdStyle}>Retained in non-identifiable form for service improvement</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h2 style={h2Style}>7. Security Safeguards &amp; Breach Notification</h2>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 10 }}>
                <strong>Security (Section 8(5)):</strong> We maintain reasonable technical and organizational safeguards aligned with ISO/IEC 27001 practices — including HTTPS/TLS encryption in transit, cloud-managed encryption at rest, hashed passwords, optional 2FA/TOTP, role-based access controls, sanitized telemetry URLs, logging, and backups.
              </p>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
                <strong>Personal Data Breach Notification (Section 8(6) &amp; DPDP Rules):</strong> If a Personal Data breach compromises the confidentiality, integrity, or availability of your Personal Data, we will notify the <strong>Data Protection Board of India (DPBI)</strong> without delay and within <strong>72 hours</strong> (or as prescribed by the DPDP Rules, 2025), notify affected Data Principals with key breach details and mitigation guidance, and comply with parallel mandatory reporting clocks including <strong>CERT-In (6 hours)</strong> where triggered.
              </p>
            </div>

            <div>
              <h2 style={h2Style}>8. Your Rights &amp; Duties as a Data Principal (Sections 11–15)</h2>
              <ol style={{ color: 'var(--sub)', lineHeight: 1.8, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
                <li><strong>Right to Access Information (Section 11):</strong> Obtain a summary of Personal Data processed, processing activities, and the identities of Processors/other Fiduciaries with whom it is shared.</li>
                <li><strong>Right to Correction, Completion, Updating &amp; Erasure (Section 12):</strong> Correct inaccurate data, complete incomplete data, update outdated data, or request erasure (subject to mandatory legal-retention windows).</li>
                <li><strong>Right of Grievance Redressal (Section 13):</strong> Raise privacy or data complaints via our Grievance Officer or Support portal (<a href="/support" style={{ color: 'var(--green)' }}>/support</a>).</li>
                <li><strong>Right to Nominate (Section 14):</strong> Nominate another individual to exercise your Data Principal rights in the event of your death or incapacity by emailing <a href="mailto:grievance@focusgram.in" style={{ color: 'var(--green)' }}>grievance@focusgram.in</a>.</li>
                <li><strong>Right to Withdraw Consent (Section 6(4)):</strong> Revoke consent as described in Section 2.</li>
              </ol>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 12 }}>
                Requests are handled free of charge via <strong>Account Settings &rarr; My Data</strong> (<a href="/settings" style={{ color: 'var(--green)' }}>/settings</a>), our <strong>Support &amp; DPDP form</strong> (<a href="/support" style={{ color: 'var(--green)' }}>/support</a>), or <a href="mailto:grievance@focusgram.in" style={{ color: 'var(--green)' }}>grievance@focusgram.in</a>. We acknowledge grievances within <strong>24 hours</strong> and resolve standard grievances within <strong>15 days</strong> under IT Rules, 2021 (and data-rights requests within prescribed DPDP Rules timelines).
              </p>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 12 }}>
                <strong>Data Protection Board of India (DPBI):</strong> Under Section 13(3), please exhaust our internal grievance process first. If your grievance remains unresolved, you may lodge a complaint with the <strong>Data Protection Board of India</strong> through the official digital portal notified by the Ministry of Electronics and Information Technology (MeitY). Appeals lie before the Telecom Disputes Settlement and Appellate Tribunal (TDSAT).
              </p>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
                <strong>Data Principal Duties (Section 15):</strong> Please comply with applicable law while exercising your rights, do not impersonate others, do not suppress material facts when submitting verification documents, provide authentic information for correction/erasure requests, and do not register false or frivolous grievances.
              </p>
            </div>

            <div>
              <h2 style={h2Style}>9. Grievance Officer &amp; Privacy Contact</h2>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 12 }}>
                Appointed in compliance with the <strong>IT (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021</strong> and the <strong>DPDP Act, 2023</strong> for both privacy/data requests and content/copyright grievances:
              </p>
              <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)', padding: 16, borderRadius: 8, lineHeight: 1.9, color: 'var(--sub)' }}>
                <strong style={{ color: 'var(--text)' }}>Name:</strong> Mr. Atharva Kapse<br />
                <strong style={{ color: 'var(--text)' }}>Designation:</strong> Grievance Officer<br />
                <strong style={{ color: 'var(--text)' }}>Entity:</strong> Code Plus Academy Private Limited<br />
                <strong style={{ color: 'var(--text)' }}>Privacy &amp; Grievance Email:</strong> <a href="mailto:grievance@focusgram.in" style={{ color: 'var(--green)' }}>grievance@focusgram.in</a><br />
                <strong style={{ color: 'var(--text)' }}>General Support Email:</strong> <a href="mailto:namaste@codeplusacademy.in" style={{ color: 'var(--green)' }}>namaste@codeplusacademy.in</a>
              </div>
            </div>

            <div>
              <h2 style={h2Style}>10. Business Transfers &amp; Updates to This Notice</h2>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
                If Code Plus Academy Private Limited undergoes a merger, acquisition, reorganization, or asset sale, Personal Data may transfer to the successor entity subject to this Privacy Notice. We will update the &ldquo;Last Updated&rdquo; date whenever this Notice changes, and provide advance notice (targeting 30 days where feasible) via email or an in-platform banner for material changes.
              </p>
            </div>

            <div>
              <h2 style={h2Style}>11. Supplemental Notice for International Visitors</h2>
              <ul style={{ color: 'var(--sub)', lineHeight: 1.8, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <li><strong>EEA / UK Residents (GDPR / UK GDPR):</strong> Processing rests on contract (account/features), consent (optional analytics/newsletters), legal obligation (statutory records), and legitimate interests (security/fraud prevention). Additional rights include portability, restriction, objection, and complaining to your local Data Protection Authority.</li>
                <li><strong>California Residents (CCPA / CPRA):</strong> We do not &ldquo;sell&rdquo; or &ldquo;share&rdquo; Personal Information for cross-context behavioral advertising. You may request to know, correct, or delete your Personal Information without discrimination by emailing <a href="mailto:grievance@focusgram.in" style={{ color: 'var(--green)' }}>grievance@focusgram.in</a>.</li>
              </ul>
            </div>
          </div>
        </div>
      </PageWrapper>
    </>
  );
}

export function Terms() {
  return (
    <>
      <Helmet><title>Terms & Conditions — FocusGram</title></Helmet>
      <PageWrapper style={{ maxWidth: 720 }}>
        <div style={{ marginBottom: 32 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--green)', marginBottom: 4 }}>// legal</div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 32 }}>Terms and Conditions</h1>
          <p style={{ color: 'var(--dim)', fontSize: 12, fontFamily: 'var(--font-mono)', marginTop: 8 }}>Effective Date: July 15, 2026 | Last Updated: July 15, 2026</p>
        </div>
        <div className="card" style={{ padding: 32 }}>
          <div className="prose" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
              Welcome to <strong>FocusGram</strong> (powered by <strong>Code Plus Academy</strong>, "Platform", "we", "us", or "our"). These Terms and Conditions ("Terms") govern your access to and use of the FocusGram website, applications, and services. By accessing or using the Platform, you ("User", "you", or "your") agree to be bound by these Terms. If you do not agree, you must not use the Platform.
            </p>

            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 20, marginBottom: 12 }}>1. Definitions</h2>
              <ul style={{ color: 'var(--sub)', lineHeight: 1.8, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <li><strong>"Platform"</strong> refers to FocusGram (and the underlying Code Plus Academy learning ecosystem), operated by <strong>Code Plus Academy Private Limited</strong>, a company registered under the Companies Act, 2013.</li>
                <li><strong>"Embedded Content"</strong> refers to third-party content displayed via official embed codes, iframes, or APIs, which remains hosted on the original third-party server.</li>
                <li><strong>"Creator-Hosted Content"</strong> refers to content hosted on our servers pursuant to a direct, written license from the original copyright owner.</li>
                <li><strong>"Uploaded Content"</strong> refers to documents, notes, or files uploaded directly by Users to the Platform.</li>
              </ul>
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 20, marginBottom: 12 }}>2. Eligibility and Accounts</h2>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 8 }}>
                <strong>2.1.</strong> You must be at least 18 years of age to create an account. Users between 13 and 18 may use the Platform only with the explicit consent of a parent or legal guardian, verified as described in our Privacy Policy. We do not permit accounts for Users under 13.
              </p>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
                <strong>2.2.</strong> You are solely responsible for maintaining the confidentiality of your account credentials and for all activities under your account.
              </p>
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 20, marginBottom: 12 }}>3. Educational and Professional Disclaimer</h2>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 8 }}>
                <strong>3.1. No Guarantee of Outcomes:</strong> FocusGram and Code Plus Academy provide educational content, coding tutorials, and technical resources. We do not guarantee specific educational outcomes, certifications, or employment.
              </p>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
                <strong>3.2. Code Execution:</strong> Any code snippets, scripts, or technical instructions are provided "AS IS" for educational purposes. We do not warrant that they will function correctly in your environment or are free of bugs or security vulnerabilities.
              </p>
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 20, marginBottom: 12 }}>4. Content, Intellectual Property & Licensing</h2>
              <ul style={{ color: 'var(--sub)', lineHeight: 1.8, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <li><strong>4.1. Embedded Content:</strong> We do not host, store, or control Embedded Content, and claim no ownership over it. All trademarks and copyrights remain the property of their respective owners. We are not liable for the accuracy, legality, or availability of Embedded Content.</li>
                <li><strong>4.2. Creator-Hosted Content:</strong> Creators grant FocusGram a non-exclusive, worldwide, royalty-free license to host and display their content, and warrant that they own the copyright or have secured all necessary third-party rights.</li>
                <li><strong>4.3. User-Uploaded Content:</strong> Users retain ownership of documents they upload. By uploading, you grant FocusGram a non-exclusive, worldwide, royalty-free license to store, display, and distribute that content on the Platform.</li>
                <li><strong>4.4. Strict Prohibition on Piracy:</strong> Users are strictly prohibited from uploading pirated, scanned, or illegally distributed copies of copyrighted books, textbooks, paid courses, or proprietary materials without explicit, written authorization.</li>
                <li><strong>4.5. Upload Confirmation:</strong> Before uploading, you must confirm that you own the copyright to the content or have explicit permission to share it. This confirmation is logged and forms part of your agreement to these Terms.</li>
              </ul>
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 20, marginBottom: 12 }}>5. User Conduct & Prohibited Activities</h2>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 8 }}>You agree NOT to:</p>
              <ul style={{ color: 'var(--sub)', lineHeight: 1.8, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <li>Scrape, download, or extract content from the Platform using automated scripts or bots.</li>
                <li>Attempt to bypass the Terms of Service of third-party platforms whose content we embed.</li>
                <li>Upload malicious code, viruses, or material that infringes on third-party rights.</li>
                <li>Use the Platform for any unlawful purpose or to violate any applicable Indian law, including the Information Technology Act, 2000.</li>
              </ul>
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 20, marginBottom: 12 }}>6. Intermediary Status and Safe Harbor</h2>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 8 }}>
                <strong>6.1.</strong> FocusGram operates as an "intermediary" under Section 2(1)(w) of the Information Technology Act, 2000.
              </p>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 8 }}>
                <strong>6.2.</strong> We do not pre-screen, monitor, or verify the copyright status of Uploaded Content, and claim protection under Section 79 of the IT Act, 2000, and the IT (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021.
              </p>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
                <strong>6.3.</strong> Upon receiving actual knowledge of infringing content, we act in accordance with our <strong>Copyright and Notice-and-Takedown Policy</strong>, which sets out the applicable timelines — including the distinct, shorter timeline that applies specifically to court orders and government notices — and the full process in detail.
              </p>
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 20, marginBottom: 12 }}>7. Limitation of Liability & Indemnification</h2>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 8 }}>
                <strong>7.1. Limitation:</strong> To the maximum extent permitted by Indian law, FocusGram shall not be liable for any indirect, incidental, special, or consequential damages arising out of your use of the Platform.
              </p>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
                <strong>7.2. Indemnification:</strong> You agree to indemnify and hold harmless FocusGram, its directors, and employees from any claims, damages, or legal fees arising out of your breach of these Terms, your violation of any Indian law, or your upload of infringing material.
              </p>
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 20, marginBottom: 12 }}>8. Privacy</h2>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
                Your use of the Platform is also governed by our <strong>Privacy Policy</strong>, which explains how we collect, use, and protect your personal data, including additional protections for Users under 18.
              </p>
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 20, marginBottom: 12 }}>9. Governing Law, Jurisdiction & Arbitration</h2>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 8 }}>
                <strong>9.1. Governing Law:</strong> These Terms are governed by the laws of the Republic of India.
              </p>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 8 }}>
                <strong>9.2. Arbitration:</strong> Disputes arising out of these Terms shall be resolved by binding arbitration under the Arbitration and Conciliation Act, 1996. The seat and venue shall be <strong>Pune</strong>, India, in English.
              </p>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
                <strong>9.3. Jurisdiction:</strong> Subject to arbitration, the courts at <strong>Pune</strong>, India, have exclusive jurisdiction.
              </p>
            </div>
          </div>
        </div>
      </PageWrapper>
    </>
  );
}

export function Support() {
  const { user } = useAuth();
  const [tab, setTab] = useState('submit'); // 'submit', 'my_reports', 'content_reports'
  
  // Submit ticket state
  const [form, setForm] = useState({
    type: 'general-support',
    case_source: 'private_complainant',
    content_type: 'notes',
    content_id: '',
    category: 'General Inquiry',
    description: '',
    evidence_urls: '',
    reporter_email: ''
  });
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [createdTicketId, setCreatedTicketId] = useState('');

  // Lists state
  const [myTickets, setMyTickets] = useState([]);
  const [contentTickets, setContentTickets] = useState([]);
  
  // Detail state
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [actions, setActions] = useState([]);
  const [appeals, setAppeals] = useState([]);
  const [appealReason, setAppealReason] = useState('');

  // Load lists on tab change
  useEffect(() => {
    if (!user) return;
    if (tab === 'my_reports') {
      api.get('/support/my-reports')
        .then(res => setMyTickets(res.data?.cases || []))
        .catch(() => {});
    } else if (tab === 'content_reports') {
      api.get('/support/content-reports')
        .then(res => setContentTickets(res.data?.cases || []))
        .catch(() => {});
    }
  }, [tab, user]);

  const loadTicketDetails = async (id) => {
    try {
      const res = await api.get(`/support/cases/${id}`);
      setSelectedTicket(res.data.ticket);
      setActions(res.data.actions || []);
      setAppeals(res.data.appeals || []);
      setAppealReason('');
    } catch (e) {
      toast.error('Failed to load case details.');
    }
  };

  const handleTicketSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        ...form,
        evidence_urls: form.evidence_urls ? form.evidence_urls.split('\n').filter(Boolean) : []
      };
      if (user) delete payload.reporter_email; // backend uses logged-in user email

      const res = await api.post('/support', payload);
      void recordConsivaFormConsent({
        formType: 'support_ticket',
        formLabel: 'Support & Grievance Ticket',
        consentText: 'I agree to the terms and conditions.',
        consentGiven: true,
        fieldsDisclosed: user
          ? ['type', 'category', 'description', 'evidence_urls']
          : ['reporter_email', 'type', 'category', 'description', 'evidence_urls'],
      });
      setCreatedTicketId(res.data.ticket.id);
      setSent(true);
      setForm({
        type: 'general-support',
        case_source: 'private_complainant',
        content_type: 'notes',
        content_id: '',
        category: 'General Inquiry',
        description: '',
        evidence_urls: '',
        reporter_email: ''
      });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to submit report.');
    } finally {
      setLoading(false);
    }
  };

  const handleAppealSubmit = async (e) => {
    e.preventDefault();
    if (!appealReason) return;
    try {
      await api.post(`/support/cases/${selectedTicket.id}/appeal`, { reason: appealReason });
      toast.success('Appeal submitted successfully.');
      loadTicketDetails(selectedTicket.id);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to submit appeal.');
    }
  };

  const getSlaInfo = (ticket) => {
    if (ticket.status === 'closed') return { text: 'Resolved', urgent: false };
    const ms = new Date(ticket.sla_resolve_by) - new Date();
    if (ms < 0) return { text: 'SLA Expired (Overdue)', urgent: true };
    const hours = Math.floor(ms / (1000 * 60 * 60));
    if (hours < 24) {
      return { text: `${hours}h left`, urgent: true };
    }
    const days = Math.ceil(hours / 24);
    return { text: `${days} days left`, urgent: false };
  };

  return (
    <>
      <Helmet><title>Compliance & Support Desk — FocusGram</title></Helmet>
      <PageWrapper style={{ maxWidth: 960 }}>
        
        {/* Header */}
        <div style={{ marginBottom: 32, textAlign: 'center' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--green)', marginBottom: 4 }}>// support_desk</div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 32 }}>Compliance & Support Desk</h1>
          <p style={{ color: 'var(--sub)', marginTop: 8 }}>File reports, track DPDP requests, and manage content moderation issues.</p>
        </div>

        {/* Tab Navigation */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap', borderBottom: '1px solid var(--border)', paddingBottom: 12 }}>
          <button onClick={() => { setTab('submit'); setSelectedTicket(null); }} style={{ background: tab === 'submit' ? 'var(--green)' : 'transparent', color: tab === 'submit' ? '#000' : 'var(--text)', border: 'none', borderRadius: 6, padding: '8px 16px', fontWeight: 600, cursor: 'pointer' }}>
            Submit Ticket
          </button>
          {user && (
            <>
              <button onClick={() => { setTab('my_reports'); setSelectedTicket(null); }} style={{ background: tab === 'my_reports' ? 'var(--green)' : 'transparent', color: tab === 'my_reports' ? '#000' : 'var(--text)', border: 'none', borderRadius: 6, padding: '8px 16px', fontWeight: 600, cursor: 'pointer' }}>
                My Filed Reports
              </button>
              <button onClick={() => { setTab('content_reports'); setSelectedTicket(null); }} style={{ background: tab === 'content_reports' ? 'var(--green)' : 'transparent', color: tab === 'content_reports' ? '#000' : 'var(--text)', border: 'none', borderRadius: 6, padding: '8px 16px', fontWeight: 600, cursor: 'pointer' }}>
                Claims Against My Content
              </button>
            </>
          )}
        </div>

        {/* Selected Ticket Detail Overlay / View */}
        {selectedTicket ? (
          <div className="card" style={{ padding: 28 }}>
            <button onClick={() => setSelectedTicket(null)} style={{ background: 'none', border: 'none', color: 'var(--green)', cursor: 'pointer', fontSize: 13, marginBottom: 20, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              &larr; Back to List
            </button>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, alignItems: 'start' }}>
              
              {/* Left Column: Details & Audit Trail */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <span style={{ fontSize: 12, color: 'var(--sub)', fontFamily: 'var(--font-mono)' }}>{selectedTicket.id}</span>
                  <span style={{
                    background: selectedTicket.status === 'closed' ? 'rgba(34,197,94,0.15)' : 'rgba(232,160,32,0.15)',
                    color: selectedTicket.status === 'closed' ? '#22c55e' : '#eab308',
                    padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 700, textTransform: 'uppercase'
                  }}>{selectedTicket.status}</span>
                </div>
                
                <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8, color: 'var(--text)' }}>{selectedTicket.category}</h2>
                <p style={{ fontSize: 14, color: 'var(--sub)', lineHeight: 1.6, marginBottom: 20, whiteSpace: 'pre-wrap' }}>{selectedTicket.description}</p>
                
                {selectedTicket.content_id && (
                  <div style={{ background: 'rgba(255,255,255,0.03)', padding: 12, borderRadius: 8, border: '1px solid var(--border)', marginBottom: 20 }}>
                    <span style={{ fontSize: 11, color: 'var(--sub)', display: 'block' }}>Reported Content Info</span>
                    <strong style={{ fontSize: 13, color: 'var(--text)' }}>Type: {selectedTicket.content_type.toUpperCase()}</strong>
                    <span style={{ fontSize: 11, color: 'var(--dim)', display: 'block', wordBreak: 'break-all' }}>ID: {selectedTicket.content_id}</span>
                  </div>
                )}

                {/* Audit Actions Log */}
                <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 10, color: 'var(--text)' }}>Case History & Logs</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
                  {actions.map(act => (
                    <div key={act.id} style={{ fontSize: 12, borderLeft: '2px solid var(--border)', paddingLeft: 12, paddingBottom: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--dim)' }}>
                        <strong>{act.action_type.toUpperCase()}</strong>
                        <span>{new Date(act.created_at).toLocaleString()}</span>
                      </div>
                      <p style={{ margin: '4px 0 0', color: 'var(--sub)' }}>{act.reason}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: SLA Timer, Appeals, or Mod actions */}
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: 20, borderRadius: 12, border: '1px solid var(--border)' }}>
                {/* SLA Clock */}
                {(() => {
                  const sla = getSlaInfo(selectedTicket);
                  return (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 12, borderRadius: 8, background: sla.urgent ? 'rgba(239,68,68,0.12)' : 'rgba(255,255,255,0.04)', border: `1px solid ${sla.urgent ? '#ef4444' : 'var(--border)'}`, marginBottom: 20 }}>
                      <Clock size={16} color={sla.urgent ? '#ef4444' : 'var(--sub)'} />
                      <div>
                        <span style={{ fontSize: 11, color: 'var(--sub)', display: 'block' }}>Resolution Deadline (SLA)</span>
                        <strong style={{ fontSize: 14, color: sla.urgent ? '#ef4444' : 'var(--text)' }}>{sla.text}</strong>
                      </div>
                    </div>
                  );
                })()}



                {/* USER APPEAL PANEL */}
                {(selectedTicket.status === 'action_taken' || selectedTicket.status === 'dismissed') && (
                  <div>
                    {appeals.length > 0 ? (
                      <div style={{ background: 'rgba(34,197,94,.1)', padding: 12, borderRadius: 8, border: '1px solid rgba(34,197,94,.2)' }}>
                        <h4 style={{ margin: '0 0 4px', color: '#22c55e' }}>Appeal Filed</h4>
                        <p style={{ margin: 0, fontSize: 12, color: 'var(--sub)' }}>An appeal is currently pending review. Decisions will be finalized within 15 days.</p>
                      </div>
                    ) : (
                      <form onSubmit={handleAppealSubmit}>
                        <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 8, color: 'var(--text)' }}>File an Appeal</h3>
                        <p style={{ fontSize: 12, color: 'var(--sub)', marginBottom: 12 }}>You are entitled to file 1 appeal against this decision. Appeal reviews are escalated to senior operations managers.</p>
                        
                        <div style={{ marginBottom: 12 }}>
                          <label style={{ fontSize: 11, color: 'var(--sub)', display: 'block', marginBottom: 6 }}>Grounds for Appeal</label>
                          <textarea
                            value={appealReason}
                            onChange={(e) => setAppealReason(e.target.value)}
                            placeholder="State clearly why the content removal or dismissal was incorrect..."
                            rows={3}
                            required
                            style={{ width: '100%', resize: 'vertical' }}
                          />
                        </div>

                        <button type="submit" className="btn-primary" style={{ width: '100%', padding: 10 }}>
                          Submit Appeal
                        </button>
                      </form>
                    )}
                  </div>
                )}

              </div>
            </div>
          </div>
        ) : (
          /* List Views */
          <div>
            
            {/* 1. SUBMIT TICKET TAB */}
            {tab === 'submit' && (
              <div>
                {sent ? (
                  <div className="card" style={{ padding: 40, textAlign: 'center' }}>
                    <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 22, marginBottom: 8 }}>Grievance Filed</h2>
                    <p style={{ color: 'var(--sub)', marginBottom: 16 }}>Your report has been successfully logged under Ticket ID: <strong>{createdTicketId}</strong>.</p>
                    <p style={{ fontSize: 13, color: 'var(--dim)' }}>An automated email acknowledgement has been sent to your address. Standard grievances are reviewed within 15 days.</p>
                    <button onClick={() => setSent(false)} className="btn-secondary" style={{ marginTop: 20, padding: '8px 16px' }}>Submit Another Report</button>
                  </div>
                ) : (
                  <div className="card" style={{ padding: 28 }}>
                    <form onSubmit={handleTicketSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                      
                      <div>
                        <label style={{ fontSize: 11, color: 'var(--sub)', fontFamily: 'var(--font-mono)', display: 'block', marginBottom: 6 }}>// Report Type</label>
                        <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value, category: e.target.value === 'copyright' ? 'Copyright Claim' : 'General Inquiry' })} style={{ width: '100%' }}>
                          <option value="general-support">General Support / Inquiry</option>
                          <option value="copyright">Copyright Infringement (DMCA/IP)</option>
                          <option value="harassment">Harassment / Code of Conduct</option>
                          <option value="privacy-access">DPDP: Request Data Access</option>
                          <option value="privacy-correction">DPDP: Request Data Correction</option>
                          <option value="privacy-erasure">DPDP: Request Data Erasure</option>
                        </select>
                      </div>

                      {form.type === 'copyright' && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, background: 'rgba(255,255,255,0.02)', padding: 12, borderRadius: 8, border: '1px solid var(--border)' }}>
                          <div>
                            <label style={{ fontSize: 11, color: 'var(--sub)', display: 'block', marginBottom: 6 }}>Content Type</label>
                            <select value={form.content_type} onChange={e => setForm({ ...form, content_type: e.target.value })} style={{ width: '100%' }}>
                              <option value="notes">Document / Uploaded PDF</option>
                              <option value="video">Course Video</option>
                              <option value="article">Written Article</option>
                            </select>
                          </div>
                          <div>
                            <label style={{ fontSize: 11, color: 'var(--sub)', display: 'block', marginBottom: 6 }}>Content ID / Resource Slug</label>
                            <input value={form.content_id} onChange={e => setForm({ ...form, content_id: e.target.value })} placeholder="e.g. 1a2b3c... or slug" required />
                          </div>
                        </div>
                      )}

                      {!user && (
                        <div>
                          <label style={{ fontSize: 11, color: 'var(--sub)', fontFamily: 'var(--font-mono)', display: 'block', marginBottom: 6 }}>// Your Email Address</label>
                          <input type="email" value={form.reporter_email} onChange={e => setForm({ ...form, reporter_email: e.target.value })} placeholder="you@domain.com" required />
                        </div>
                      )}

                      <div>
                        <label style={{ fontSize: 11, color: 'var(--sub)', fontFamily: 'var(--font-mono)', display: 'block', marginBottom: 6 }}>// Subject / Category</label>
                        <input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} placeholder="Brief title of the issue" required />
                      </div>

                      <div>
                        <label style={{ fontSize: 11, color: 'var(--sub)', fontFamily: 'var(--font-mono)', display: 'block', marginBottom: 6 }}>// Description & Detailed Proof</label>
                        <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Please provide specific links, details, and details about your copyright ownership or support inquiry..." rows={5} required style={{ resize: 'vertical', width: '100%' }} />
                      </div>

                      <div>
                        <label style={{ fontSize: 11, color: 'var(--sub)', fontFamily: 'var(--font-mono)', display: 'block', marginBottom: 6 }}>// Proof Links / Verification URLs (One per line)</label>
                        <textarea value={form.evidence_urls} onChange={e => setForm({ ...form, evidence_urls: e.target.value })} placeholder="e.g. link-to-original-work-copyright-url" rows={2} style={{ resize: 'vertical', width: '100%' }} />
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

                      <button type="submit" className="btn-primary" disabled={loading} style={{ padding: '11px', gap: 6 }}>
                        <Send size={14} /> {loading ? 'Filing Grievance...' : 'Submit Report'}
                      </button>
                    </form>
                  </div>
                )}
              </div>
            )}

            {/* 2. MY REPORTS LIST */}
            {tab === 'my_reports' && (
              <div className="card" style={{ padding: 20 }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>My Filed Reports</h3>
                {myTickets.length === 0 ? (
                  <p style={{ fontSize: 13, color: 'var(--sub)' }}>You haven't filed any support reports or grievances yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {myTickets.map(t => (
                      <div key={t.id} onClick={() => loadTicketDetails(t.id)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <strong style={{ fontSize: 13, color: 'var(--text)' }}>{t.category}</strong>
                            <span style={{ fontSize: 10, background: 'rgba(255,255,255,0.06)', padding: '2px 6px', borderRadius: 4, fontFamily: 'var(--font-mono)' }}>{t.id}</span>
                          </div>
                          <span style={{ fontSize: 11, color: 'var(--dim)' }}>Filed on {new Date(t.created_at).toLocaleDateString()}</span>
                        </div>
                        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--green)' }}>{t.status.toUpperCase()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 3. CLAIMS AGAINST MY CONTENT */}
            {tab === 'content_reports' && (
              <div className="card" style={{ padding: 20 }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>Intellectual Property / Copyright Claims</h3>
                <p style={{ fontSize: 12, color: 'var(--sub)', marginBottom: 16 }}>Copyright takedowns or grievances filed against your uploaded resources.</p>
                {contentTickets.length === 0 ? (
                  <p style={{ fontSize: 13, color: 'var(--sub)' }}>No copyright claims or reports have been filed against your content.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {contentTickets.map(t => (
                      <div key={t.id} onClick={() => loadTicketDetails(t.id)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)', borderRadius: 8, cursor: 'pointer' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <strong style={{ fontSize: 13, color: 'var(--text)' }}>{t.category}</strong>
                            <span style={{ fontSize: 10, background: 'rgba(255,255,255,0.06)', padding: '2px 6px', borderRadius: 4, fontFamily: 'var(--font-mono)' }}>{t.id}</span>
                          </div>
                          <span style={{ fontSize: 11, color: 'var(--dim)' }}>Filed on {new Date(t.created_at).toLocaleDateString()}</span>
                        </div>
                        <span style={{ fontSize: 12, fontWeight: 700, color: '#ef4444' }}>{t.status.toUpperCase()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}



          </div>
        )}

      </PageWrapper>
    </>
  );
}

export function GrievanceOfficer() {
  return (
    <>
      <Helmet><title>Copyright & Notice-and-Takedown Policy — FocusGram</title></Helmet>
      <PageWrapper style={{ maxWidth: 720 }}>
        <div style={{ marginBottom: 32 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--green)', marginBottom: 4 }}>// legal</div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 32 }}>Copyright and Notice-and-Takedown Policy</h1>
          <p style={{ color: 'var(--dim)', fontSize: 12, fontFamily: 'var(--font-mono)', marginTop: 8 }}>Effective Date: July 15, 2026</p>
        </div>
        <div className="card" style={{ padding: 32 }}>
          <div className="prose" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
              FocusGram (powered by Code Plus Academy) respects the intellectual property rights of others and complies with the <strong>Copyright Act, 1957</strong>, and the <strong>Information Technology Act, 2000</strong>. We operate under a "Notice and Takedown" framework and do not pre-screen Uploaded Content for copyright status.
            </p>

            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 20, marginBottom: 12 }}>1. Reporting Copyright Infringement</h2>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 12 }}>
                If you believe that any content on FocusGram — Embedded, Creator-Hosted, or User-Uploaded — infringes your copyright, use the "Report" button on the specific content, or submit a written notice to our Grievance Officer at <strong><a href="mailto:grievance@focusgram.in" style={{ color: 'var(--green)' }}>grievance@focusgram.in</a></strong> containing:
              </p>
              <ol style={{ color: 'var(--sub)', lineHeight: 1.8, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <li>A physical or electronic signature of the copyright owner or authorized agent.</li>
                <li>Identification of the copyrighted work claimed to have been infringed.</li>
                <li>Identification of the infringing material, with sufficient detail (e.g., specific URL) to locate it.</li>
                <li>Your contact information (address, telephone number, and email).</li>
                <li>A statement that you have a good faith belief the use is not authorized by the copyright owner, its agent, or the law.</li>
                <li>A statement, under penalty of perjury, that the information is accurate and that you are authorized to act on behalf of the owner.</li>
              </ol>
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 20, marginBottom: 12 }}>2. Our Response Timeline</h2>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 12 }}>
                We apply two different timelines, depending on how a complaint reaches us — this distinction matters and should not be collapsed into a single number:
              </p>
              <ul style={{ color: 'var(--sub)', lineHeight: 1.8, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <li><strong>(a) Court Orders & Authorized Government Notices:</strong> Upon receiving actual knowledge via a court order or a notification from an authorized government officer (a Joint Secretary-rank official, or DIG-rank for police, under the current rules), we remove or disable access to the identified content within <strong>36 hours</strong>, in accordance with Rule 3(1)(d) of the IT Rules, 2021.</li>
                <li><strong>(b) All Other Valid Complaints</strong> (the typical case — a rightsholder or User reporting infringing content): we acknowledge the complaint within <strong>24 hours</strong> and act on it expeditiously, in any event within <strong>15 days</strong>, in line with our Grievance Redressal process. We aim to resolve clear, well-evidenced complaints faster than this in practice.</li>
              </ul>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginTop: 12 }}>
                In either case, we may act without prior notice to the uploading User where necessary to preserve our Safe Harbor protection under Section 79 of the IT Act, 2000, though we will generally notify the User once action is taken.
              </p>
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 20, marginBottom: 12 }}>3. Appeal Procedure</h2>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 12 }}>
                If a User believes their content was removed in error or as a result of misidentification, they may submit an appeal to our Grievance Officer containing:
              </p>
              <ol style={{ color: 'var(--sub)', lineHeight: 1.8, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                <li>Their physical or electronic signature.</li>
                <li>Identification of the removed material and its location prior to removal.</li>
                <li>A statement, under penalty of perjury, that they have a good faith belief the material was removed by mistake or misidentification.</li>
                <li>Their name, address, telephone number, and email address, and a statement consenting to the jurisdiction of Indian courts.</li>
              </ol>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
                We will review and respond to appeals within <strong>7 days</strong>. If you remain unsatisfied with the outcome, you may escalate to the <strong>Grievance Appellate Committee</strong>, a government-constituted body, within 30 days of our decision, at <strong><a href="https://gac.gov.in" target="_blank" rel="noreferrer" style={{ color: 'var(--green)' }}>https://gac.gov.in</a></strong>.
              </p>
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 20, marginBottom: 12 }}>4. No Active Promotion of Infringing Content</h2>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
                FocusGram does not manually feature, pin, or promote Uploaded Content that has been reported or is evidently an unauthorized copy of copyrighted material. Content surfaced to other Users is driven by material that has cleared our moderation process, not manual selection from an unreviewed pool.
              </p>
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 20, marginBottom: 12 }}>5. Repeat Infringer Policy</h2>
              <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
                FocusGram operates a strike-based repeat infringer policy. A User who receives three (3) upheld copyright removals will have their account suspended or permanently terminated, at our discretion. Users are notified at each strike.
              </p>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 20, marginTop: 10 }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 16, marginBottom: 12 }}>Official Grievance Officer Contact:</h3>
              <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border)', padding: 16, borderRadius: 8, lineHeight: 1.8 }}>
                <strong>Name:</strong> Mr. Atharva Kapse<br/>
                <strong>Designation:</strong> Grievance Officer<br/>
                <strong>Email:</strong> <a href="mailto:grievance@focusgram.in" style={{ color: 'var(--green)' }}>grievance@focusgram.in</a>
              </div>
            </div>
          </div>
        </div>
      </PageWrapper>
    </>
  );
}

export function CookiePolicy() {
  return (
    <>
      <Helmet><title>Cookie Policy — FocusGram</title></Helmet>
      <PageWrapper style={{ maxWidth: 720 }}>
        <div style={{ marginBottom: 32 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--green)', marginBottom: 4 }}>// legal</div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 32 }}>Cookie Policy</h1>
          <p style={{ color: 'var(--dim)', fontSize: 12, fontFamily: 'var(--font-mono)', marginTop: 8 }}>Last Updated: December 22, 2026</p>
        </div>

        <p style={{ color: 'var(--sub)', lineHeight: 1.8, marginBottom: 24 }}>
          This page explains how FocusGram uses cookies and similar technologies, and how you can control them.
        </p>

        <div className="card" style={{ padding: 32, marginBottom: 20 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 20, marginBottom: 12 }}>What Are Cookies?</h2>
          <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
            Small files stored on your device that help websites remember information about your visit — such as whether you're signed in, or your preferences.
          </p>
        </div>

        <div className="card" style={{ padding: 32, marginBottom: 20 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 20, marginBottom: 12 }}>Categories We Use</h2>
          <ul style={{ color: 'var(--sub)', lineHeight: 1.8, paddingLeft: 20 }}>
            <li><strong>Essential</strong> — required for the Platform to function (e.g. keeping you signed in). Always on.</li>
            <li><strong>Functional</strong> — remembers your preferences.</li>
            <li><strong>Analytics</strong> — helps us understand how the Platform is used, so we can improve it.</li>
            <li><strong>Advertising</strong> — used to show relevant ads and measure their performance.</li>
          </ul>
        </div>

        <div className="card" style={{ padding: 32, marginBottom: 20 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 20, marginBottom: 12 }}>Your Choices</h2>
          <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
            We use <strong>Consiva (consiva.ai)</strong> to manage cookie and tracking consent preferences on <strong>codeplusacademy.in</strong>. You can accept, reject, or update non-essential categories at any time via the Consiva consent controls. Rejecting a category is as easy as accepting it. For full details on how we process Personal Data, see our{' '}
            <a href="/privacy" style={{ color: 'var(--green)' }}>Privacy Notice</a>.
          </p>
        </div>

        <div className="card" style={{ padding: 32, marginBottom: 20 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 20, marginBottom: 12 }}>Accounts Under 18</h2>
          <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
            Analytics and Advertising cookies are switched off by default and cannot be enabled for accounts registered as belonging to a User under 18, in line with our obligations under the Digital Personal Data Protection Act, 2023.
          </p>
        </div>

        <div className="card" style={{ padding: 32 }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 20, marginBottom: 12 }}>Embedded Content</h2>
          <p style={{ color: 'var(--sub)', lineHeight: 1.8 }}>
            Some pages embed videos or other content from third parties (e.g. YouTube). These providers may set their own cookies when you interact with that content. We do not control these cookies — please refer to the relevant third party's own policy.
          </p>
        </div>
      </PageWrapper>
    </>
  );
}

export { default as AboutUs } from './AboutUs';
export { default as Contributors } from './Contributors';
export { default as Builders } from './Builders';
export { default as BuilderDetail } from './BuilderDetail';
export { default as Partners } from './Partners';

