import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const outputDir = path.resolve(__dirname, '../docs/article-blocks');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// Common CSS Shared Styles
const commonCSS = `
  :root {
    --bg: #0F172A;
    --surface: #1E293B;
    --s2: #243247;
    --s3: #334155;
    --text: #F8FAFC;
    --sub: #D1D5DB;
    --dim: #9CA3AF;
    --border: rgba(255, 255, 255, 0.08);
    --border-bright: rgba(255, 255, 255, 0.16);
    --accent-purple: #9333EA;
    --accent-purple-dim: rgba(147, 51, 234, 0.12);
    --green: #34C77B;
    --green-dim: rgba(52, 199, 123, 0.15);
    --font-display: 'Syne', sans-serif;
    --font-body: 'Outfit', -apple-system, BlinkMacSystemFont, sans-serif;
    --font-mono: 'JetBrains Mono', monospace;
    --shadow-card: 0 4px 20px rgba(0, 0, 0, 0.35);
  }

  body.light-mode {
    --bg: #F8FAFC;
    --surface: #FFFFFF;
    --s2: #F1F5F9;
    --s3: #E2E8F0;
    --text: #0F172A;
    --sub: #475569;
    --dim: #64748B;
    --border: rgba(0, 0, 0, 0.08);
    --border-bright: rgba(0, 0, 0, 0.16);
    --shadow-card: 0 4px 20px rgba(0, 0, 0, 0.08);
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background-color: var(--bg);
    color: var(--text);
    font-family: var(--font-body);
    line-height: 1.5;
    padding: 32px 16px;
    transition: background 0.2s, color 0.2s;
  }

  .page-container {
    max-width: 840px;
    margin: 0 auto;
  }

  /* Viewer header bar */
  .viewer-nav {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 20px;
    margin-bottom: 24px;
    border-bottom: 1px solid var(--border);
  }
  .viewer-nav a {
    color: var(--accent-purple);
    text-decoration: none;
    font-weight: 700;
    font-size: 14px;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .viewer-nav a:hover { text-decoration: underline; }
  .theme-btn {
    background: var(--surface);
    border: 1px solid var(--border);
    color: var(--text);
    padding: 6px 14px;
    border-radius: 8px;
    cursor: pointer;
    font-size: 13px;
    font-weight: 600;
  }

  .component-title-row {
    margin-bottom: 20px;
  }
  .component-title-row h1 {
    font-family: var(--font-display);
    font-size: clamp(22px, 3.5vw, 32px);
    font-weight: 800;
  }
  .component-title-row p {
    color: var(--sub);
    font-size: 14px;
    margin-top: 4px;
  }

  /* Component preview wrapper */
  .preview-wrapper {
    background: var(--bg);
    border: 1px dashed var(--border-bright);
    border-radius: 14px;
    padding: 24px;
    margin-bottom: 32px;
  }
  .preview-label {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--dim);
    font-weight: 700;
    margin-bottom: 14px;
  }

  /* Shared card style */
  .fg-card {
    background: var(--surface);
    border-radius: 12px;
    padding: 18px 20px;
    border: 1px solid var(--border);
    margin-bottom: 4px;
    box-shadow: var(--shadow-card);
  }

  .fg-tag {
    display: inline-block;
    background: rgba(147, 51, 234, 0.12);
    color: var(--accent-purple);
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.07em;
    padding: 3px 8px;
    border-radius: 4px;
    border: 1px solid rgba(147, 51, 234, 0.25);
    text-transform: uppercase;
  }

  .fg-tag-green {
    display: inline-block;
    background: rgba(52, 199, 123, 0.15);
    color: var(--green);
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.07em;
    padding: 3px 8px;
    border-radius: 4px;
    border: 1px solid rgba(52, 199, 123, 0.25);
    text-transform: uppercase;
  }

  /* Code block snippet box */
  .code-section {
    background: #0d0d14;
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 12px;
    overflow: hidden;
    margin-top: 24px;
  }
  .code-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 16px;
    background: rgba(255, 255, 255, 0.03);
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    font-family: var(--font-mono);
    font-size: 12px;
    color: #7777aa;
  }
  .code-header button {
    background: rgba(255, 255, 255, 0.08);
    border: none;
    color: #F8FAFC;
    padding: 4px 10px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
  }
  .code-header button:hover { background: var(--accent-purple); }
  pre.code-content {
    padding: 16px;
    font-family: var(--font-mono);
    font-size: 12.5px;
    line-height: 1.7;
    color: #a8a8d8;
    overflow-x: auto;
    white-space: pre-wrap;
  }
`;

const themeScript = `
  <script>
    function toggleTheme() {
      const isLight = document.body.classList.toggle('light-mode');
      localStorage.setItem('focusgram_theme', isLight ? 'light' : 'dark');
      document.getElementById('theme-toggle-btn').innerText = isLight ? '🌙 Dark Mode' : '☀️ Light Mode';
    }
    if (localStorage.getItem('focusgram_theme') === 'light') {
      document.body.classList.add('light-mode');
    }
    function copyCode(btnId, codeId) {
      const text = document.getElementById(codeId).innerText;
      navigator.clipboard.writeText(text).then(() => {
        const btn = document.getElementById(btnId);
        btn.innerText = 'Copied!';
        setTimeout(() => { btn.innerText = 'Copy Code'; }, 2000);
      });
    }
  </script>
`;

function wrapHTML({ title, subtitle, filename, category, previewHTML, codeSnippet, schemaJSON }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} | FocusGram Article Blocks</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&family=Outfit:wght@400;500;600;700&family=Syne:wght@700;800&display=swap" rel="stylesheet">
  <style>
    ${commonCSS}
  </style>
</head>
<body>
  <div class="page-container">
    <div class="viewer-nav">
      <a href="index.html">← All Article Components</a>
      <button id="theme-toggle-btn" class="theme-btn" onclick="toggleTheme()">☀️ Light Mode</button>
    </div>

    <div class="component-title-row">
      <div style="display: flex; gap: 8px; margin-bottom: 8px;">
        <span class="fg-tag">${category}</span>
        <span class="fg-tag-green">STANDALONE HTML</span>
      </div>
      <h1>${title}</h1>
      <p>${subtitle}</p>
    </div>

    <div class="preview-label">Live Component Preview</div>
    <div class="preview-wrapper">
      ${previewHTML}
    </div>

    <div class="code-section">
      <div class="code-header">
        <span>${filename} (Semantic HTML & Inline Tokens)</span>
        <button id="btn-copy-html" onclick="copyCode('btn-copy-html', 'code-html')">Copy HTML</button>
      </div>
      <pre class="code-content" id="code-html">${escapeHTML(previewHTML.trim())}</pre>
    </div>

    ${schemaJSON ? `
    <div class="code-section" style="margin-top: 18px;">
      <div class="code-header">
        <span>content_blocks JSON Schema</span>
        <button id="btn-copy-json" onclick="copyCode('btn-copy-json', 'code-json')">Copy JSON</button>
      </div>
      <pre class="code-content" id="code-json">${escapeHTML(JSON.stringify(schemaJSON, null, 2))}</pre>
    </div>
    ` : ''}
  </div>

  ${themeScript}
</body>
</html>`;
}

function escapeHTML(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// -------------------------------------------------------------
// Component Definitions (32 Components)
// -------------------------------------------------------------
const components = [
  // 1. Hero Block
  {
    filename: 'hero-block.html',
    title: 'HeroBlock',
    category: 'Header & Structural',
    subtitle: 'High-impact article hero with cover banner, category badge, title, subtitle, and primary/secondary CTAs.',
    previewHTML: `
<div class="fg-card" style="padding: 0; overflow: hidden;">
  <div style="width: 100%; aspect-ratio: 16/6; overflow: hidden; border-radius: 12px 12px 0 0;">
    <img
      src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80"
      alt="Hero banner"
      loading="eager"
      style="width: 100%; height: 100%; object-fit: cover; display: block;"
    />
  </div>
  <div style="padding: 28px 24px;">
    <div style="display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 12px;">
      <span class="fg-tag" style="background: var(--accent-purple); color: #fff; border: none;">SYSTEM DESIGN</span>
      <span class="fg-tag" style="background: var(--s2); color: var(--text); border: 1px solid var(--border);">ARCHITECTURE</span>
      <span class="fg-tag" style="background: var(--s2); color: var(--text); border: 1px solid var(--border);">DISTRIBUTED SYSTEMS</span>
    </div>
    <h1 style="font-family: var(--font-display); font-size: clamp(24px, 4vw, 38px); font-weight: 800; line-height: 1.1; margin-bottom: 12px; color: var(--text);">
      Building Real-Time Distributed Search at Enterprise Scale
    </h1>
    <p style="color: var(--sub); font-size: 15px; line-height: 1.7; margin-bottom: 20px; max-width: 600px;">
      A comprehensive breakdown of inverted indices, sharding topologies, read replicas, and distributed caching in production.
    </p>
    <div style="display: flex; gap: 10px; flex-wrap: wrap;">
      <a href="#start" style="text-decoration: none;">
        <button style="background: var(--accent-purple); color: #fff; border: none; border-radius: 9px; padding: 10px 22px; font-weight: 700; font-size: 13px; cursor: pointer; font-family: var(--font-body);">
          Read Architecture
        </button>
      </a>
      <button type="button" style="background: transparent; color: var(--text); border: 1.5px solid var(--border); border-radius: 9px; padding: 10px 22px; font-weight: 600; font-size: 13px; cursor: pointer; font-family: var(--font-body);">
        Share Article
      </button>
    </div>
  </div>
</div>
    `,
    schemaJSON: {
      type: "hero",
      data: {
        title: "Building Real-Time Distributed Search at Enterprise Scale",
        subtitle: "A comprehensive breakdown of inverted indices, sharding topologies, read replicas, and distributed caching in production.",
        category: "SYSTEM DESIGN",
        tags: ["ARCHITECTURE", "DISTRIBUTED SYSTEMS"],
        backgroundImageUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80",
        ctaPrimary: "Read Architecture",
        ctaPrimaryUrl: "#start",
        ctaSecondary: "Share"
      }
    }
  },

  // 2. Section Title Block
  {
    filename: 'section-title-block.html',
    title: 'SectionTitleBlock',
    category: 'Header & Structural',
    subtitle: 'Section header with Syne display typography and secondary descriptive subtext.',
    previewHTML: `
<div style="padding: 8px 4px; margin-bottom: 4px;">
  <h2 style="font-family: var(--font-display); font-size: clamp(20px, 3vw, 28px); font-weight: 800; color: var(--text); margin-bottom: 4px;">
    1. Cluster Topology & Ingestion Pipeline
  </h2>
  <p style="color: var(--sub); font-size: 14px;">
    How documents are routed through Kafka queues and written into primary shard partitions.
  </p>
</div>
    `,
    schemaJSON: {
      type: "section_title",
      data: {
        heading: "1. Cluster Topology & Ingestion Pipeline",
        subtitle: "How documents are routed through Kafka queues and written into primary shard partitions."
      }
    }
  },

  // 3. Rich Text Block
  {
    filename: 'rich-text-block.html',
    title: 'RichTextBlock',
    category: 'Editorial & Text',
    subtitle: 'Editorial body block rendering long-form text, styled paragraphs, and formatted inline code.',
    previewHTML: `
<div class="fg-card" style="line-height: 1.8; font-size: 15px; color: var(--sub);">
  <p style="margin-bottom: 14px;">
    Modern search engines rely on an <strong style="color: var(--text);">inverted index</strong> data structure, which maps words to their document locations. Rather than scanning thousands of documents sequentially, queries achieve sub-50ms execution times through pre-computed term tokenization.
  </p>
  <p>
    When scaling horizontally, each shard acts as an independent index instance. By pairing primary write nodes with asynchronous read replicas across availability zones, systems maintain resilience against localized hardware failures.
  </p>
</div>
    `,
    schemaJSON: {
      type: "rich_text",
      data: {
        content: "Modern search engines rely on an inverted index data structure, which maps words to their document locations..."
      }
    }
  },

  // 4. Callout Block
  {
    filename: 'callout-block.html',
    title: 'CalloutBlock',
    category: 'Editorial & Text',
    subtitle: 'Accent-bordered alert container for tips, performance notices, or architectural warnings.',
    previewHTML: `
<div class="fg-card" style="border-left: 3px solid var(--accent-purple); background: rgba(147, 51, 234, 0.08); display: flex; gap: 14px; align-items: flex-start;">
  <span style="font-size: 22px; line-height: 1;">⚡</span>
  <div>
    <div style="font-weight: 700; font-size: 13px; color: var(--accent-purple); margin-bottom: 4px;">
      PRODUCTION TIP: ZERO SHARD OVERALLOCATION
    </div>
    <div style="font-size: 13px; color: var(--sub); line-height: 1.65;">
      Aim for shard sizes between 10GB and 50GB. Having too many small shards wastes heap memory on cluster metadata, leading to high garbage collection pauses.
    </div>
  </div>
</div>
    `,
    schemaJSON: {
      type: "callout",
      data: {
        icon: "⚡",
        title: "PRODUCTION TIP: ZERO SHARD OVERALLOCATION",
        body: "Aim for shard sizes between 10GB and 50GB. Having too many small shards wastes heap memory on cluster metadata."
      }
    }
  },

  // 5. Divider Block
  {
    filename: 'divider-block.html',
    title: 'DividerBlock',
    category: 'Header & Structural',
    subtitle: 'Clean 1px horizontal visual divider respecting theme borders.',
    previewHTML: `
<div style="height: 1px; background: var(--border); margin: 24px 0;"></div>
    `,
    schemaJSON: {
      type: "divider"
    }
  },

  // 6. Image Block
  {
    filename: 'image-block.html',
    title: 'ImageBlock',
    category: 'Editorial & Media',
    subtitle: 'Responsive image card with aspect-ratio preservation, lazy loading, and uppercase caption badge.',
    previewHTML: `
<div class="fg-card" style="padding: 0; overflow: hidden;">
  <img
    src="https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80"
    alt="Server cluster rack"
    loading="lazy"
    style="width: 100%; display: block; aspect-ratio: 16/7; object-fit: cover;"
  />
  <div style="padding: 8px 16px; font-size: 11px; color: var(--sub); font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase;">
    FIG 1.2 — THREE-TIER SEARCH NODE REPLICATION TOPOLOGY
  </div>
</div>
    `,
    schemaJSON: {
      type: "image_block",
      data: {
        url: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=1200&q=80",
        caption: "FIG 1.2 — THREE-TIER SEARCH NODE REPLICATION TOPOLOGY",
        aspectRatio: "16/7"
      }
    }
  },

  // 7. Code Block
  {
    filename: 'code-block.html',
    title: 'CodeBlock',
    category: 'Developer & Code',
    subtitle: 'Terminal code container with macOS window controls, monospace font, syntax highlighting, and filename pill.',
    previewHTML: `
<div style="border-radius: 12px; background: #0d0d14; overflow: hidden; border: 1px solid rgba(255,255,255,0.08); box-shadow: var(--shadow-card);">
  <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 16px; border-bottom: 1px solid rgba(255,255,255,0.06); background: rgba(255,255,255,0.02);">
    <span style="font-size: 11px; color: #7777aa; font-family: var(--font-mono); letter-spacing: 0.04em;">
      searchIndex.ts
    </span>
    <div style="display: flex; gap: 6px;">
      <div style="width: 9px; height: 9px; border-radius: 50%; background: #ff5f57;"></div>
      <div style="width: 9px; height: 9px; border-radius: 50%; background: #febc2e;"></div>
      <div style="width: 9px; height: 9px; border-radius: 50%; background: #28c840;"></div>
    </div>
  </div>
  <pre style="padding: 16px; font-size: 12.5px; color: #a8a8d8; font-family: var(--font-mono); overflow-x: auto; line-height: 1.75; white-space: pre-wrap; margin: 0;"><span style="color: #c792ea;">export async function</span> <span style="color: #82aaff;">queryCluster</span>(index: <span style="color: #ffcb6b;">string</span>, term: <span style="color: #ffcb6b;">string</span>) {
  <span style="color: #c792ea;">const</span> client = <span style="color: #89ddff;">new</span> <span style="color: #ffcb6b;">SearchClient</span>({ node: process.env.CLUSTER_URL });
  <span style="color: #c792ea;">return await</span> client.search({
    index,
    query: { multi_match: { query: term, fields: [<span style="color: #c3e88d;">"title^3"</span>, <span style="color: #c3e88d;">"content"</span>] } }
  });
}</pre>
</div>
    `,
    schemaJSON: {
      type: "code_block",
      data: {
        filename: "searchIndex.ts",
        code: "export async function queryCluster(index: string, term: string) {\n  const client = new SearchClient({ node: process.env.CLUSTER_URL });\n  return await client.search({\n    index,\n    query: { multi_match: { query: term, fields: [\"title^3\", \"content\"] } }\n  });\n}"
      }
    }
  },

  // 8. Video Embed Block
  {
    filename: 'video-embed-block.html',
    title: 'VideoEmbedBlock',
    category: 'Editorial & Media',
    subtitle: 'Responsive 16:9 iframe video wrapper for YouTube, Vimeo, or Loom guides.',
    previewHTML: `
<div class="fg-card" style="padding: 0; overflow: hidden;">
  <iframe
    src="https://www.youtube.com/embed/dQw4w9WgXcQ"
    title="Video Walkthrough"
    style="width: 100%; aspect-ratio: 16/9; border: none; display: block;"
    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
    allowfullscreen
  ></iframe>
</div>
    `,
    schemaJSON: {
      type: "video_embed",
      data: {
        url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        title: "Video Walkthrough"
      }
    }
  },

  // 9. PDF Viewer Block
  {
    filename: 'pdf-viewer-block.html',
    title: 'PDFViewerBlock',
    category: 'Pedagogy & Documents',
    subtitle: 'Embedded document viewer card with metadata grid, preview frame, and download action.',
    previewHTML: `
<div class="fg-card">
  <div style="display: flex; gap: 6px; margin-bottom: 12px;">
    <span class="fg-tag">DOCUMENT</span>
    <span class="fg-tag-green">VERIFIED</span>
  </div>
  <h3 style="font-family: var(--font-display); font-size: 20px; font-weight: 800; margin-bottom: 12px; color: var(--text);">
    Distributed Search Architecture Whitepaper
  </h3>
  <div style="display: flex; gap: 24px; margin-bottom: 16px;">
    <div>
      <div style="font-size: 9px; color: var(--dim); font-weight: 700; letter-spacing: 0.07em; margin-bottom: 2px;">SIZE</div>
      <div style="font-weight: 700; font-size: 14px; color: var(--text);">4.2 MB</div>
    </div>
    <div>
      <div style="font-size: 9px; color: var(--dim); font-weight: 700; letter-spacing: 0.07em; margin-bottom: 2px;">PAGES</div>
      <div style="font-weight: 700; font-size: 14px; color: var(--text);">38</div>
    </div>
    <div>
      <div style="font-size: 9px; color: var(--dim); font-weight: 700; letter-spacing: 0.07em; margin-bottom: 2px;">SUBJECT</div>
      <div style="font-weight: 700; font-size: 14px; color: var(--text);">Engineering</div>
    </div>
  </div>
  <div style="height: 80px; background: var(--s2); border-radius: 8px; display: flex; align-items: center; justify-content: center; color: var(--dim); font-size: 12px; margin-bottom: 12px; border: 1px solid var(--border);">
    📄 PDF Preview Ready
  </div>
  <a href="#download" style="text-decoration: none;">
    <button style="width: 100%; background: var(--accent-purple); border: none; border-radius: 9px; padding: 12px; color: #fff; font-weight: 700; font-size: 13px; cursor: pointer; font-family: var(--font-body);">
      ⬇ Download PDF (4.2 MB)
    </button>
  </a>
</div>
    `,
    schemaJSON: {
      type: "pdf_viewer",
      data: {
        title: "Distributed Search Architecture Whitepaper",
        size: "4.2 MB",
        pages: "38",
        subject: "Engineering",
        url: "#download"
      }
    }
  },

  // 10. Curriculum Block
  {
    filename: 'curriculum-block.html',
    title: 'CurriculumBlock',
    category: 'Pedagogy & Education',
    subtitle: 'Structured curriculum sequence with active/locked step badges, weekly schedules, and topic pills.',
    previewHTML: `
<div style="display: flex; flexDirection: column; gap: 10px;">
  <!-- Module 1: Active -->
  <div class="fg-card" style="display: flex; gap: 14px;">
    <div style="width: 28px; height: 28px; border-radius: 50%; background: var(--accent-purple); border: 2px solid var(--accent-purple); display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px; font-size: 11px; color: #fff;">
      ⚡
    </div>
    <div style="flex: 1;">
      <div style="font-size: 9px; color: var(--accent-purple); font-weight: 700; letter-spacing: 0.06em; margin-bottom: 3px;">
        WEEK 01
      </div>
      <div style="font-weight: 700; font-size: 14px; margin-bottom: 4px; color: var(--text);">Inverted Index Fundamentals</div>
      <div style="font-size: 12px; color: var(--sub); line-height: 1.6; margin-bottom: 8px;">
        Tokenization, stopword filtering, stemming algorithms, and building memory-mapped dictionary files.
      </div>
      <div style="display: flex; gap: 5px; flex-wrap: wrap;">
        <span class="fg-tag">ALGORITHMS</span>
        <span class="fg-tag">DATA STRUCTURES</span>
      </div>
    </div>
  </div>

  <!-- Module 2: Locked -->
  <div class="fg-card" style="display: flex; gap: 14px;">
    <div style="width: 28px; height: 28px; border-radius: 50%; background: var(--s2); border: 2px solid var(--border); display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 2px; font-size: 11px; color: var(--dim);">
      🔒
    </div>
    <div style="flex: 1;">
      <div style="font-size: 9px; color: var(--dim); font-weight: 700; letter-spacing: 0.06em; margin-bottom: 3px;">
        WEEK 02
      </div>
      <div style="font-weight: 700; font-size: 14px; margin-bottom: 4px; color: var(--text);">Sharding & Raft Consensus</div>
      <div style="font-size: 12px; color: var(--sub); line-height: 1.6; margin-bottom: 8px;">
        Leader election, write-ahead logging (WAL), quorum checks, and cluster rebalancing.
      </div>
      <div style="display: flex; gap: 5px; flex-wrap: wrap;">
        <span class="fg-tag">CONSENSUS</span>
        <span class="fg-tag">RAFT</span>
      </div>
    </div>
  </div>
</div>
    `,
    schemaJSON: {
      type: "curriculum",
      data: {
        modules: [
          { week: "WEEK 01", title: "Inverted Index Fundamentals", desc: "Tokenization, stopword filtering, stemming algorithms...", tags: ["ALGORITHMS", "DATA STRUCTURES"] },
          { week: "WEEK 02", title: "Sharding & Raft Consensus", desc: "Leader election, write-ahead logging (WAL)...", tags: ["CONSENSUS", "RAFT"] }
        ]
      }
    }
  },

  // 11. Prerequisites Block
  {
    filename: 'prerequisites-block.html',
    title: 'PrerequisitesBlock',
    category: 'Pedagogy & Education',
    subtitle: 'Checklist box displaying course requirements, skill requirements, and completion pills.',
    previewHTML: `
<div class="fg-card">
  <h3 style="font-family: var(--font-display); font-size: 17px; font-weight: 800; margin-bottom: 12px; color: var(--text);">
    Prerequisites
  </h3>
  <div style="display: flex; flex-direction: column; gap: 8px;">
    <div style="display: flex; align-items: center; gap: 12px; background: var(--s2); border-radius: 9px; padding: 10px 13px; border: 1px solid var(--border);">
      <div style="width: 20px; height: 20px; border-radius: 50%; background: var(--accent-purple); display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
        <span style="font-size: 10px; color: #fff;">✓</span>
      </div>
      <span style="font-size: 13px; color: var(--text); flex: 1;">Proficiency in TypeScript or Go</span>
      <span class="fg-tag-green">REQUIRED</span>
    </div>
    <div style="display: flex; align-items: center; gap: 12px; background: var(--s2); border-radius: 9px; padding: 10px 13px; border: 1px solid var(--border);">
      <div style="width: 20px; height: 20px; border-radius: 50%; background: var(--accent-purple); display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
        <span style="font-size: 10px; color: #fff;">✓</span>
      </div>
      <span style="font-size: 13px; color: var(--text); flex: 1;">Basic understanding of B-Trees & HashMaps</span>
      <span class="fg-tag-green">RECOMMENDED</span>
    </div>
  </div>
</div>
    `,
    schemaJSON: {
      type: "prerequisites",
      data: {
        items: [
          { text: "Proficiency in TypeScript or Go", badge: "REQUIRED" },
          { text: "Basic understanding of B-Trees & HashMaps", badge: "RECOMMENDED" }
        ]
      }
    }
  },

  // 12. Skills Grid Block
  {
    filename: 'skills-grid-block.html',
    title: 'SkillsGridBlock',
    category: 'Pedagogy & Education',
    subtitle: 'Responsive card grid showcasing competencies, learning outcomes, and technical skills.',
    previewHTML: `
<div class="fg-card">
  <h3 style="font-family: var(--font-display); font-size: 17px; font-weight: 800; margin-bottom: 4px; color: var(--text);">
    Core Competencies Acquired
  </h3>
  <p style="font-size: 12px; color: var(--sub); margin-bottom: 14px;">Mastery benchmarks verified upon course completion</p>
  <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 10px;">
    <div style="background: var(--s2); border-radius: 10px; padding: 14px 12px; border: 1px solid var(--border);">
      <div style="width: 34px; height: 34px; border-radius: 9px; background: rgba(147, 51, 234, 0.12); border: 1px solid rgba(147, 51, 234, 0.25); display: flex; align-items: center; justify-content: center; font-size: 16px; margin-bottom: 8px;">
        🔍
      </div>
      <div style="font-weight: 700; font-size: 13px; margin-bottom: 3px; color: var(--text);">Elasticsearch / OpenSearch</div>
      <div style="font-size: 11px; color: var(--sub);">Cluster tuning & mapping</div>
    </div>
    <div style="background: var(--s2); border-radius: 10px; padding: 14px 12px; border: 1px solid var(--border);">
      <div style="width: 34px; height: 34px; border-radius: 9px; background: rgba(147, 51, 234, 0.12); border: 1px solid rgba(147, 51, 234, 0.25); display: flex; align-items: center; justify-content: center; font-size: 16px; margin-bottom: 8px;">
        ⚡
      </div>
      <div style="font-weight: 700; font-size: 13px; margin-bottom: 3px; color: var(--text);">Query Optimization</div>
      <div style="font-size: 11px; color: var(--sub);">BM25 scoring & boosting</div>
    </div>
    <div style="background: var(--s2); border-radius: 10px; padding: 14px 12px; border: 1px solid var(--border);">
      <div style="width: 34px; height: 34px; border-radius: 9px; background: rgba(147, 51, 234, 0.12); border: 1px solid rgba(147, 51, 234, 0.25); display: flex; align-items: center; justify-content: center; font-size: 16px; margin-bottom: 8px;">
        🛡️
      </div>
      <div style="font-weight: 700; font-size: 13px; margin-bottom: 3px; color: var(--text);">High Availability</div>
      <div style="font-weight: 400; font-size: 11px; color: var(--sub);">Split-brain mitigation</div>
    </div>
  </div>
</div>
    `,
    schemaJSON: {
      type: "skills_grid",
      data: {
        heading: "Core Competencies Acquired",
        subtitle: "Mastery benchmarks verified upon course completion",
        skills: [
          { icon: "🔍", name: "Elasticsearch / OpenSearch", desc: "Cluster tuning & mapping" },
          { icon: "⚡", name: "Query Optimization", desc: "BM25 scoring & boosting" },
          { icon: "🛡️", name: "High Availability", desc: "Split-brain mitigation" }
        ]
      }
    }
  },

  // 13. Roadmap Block
  {
    filename: 'roadmap-block.html',
    title: 'RoadmapBlock',
    category: 'Pedagogy & Education',
    subtitle: 'Chronological progression milestones with step counters, timeline icons, and descriptions.',
    previewHTML: `
<div class="fg-card">
  <div style="font-size: 10px; color: var(--dim); font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 14px;">
    IMPLEMENTATION ROADMAP
  </div>
  <div style="display: flex; gap: 14px; padding: 12px 0; border-bottom: 1px solid var(--border);">
    <div style="width: 34px; height: 34px; border-radius: 50%; background: rgba(147, 51, 234, 0.12); border: 1.5px solid var(--accent-purple); display: flex; align-items: center; justify-content: center; flex-shrink: 0; font-family: var(--font-mono); font-weight: 700; font-size: 11px; color: var(--accent-purple);">
      01
    </div>
    <div style="flex: 1;">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div style="font-weight: 700; font-size: 14px; margin-bottom: 3px; color: var(--text);">Schema Modeling & Index Design</div>
        <span style="font-size: 16px; color: var(--dim);">📐</span>
      </div>
      <div style="font-size: 12px; color: var(--sub);">Define mappings, analyzers, n-gram filters, and routing keys.</div>
    </div>
  </div>
  <div style="display: flex; gap: 14px; padding: 12px 0;">
    <div style="width: 34px; height: 34px; border-radius: 50%; background: rgba(147, 51, 234, 0.12); border: 1.5px solid var(--accent-purple); display: flex; align-items: center; justify-content: center; flex-shrink: 0; font-family: var(--font-mono); font-weight: 700; font-size: 11px; color: var(--accent-purple);">
      02
    </div>
    <div style="flex: 1;">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div style="font-weight: 700; font-size: 14px; margin-bottom: 3px; color: var(--text);">Dual-Write & Zero-Downtime Reindex</div>
        <span style="font-size: 16px; color: var(--dim);">🚀</span>
      </div>
      <div style="font-size: 12px; color: var(--sub);">Run shadow ingestion against the new index and verify consistency.</div>
    </div>
  </div>
</div>
    `,
    schemaJSON: {
      type: "roadmap",
      data: {
        heading: "IMPLEMENTATION ROADMAP",
        steps: [
          { num: "01", title: "Schema Modeling & Index Design", icon: "📐", desc: "Define mappings, analyzers, n-gram filters, and routing keys." },
          { num: "02", title: "Dual-Write & Zero-Downtime Reindex", icon: "🚀", desc: "Run shadow ingestion against the new index and verify consistency." }
        ]
      }
    }
  },

  // 14. Comparison Block
  {
    filename: 'comparison-block.html',
    title: 'ComparisonBlock',
    category: 'Editorial & Text',
    subtitle: 'Side-by-side technology or plan matrix comparing pricing, feature lists, and use cases.',
    previewHTML: `
<div class="fg-card">
  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 14px;">
    <div style="background: var(--s2); border-radius: 10px; padding: 14px; text-align: center; border: 1px solid var(--border);">
      <div style="font-weight: 800; font-size: 15px; font-family: var(--font-display); color: var(--text);">Elasticsearch</div>
      <div style="font-size: 9px; color: var(--accent-purple); font-weight: 700; letter-spacing: 0.08em; margin-top: 3px;">DISTRIBUTED SEARCH</div>
    </div>
    <div style="background: var(--s2); border-radius: 10px; padding: 14px; text-align: center; border: 1px solid var(--border);">
      <div style="font-weight: 800; font-size: 15px; font-family: var(--font-display); color: var(--text);">PostgreSQL pg_trgm</div>
      <div style="font-size: 9px; color: var(--accent-purple); font-weight: 700; letter-spacing: 0.08em; margin-top: 3px;">RELATIONAL SEARCH</div>
    </div>
  </div>
  <div style="border-top: 1px solid var(--border); padding: 10px 0;">
    <div style="font-size: 9px; color: var(--dim); font-weight: 700; letter-spacing: 0.07em; margin-bottom: 8px; text-align: center;">FEATURES</div>
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 12px; color: var(--sub);">
      <div>
        <div style="display: flex; gap: 6px; margin-bottom: 4px;"><span style="color: var(--accent-purple);">✓</span> Sub-50ms fuzzy text search</div>
        <div style="display: flex; gap: 6px; margin-bottom: 4px;"><span style="color: var(--accent-purple);">✓</span> Sharded auto-rebalancing</div>
      </div>
      <div>
        <div style="display: flex; gap: 6px; margin-bottom: 4px;"><span style="color: var(--green);">⚡</span> Native ACID transactions</div>
        <div style="display: flex; gap: 6px; margin-bottom: 4px;"><span style="color: var(--green);">⚡</span> Zero external sync daemon</div>
      </div>
    </div>
  </div>
</div>
    `,
    schemaJSON: {
      type: "comparison",
      data: {
        left: { name: "Elasticsearch", type: "DISTRIBUTED SEARCH", features: ["Sub-50ms fuzzy text search", "Sharded auto-rebalancing"] },
        right: { name: "PostgreSQL pg_trgm", type: "RELATIONAL SEARCH", features: ["Native ACID transactions", "Zero external sync daemon"] }
      }
    }
  },

  // 15. Resource List Block
  {
    filename: 'resource-list-block.html',
    title: 'ResourceListBlock',
    category: 'Pedagogy & Documents',
    subtitle: 'Curated list of external resources, repositories, and documentation attachments.',
    previewHTML: `
<div style="display: flex; flex-direction: column; gap: 10px;">
  <div class="fg-card" style="display: flex; gap: 14px; align-items: center;">
    <img
      src="https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=120&q=80"
      alt="Resource thumbnail"
      loading="lazy"
      style="width: 52px; height: 52px; border-radius: 8px; object-fit: cover; flex-shrink: 0;"
    />
    <div style="flex: 1;">
      <div style="font-weight: 700; font-size: 14px; margin-bottom: 3px; color: var(--text);">Elasticsearch Index Tuning Cheat Sheet</div>
      <div style="font-size: 12px; color: var(--sub); margin-bottom: 6px;">Production-tested JVM heap settings and shard sizing ratios.</div>
      <span class="fg-tag">GUIDE</span>
    </div>
    <a href="#link" style="font-size: 12px; color: var(--accent-purple); font-weight: 700; white-space: nowrap; text-decoration: none;">
      Visit ↗
    </a>
  </div>
</div>
    `,
    schemaJSON: {
      type: "resource_list",
      data: {
        items: [
          { name: "Elasticsearch Index Tuning Cheat Sheet", desc: "Production-tested JVM heap settings...", tag: "GUIDE", url: "#link", imageUrl: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=120&q=80" }
        ]
      }
    }
  },

  // 16. Stats Row Block
  {
    filename: 'stats-row-block.html',
    title: 'StatsRowBlock',
    category: 'Header & Structural',
    subtitle: 'High-density metric summary displaying key performance indicators, reading times, or user counters.',
    previewHTML: `
<div class="fg-card" style="padding: 16px 14px;">
  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; align-items: stretch;">
    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 12px 8px; border-radius: 10px; background: var(--s2); border: 1px solid var(--border);">
      <span style="font-size: 16px; color: var(--accent-purple); margin-bottom: 4px;">⏱</span>
      <div style="font-family: var(--font-display); font-size: clamp(14px, 3.5vw, 18px); font-weight: 800; color: var(--text); margin-bottom: 3px;">12 MIN</div>
      <div style="font-size: 10px; color: var(--sub); font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase;">READ TIME</div>
    </div>
    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 12px 8px; border-radius: 10px; background: var(--s2); border: 1px solid var(--border);">
      <span style="font-size: 16px; color: var(--accent-purple); margin-bottom: 4px;">👥</span>
      <div style="font-family: var(--font-display); font-size: clamp(14px, 3.5vw, 18px); font-weight: 800; color: var(--text); margin-bottom: 3px;">2,840</div>
      <div style="font-size: 10px; color: var(--sub); font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase;">READERS</div>
    </div>
    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; padding: 12px 8px; border-radius: 10px; background: var(--s2); border: 1px solid var(--border);">
      <span style="font-size: 16px; color: var(--accent-purple); margin-bottom: 4px;">⭐</span>
      <div style="font-family: var(--font-display); font-size: clamp(14px, 3.5vw, 18px); font-weight: 800; color: var(--text); margin-bottom: 3px;">4.9 / 5.0</div>
      <div style="font-size: 10px; color: var(--sub); font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase;">RATING</div>
    </div>
  </div>
</div>
    `,
    schemaJSON: {
      type: "stats_row",
      data: {
        stats: [
          { icon: "⏱", value: "12 MIN", label: "READ TIME" },
          { icon: "👥", value: "2,840", label: "READERS" },
          { icon: "⭐", value: "4.9 / 5.0", label: "RATING" }
        ]
      }
    }
  },

  // 17. Course Logistics Block
  {
    filename: 'course-logistics-block.html',
    title: 'CourseLogisticsBlock',
    category: 'Pedagogy & Education',
    subtitle: 'Key-value logistics table detailing duration, prerequisites, access format, and tuition fees.',
    previewHTML: `
<div class="fg-card">
  <div style="font-size: 10px; color: var(--sub); font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; margin-bottom: 12px;">
    Course Logistics
  </div>
  <div style="display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--border);">
    <span style="font-size: 13px; color: var(--sub); font-weight: 600;">Format</span>
    <span style="font-size: 14px; font-weight: 700; color: var(--text);">Self-Paced Workshop</span>
  </div>
  <div style="display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--border);">
    <span style="font-size: 13px; color: var(--sub); font-weight: 600;">Duration</span>
    <span style="font-size: 14px; font-weight: 700; color: var(--text);">6 Modules (18 Hours)</span>
  </div>
  <div style="display: flex; justify-content: space-between; padding: 10px 0;">
    <span style="font-size: 13px; color: var(--sub); font-weight: 600;">Access Fee</span>
    <span style="font-size: 14px; font-weight: 700; color: var(--green);">Free (Open Source)</span>
  </div>
</div>
    `,
    schemaJSON: {
      type: "course_logistics",
      data: {
        rows: [
          { label: "Format", value: "Self-Paced Workshop" },
          { label: "Duration", value: "6 Modules (18 Hours)" },
          { label: "Access Fee", value: "Free (Open Source)" }
        ]
      }
    }
  },

  // 18. Instructor Block
  {
    filename: 'instructor-block.html',
    title: 'InstructorBlock',
    category: 'Pedagogy & Education',
    subtitle: 'Instructor profile box featuring credentials, bio, and student impact metrics.',
    previewHTML: `
<div class="fg-card">
  <div style="display: flex; gap: 14px; margin-bottom: 12px; align-items: center;">
    <img
      src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80"
      alt="Instructor avatar"
      loading="lazy"
      style="width: 52px; height: 52px; border-radius: 50%; object-fit: cover; flex-shrink: 0;"
    />
    <div>
      <div style="font-family: var(--font-display); font-weight: 800; font-size: 16px; margin-bottom: 3px; color: var(--text);">
        Elena Rostova
      </div>
      <div style="font-size: 12px; color: var(--accent-purple); font-weight: 600;">Principal Distributed Systems Architect</div>
    </div>
  </div>
  <p style="font-size: 13px; color: var(--sub); line-height: 1.7; margin-bottom: 14px;">
    Ex-Google Staff Engineer specializing in high-throughput streaming systems, consensus protocols, and low-latency search infrastructure.
  </p>
  <div style="display: flex; gap: 24px;">
    <div>
      <div style="font-family: var(--font-display); font-weight: 800; font-size: 18px; color: var(--text);">42K+</div>
      <div style="font-size: 10px; color: var(--sub); text-transform: uppercase; letter-spacing: 0.06em;">STUDENTS</div>
    </div>
    <div>
      <div style="font-family: var(--font-display); font-weight: 800; font-size: 18px; color: var(--text);">4.95</div>
      <div style="font-size: 10px; color: var(--sub); text-transform: uppercase; letter-spacing: 0.06em;">AVG RATING</div>
    </div>
  </div>
</div>
    `,
    schemaJSON: {
      type: "instructor",
      data: {
        name: "Elena Rostova",
        role: "Principal Distributed Systems Architect",
        avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&q=80",
        bio: "Ex-Google Staff Engineer specializing in high-throughput streaming systems...",
        stats: [
          { value: "42K+", label: "STUDENTS" },
          { value: "4.95", label: "AVG RATING" }
        ]
      }
    }
  },

  // 19. Author Card Block
  {
    filename: 'author-card-block.html',
    title: 'AuthorCardBlock',
    category: 'Community & Social',
    subtitle: 'Centered author badge with direct Follow / Message actions.',
    previewHTML: `
<div class="fg-card" style="text-align: center; padding: 22px;">
  <div style="font-size: 9px; color: var(--accent-purple); font-weight: 700; letter-spacing: 0.1em; margin-bottom: 12px;">
    FEATURED CONTRIBUTOR
  </div>
  <img
    src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80"
    alt="Author avatar"
    loading="lazy"
    style="width: 54px; height: 54px; border-radius: 50%; object-fit: cover; margin: 0 auto 12px; display: block;"
  />
  <div style="font-family: var(--font-display); font-weight: 800; font-size: 16px; margin-bottom: 4px; color: var(--text);">
    Karan Mehta
  </div>
  <div style="font-size: 12px; color: var(--sub); margin-bottom: 14px;">Lead Platform Engineer @ Toppers Academy</div>
  <div style="display: flex; gap: 8px; justify-content: center;">
    <button style="font-size: 11px; font-weight: 700; padding: 6px 14px; border-radius: 7px; border: 1.5px solid var(--accent-purple); background: var(--accent-purple); color: #fff; cursor: pointer; font-family: var(--font-body);">
      Follow
    </button>
    <button style="font-size: 11px; font-weight: 700; padding: 6px 14px; border-radius: 7px; border: 1.5px solid var(--border); background: transparent; color: var(--text); cursor: pointer; font-family: var(--font-body);">
      Profile
    </button>
  </div>
</div>
    `,
    schemaJSON: {
      type: "author_card",
      data: {
        badge: "FEATURED CONTRIBUTOR",
        name: "Karan Mehta",
        role: "Lead Platform Engineer @ Toppers Academy",
        avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&q=80",
        actions: ["Follow", "Profile"]
      }
    }
  },

  // 20. Discussion Block
  {
    filename: 'discussion-block.html',
    title: 'DiscussionBlock',
    category: 'Community & Social',
    subtitle: 'Threaded comment stream with user avatars, timestamps, upvotes, and reply triggers.',
    previewHTML: `
<div class="fg-card">
  <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
    <h3 style="font-family: var(--font-display); font-weight: 800; font-size: 16px; color: var(--text);">
      Discussion (2)
    </h3>
    <button style="font-size: 11px; font-weight: 700; padding: 5px 14px; border-radius: 7px; border: 1.5px solid var(--accent-purple); background: transparent; color: var(--accent-purple); cursor: pointer; font-family: var(--font-body);">
      Write a comment
    </button>
  </div>
  <div style="display: flex; gap: 10px; margin-bottom: 14px;">
    <div style="width: 30px; height: 30px; border-radius: 50%; background: var(--s2); border: 1px solid var(--border); display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; color: var(--accent-purple); flex-shrink: 0;">
      AK
    </div>
    <div style="flex: 1;">
      <div style="display: flex; gap: 8px; align-items: center; margin-bottom: 4px;">
        <span style="font-weight: 700; font-size: 13px; color: var(--text);">Aman Kumar</span>
        <span style="font-size: 11px; color: var(--dim);">2h ago</span>
      </div>
      <div style="font-size: 12px; color: var(--sub); line-height: 1.65; margin-bottom: 6px;">
        How does the shadow dual-write pipeline handle cluster network partitions without dropping writes?
      </div>
      <div style="display: flex; gap: 12px;">
        <span style="font-size: 11px; color: var(--dim);">👍 14</span>
        <span style="font-size: 11px; color: var(--accent-purple); cursor: pointer; font-weight: 600;">Reply</span>
      </div>
    </div>
  </div>
</div>
    `,
    schemaJSON: {
      type: "discussion",
      data: {
        count: 2,
        comments: [
          { author: "Aman Kumar", time: "2h ago", text: "How does the shadow dual-write pipeline handle...", likes: 14 }
        ]
      }
    }
  },

  // 21. CTA Box Block
  {
    filename: 'cta-box-block.html',
    title: 'CTABoxBlock',
    category: 'Community & Growth',
    subtitle: 'High-conversion call to action banner with glowing border and actionable button.',
    previewHTML: `
<div style="background: rgba(147, 51, 234, 0.08); border: 1.5px solid rgba(147, 51, 234, 0.3); border-radius: 14px; padding: 24px 20px; text-align: center; box-shadow: var(--shadow-card);">
  <span class="fg-tag-green" style="margin-bottom: 12px; display: inline-block;">
    FREE ENROLLMENT
  </span>
  <h3 style="font-family: var(--font-display); font-weight: 800; font-size: 19px; margin-bottom: 8px; color: var(--text);">
    Join the Full System Architecture Workshop
  </h3>
  <p style="font-size: 13px; color: var(--sub); line-height: 1.65; margin-bottom: 18px; max-width: 520px; margin-left: auto; margin-right: auto;">
    Gain hands-on experience deploying sharded Elasticsearch clusters, tuning BM25 relevance, and designing fault-tolerant caches.
  </p>
  <a href="#enroll" style="text-decoration: none; display: block;">
    <button style="background: var(--accent-purple); border: none; border-radius: 10px; padding: 13px 32px; color: #fff; font-weight: 800; font-size: 14px; cursor: pointer; font-family: var(--font-display); width: 100%;">
      Start Learning Now →
    </button>
  </a>
</div>
    `,
    schemaJSON: {
      type: "cta_box",
      data: {
        badge: "FREE ENROLLMENT",
        label: "Join the Full System Architecture Workshop",
        body: "Gain hands-on experience deploying sharded Elasticsearch clusters...",
        btnText: "Start Learning Now →",
        btnUrl: "#enroll"
      }
    }
  },

  // 22. Share Bar Block
  {
    filename: 'share-bar-block.html',
    title: 'ShareBarBlock',
    category: 'Community & Social',
    subtitle: 'Horizontal social sharing trigger buttons with copy-link support.',
    previewHTML: `
<div class="fg-card" style="display: flex; justify-content: space-between; align-items: center;">
  <span style="font-size: 13px; color: var(--sub); font-weight: 600;">Share this article</span>
  <div style="display: flex; gap: 8px;">
    <button style="width: 34px; height: 34px; border-radius: 8px; border: 1.5px solid var(--border); background: transparent; color: var(--text); cursor: pointer; font-size: 13px; display: flex; align-items: center; justify-content: center;">𝕏</button>
    <button style="width: 34px; height: 34px; border-radius: 8px; border: 1.5px solid var(--border); background: transparent; color: var(--text); cursor: pointer; font-size: 13px; display: flex; align-items: center; justify-content: center;">in</button>
    <button style="width: 34px; height: 34px; border-radius: 8px; border: 1.5px solid var(--border); background: transparent; color: var(--text); cursor: pointer; font-size: 13px; display: flex; align-items: center; justify-content: center;">🔗</button>
  </div>
</div>
    `,
    schemaJSON: {
      type: "share_bar",
      data: {
        label: "Share this article"
      }
    }
  },

  // 23. Newsletter Block
  {
    filename: 'newsletter-block.html',
    title: 'NewsletterBlock',
    category: 'Community & Growth',
    subtitle: 'In-line newsletter subscription box with email input and submit button.',
    previewHTML: `
<div class="fg-card" style="text-align: center;">
  <h3 style="font-family: var(--font-display); font-weight: 800; font-size: 18px; margin-bottom: 6px; color: var(--text);">
    Subscribe to FocusGram Engineering
  </h3>
  <p style="font-size: 13px; color: var(--sub); margin-bottom: 16px;">
    Receive bi-weekly deep dives into distributed architectures, low-level database tuning, and engineering post-mortems.
  </p>
  <div style="display: flex; gap: 8px; max-width: 480px; margin: 0 auto;">
    <input
      placeholder="alex@company.com"
      style="flex: 1; background: var(--s2); border: 1.5px solid var(--border); border-radius: 8px; padding: 10px 13px; color: var(--text); font-size: 13px; outline: none; font-family: var(--font-body);"
    />
    <button style="background: var(--accent-purple); border: none; border-radius: 8px; padding: 10px 20px; color: #fff; font-weight: 700; font-size: 13px; cursor: pointer; font-family: var(--font-body); white-space: nowrap;">
      Subscribe
    </button>
  </div>
</div>
    `,
    schemaJSON: {
      type: "newsletter",
      data: {
        heading: "Subscribe to FocusGram Engineering",
        body: "Receive bi-weekly deep dives into distributed architectures...",
        placeholder: "alex@company.com",
        btn: "Subscribe"
      }
    }
  },

  // 24. Tool Card Block
  {
    filename: 'tool-card-block.html',
    title: 'ToolCardBlock',
    category: 'Developer & Showcase',
    subtitle: 'Comprehensive developer tool badge with official logo, key highlight callout, and features checklist.',
    previewHTML: `
<div class="fg-card">
  <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 10px;">
    <img
      src="https://images.unsplash.com/photo-1618401471353-b98aedd04e11?auto=format&fit=crop&w=80&q=80"
      alt="Tool logo"
      style="width: 40px; height: 40px; border-radius: 9px; object-fit: cover; flex-shrink: 0; border: 1px solid var(--border);"
    />
    <div style="display: flex; gap: 6px; flex-wrap: wrap; flex: 1;">
      <span class="fg-tag">DATABASE</span>
      <span class="fg-tag">ANALYTICS</span>
    </div>
  </div>
  <h3 style="font-family: var(--font-display); font-weight: 800; font-size: 18px; margin-bottom: 6px; color: var(--text);">
    OpenSearch 2.11
  </h3>
  <p style="font-size: 13px; color: var(--sub); margin-bottom: 12px; line-height: 1.65;">
    Community-driven, open-source search and analytics suite derived from Apache 2.0 licensed Elasticsearch.
  </p>
  <div style="background: rgba(147, 51, 234, 0.08); border: 1px solid rgba(147, 51, 234, 0.25); border-radius: 8px; padding: 8px 12px; margin-bottom: 12px;">
    <div style="font-size: 9px; color: var(--accent-purple); font-weight: 700; letter-spacing: 0.06em;">✦ KEY HIGHLIGHT</div>
    <div style="font-size: 13px; font-weight: 700; margin-top: 3px; color: var(--text);">Zero licensing restrictions with native vector search k-NN support.</div>
  </div>
  <div style="display: flex; gap: 8px; align-items: center; margin-bottom: 6px;">
    <span style="width: 16px; height: 16px; border-radius: 50%; background: var(--accent-purple); display: flex; align-items: center; justify-content: center; font-size: 9px; color: #fff; flex-shrink: 0;">✓</span>
    <span style="font-size: 12px; color: var(--sub);">Apache Lucene 9.x core query engine</span>
  </div>
  <div style="display: flex; gap: 8px; align-items: center; margin-bottom: 6px;">
    <span style="width: 16px; height: 16px; border-radius: 50%; background: var(--accent-purple); display: flex; align-items: center; justify-content: center; font-size: 9px; color: #fff; flex-shrink: 0;">✓</span>
    <span style="font-size: 12px; color: var(--sub);">Neural search & dense vector embeddings</span>
  </div>
  <a href="#visit" style="display: block; margin-top: 14px; text-decoration: none;">
    <button style="width: 100%; background: var(--accent-purple); border: none; border-radius: 9px; padding: 11px; color: #fff; font-weight: 700; font-size: 13px; cursor: pointer; font-family: var(--font-body);">
      Visit Official Website
    </button>
  </a>
</div>
    `,
    schemaJSON: {
      type: "tool_card",
      data: {
        name: "OpenSearch 2.11",
        desc: "Community-driven, open-source search and analytics suite...",
        highlight: "Zero licensing restrictions with native vector search k-NN support.",
        logoUrl: "https://images.unsplash.com/photo-1618401471353-b98aedd04e11?auto=format&fit=crop&w=80&q=80",
        tags: ["DATABASE", "ANALYTICS"],
        features: ["Apache Lucene 9.x core query engine", "Neural search & dense vector embeddings"],
        url: "#visit"
      }
    }
  },

  // 25. Repo Card Block
  {
    filename: 'repo-card-block.html',
    title: 'RepoCardBlock',
    category: 'Developer & Showcase',
    subtitle: 'GitHub repository card with live star count, forks, version tag, and install CLI snippet.',
    previewHTML: `
<div class="fg-card">
  <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 8px;">
    <h3 style="font-family: var(--font-display); font-weight: 800; font-size: 16px; flex: 1; margin-right: 12px; color: var(--text);">
      focusgram/distributed-indexer
    </h3>
    <div style="display: flex; gap: 6px;">
      <span class="fg-tag-green">ACTIVE</span>
      <span style="font-size: 11px; color: var(--dim); font-family: var(--font-mono);">v1.4.2</span>
    </div>
  </div>
  <div style="display: flex; gap: 12px; margin-bottom: 10px;">
    <span style="font-size: 11px; color: var(--sub);">★ 4.8k stars</span>
    <span style="font-size: 11px; color: var(--sub);">⑂ 612 forks</span>
  </div>
  <div style="background: #0d0d14; border-radius: 8px; padding: 10px 13px; margin-bottom: 10px; border: 1px solid rgba(255,255,255,0.08);">
    <pre style="font-family: var(--font-mono); font-size: 11.5px; color: #a8a8d8; white-space: pre-wrap; margin: 0;">npm install @focusgram/indexer</pre>
  </div>
  <p style="font-size: 12px; color: var(--sub);">High-throughput background ingestion daemon with automated dead-letter queues.</p>
  <a href="#repo" style="display: block; margin-top: 14px; text-decoration: none;">
    <button style="background: transparent; border: 1.5px solid var(--border); border-radius: 9px; padding: 9px 20px; color: var(--text); font-weight: 600; font-size: 12px; cursor: pointer; font-family: var(--font-body);">
      View on GitHub ↗
    </button>
  </a>
</div>
    `,
    schemaJSON: {
      type: "repo_card",
      data: {
        name: "focusgram/distributed-indexer",
        badge: "ACTIVE",
        version: "v1.4.2",
        stars: "4.8k",
        forks: "612",
        code: "npm install @focusgram/indexer",
        desc: "High-throughput background ingestion daemon with automated dead-letter queues.",
        url: "#repo"
      }
    }
  },

  // 26. Two Column Block
  {
    filename: 'two-col-block.html',
    title: 'TwoColBlock',
    category: 'Header & Structural',
    subtitle: 'Responsive 2-column layout container that expands beyond the 760px prose margin on desktop viewports.',
    previewHTML: `
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 16px;">
  <!-- Left Column -->
  <div style="display: flex; flex-direction: column; gap: 12px;">
    <div class="fg-card">
      <span class="fg-tag" style="margin-bottom: 8px;">COLUMN 1</span>
      <h4 style="font-family: var(--font-display); font-size: 15px; margin-bottom: 6px;">Primary Write Path</h4>
      <p style="font-size: 12.5px; color: var(--sub);">Incoming writes are received by the coordinator node and dispatched to the active leader shard.</p>
    </div>
  </div>
  <!-- Right Column -->
  <div style="display: flex; flex-direction: column; gap: 12px;">
    <div class="fg-card">
      <span class="fg-tag-green" style="margin-bottom: 8px;">COLUMN 2</span>
      <h4 style="font-family: var(--font-display); font-size: 15px; margin-bottom: 6px;">Read Replica Fan-out</h4>
      <p style="font-size: 12.5px; color: var(--sub);">Queries round-robin across read replica copies to isolate analytical heavy loads.</p>
    </div>
  </div>
</div>
    `,
    schemaJSON: {
      type: "two_col",
      data: {
        left: [{ type: "rich_text", data: { content: "Primary Write Path..." } }],
        right: [{ type: "rich_text", data: { content: "Read Replica Fan-out..." } }]
      }
    }
  },

  // 27. Three Column Block
  {
    filename: 'three-col-block.html',
    title: 'ThreeColBlock',
    category: 'Header & Structural',
    subtitle: 'Responsive 3-column layout container for cards, steps, or product feature highlights.',
    previewHTML: `
<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px;">
  <div class="fg-card" style="text-align: center; padding: 16px;">
    <div style="font-size: 24px; margin-bottom: 8px;">⚡</div>
    <div style="font-weight: 700; font-size: 14px; margin-bottom: 4px;">Ingest</div>
    <div style="font-size: 11px; color: var(--sub);">Real-time Kafka consumers streaming CDC events.</div>
  </div>
  <div class="fg-card" style="text-align: center; padding: 16px;">
    <div style="font-size: 24px; margin-bottom: 8px;">🧠</div>
    <div style="font-weight: 700; font-size: 14px; margin-bottom: 4px;">Transform</div>
    <div style="font-size: 11px; color: var(--sub);">Tokenization, lemmatization, and vector embeddings.</div>
  </div>
  <div class="fg-card" style="text-align: center; padding: 16px;">
    <div style="font-size: 24px; margin-bottom: 8px;">🚀</div>
    <div style="font-weight: 700; font-size: 14px; margin-bottom: 4px;">Serve</div>
    <div style="font-size: 11px; color: var(--sub);">Sub-30ms inverted index lookups with caching.</div>
  </div>
</div>
    `,
    schemaJSON: {
      type: "three_col",
      data: {
        col1: [{ type: "card", data: { title: "Ingest" } }],
        col2: [{ type: "card", data: { title: "Transform" } }],
        col3: [{ type: "card", data: { title: "Serve" } }]
      }
    }
  },

  // 28. Crawling Scroll Border
  {
    filename: 'crawling-scroll-border.html',
    title: 'CrawlingScrollBorder',
    category: 'Monetization & UX Chrome',
    subtitle: 'Scroll-driven perimeter progress border utilizing CSS animation-timeline with JavaScript fallback.',
    previewHTML: `
<div style="padding: 24px; background: var(--surface); border-radius: 12px; border: 1px solid var(--border); position: relative;">
  <p style="font-size: 13px; color: var(--sub); margin-bottom: 16px;">
    In FocusGram articles, a fixed 6px perimeter line crawls clockwise around the entire viewport as the user scrolls down the page. Below is an interactive demonstration box:
  </p>
  <div style="height: 10px; width: 100%; background: var(--s2); border-radius: 9999px; overflow: hidden; position: relative;">
    <div style="height: 100%; width: 68%; background: linear-gradient(90deg, #9333EA, #34C77B); border-radius: 9999px; transition: width 0.3s;"></div>
  </div>
  <div style="display: flex; justify-content: space-between; font-size: 11px; color: var(--dim); margin-top: 6px; font-family: var(--font-mono);">
    <span>Reading Progress: 68%</span>
    <span>Scroll Timeline Active</span>
  </div>
</div>
    `,
    schemaJSON: {
      component: "CrawlingScrollBorder",
      note: "Mounted at the root of ArticlePage.jsx, renders fixed perimeter crawling lines."
    }
  },

  // 29. Mid Article Ad
  {
    filename: 'mid-article-ad.html',
    title: 'MidArticleAd',
    category: 'Monetization & UX Chrome',
    subtitle: 'Responsive in-feed sponsorship unit rendering 728×90 desktop banner and 320×100 mobile slot.',
    previewHTML: `
<div style="margin: 24px 0; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); padding: 16px 0; text-align: center;">
  <div style="font-size: 9px; color: var(--dim); font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; margin-bottom: 8px;">
    SPONSORED
  </div>
  <div style="max-width: 728px; height: 90px; margin: 0 auto; background: var(--s2); border: 1px dashed var(--border-bright); border-radius: 8px; display: flex; align-items: center; justify-content: center; color: var(--dim); font-size: 13px; font-weight: 600;">
    728 × 90 Leaderboard Unit (Desktop) / 320 × 100 Mobile
  </div>
</div>
    `,
    schemaJSON: {
      component: "MidArticleAd",
      note: "Inserted automatically between article blocks to monetize long-form reads."
    }
  },

  // 30. Article Search Card
  {
    filename: 'article-search-card.html',
    title: 'ArticleSearchCard',
    category: 'Discovery & Shared Cards',
    subtitle: 'Compact horizontal result card with thumbnail preview, read time, author name, and bookmark trigger.',
    previewHTML: `
<div style="display: flex; gap: 14px; padding: 14px; background: var(--surface); border: 1px solid var(--border); border-radius: 12px; cursor: pointer; box-shadow: var(--shadow-card);">
  <div style="width: 110px; height: 75px; border-radius: 8px; overflow: hidden; flex-shrink: 0; background: #002a38; position: relative;">
    <img
      src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=300&q=80"
      alt="Article thumbnail"
      style="width: 100%; height: 100%; object-fit: cover;"
    />
  </div>
  <div style="flex: 1; display: flex; flex-direction: column; justify-content: center; min-width: 0;">
    <div style="font-size: 9px; font-weight: 700; color: #F59E0B; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 3px;">
      SYSTEM ARCHITECTURE
    </div>
    <h3 style="font-family: var(--font-display); font-size: 14px; font-weight: 800; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-bottom: 4px;">
      Building Real-Time Distributed Search at Scale
    </h3>
    <div style="font-size: 11px; color: var(--sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-bottom: 6px;">
      A comprehensive breakdown of inverted indices, sharding topologies, read replicas...
    </div>
    <div style="display: flex; align-items: center; justify-content: space-between;">
      <span style="font-size: 10.5px; color: var(--dim);">
        By Elena Rostova • 12 min read
      </span>
      <span style="font-size: 14px; color: var(--dim);">🔖</span>
    </div>
  </div>
</div>
    `,
    schemaJSON: {
      component: "ArticleSearchCard",
      file: "src/views/SearchPage.jsx",
      usage: "Rendered in the Search Results 'Articles' tab and unified search page."
    }
  },

  // 31. Article Card (Explore & Feed)
  {
    filename: 'article-card.html',
    title: 'ArticleCard',
    category: 'Discovery & Shared Cards',
    subtitle: 'Responsive card for explore grids, trending banners, and profile articles.',
    previewHTML: `
<div class="fg-card" style="padding: 0; overflow: hidden; max-width: 380px;">
  <div style="position: relative; width: 100%; aspect-ratio: 16/9; background: #0F172A; overflow: hidden;">
    <img
      src="https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=600&q=80"
      alt="Cover"
      style="width: 100%; height: 100%; object-fit: cover;"
    />
    <div style="position: absolute; bottom: 8px; left: 8px;">
      <span class="fg-tag" style="background: rgba(15, 23, 42, 0.85); backdrop-filter: blur(8px); border: none; color: #fff;">
        TUTORIAL
      </span>
    </div>
  </div>
  <div style="padding: 16px;">
    <h3 style="font-family: var(--font-display); font-size: 16px; font-weight: 800; color: var(--text); margin-bottom: 6px; line-height: 1.3;">
      Elasticsearch 8.x Mapping Best Practices
    </h3>
    <p style="font-size: 12.5px; color: var(--sub); line-height: 1.6; margin-bottom: 14px;">
      Learn how keyword vs text fields impact memory pressure, filter caching, and query throughput.
    </p>
    <div style="display: flex; justify-content: space-between; align-items: center; border-top: 1px solid var(--border); padding-top: 12px;">
      <div style="display: flex; align-items: center; gap: 8px;">
        <img
          src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=60&q=80"
          alt="Avatar"
          style="width: 24px; height: 24px; border-radius: 50%; object-fit: cover;"
        />
        <span style="font-size: 12px; font-weight: 600; color: var(--text);">Elena Rostova</span>
      </div>
      <div style="font-size: 11px; color: var(--dim);">
        👏 420 • 8 min
      </div>
    </div>
  </div>
</div>
    `,
    schemaJSON: {
      component: "ArticleCard",
      file: "src/views/Explore.jsx",
      usage: "Featured across Explore feed, trending carousels, and author article lists."
    }
  },

  // 32. Saved Article Card
  {
    filename: 'saved-article-card.html',
    title: 'SavedArticleCard',
    category: 'Discovery & Shared Cards',
    subtitle: 'Bookmark card for personal collections and saved folders with checkbox select and menu triggers.',
    previewHTML: `
<div class="fg-card" style="padding: 0; overflow: hidden; max-width: 360px; position: relative;">
  <div style="position: relative; width: 100%; aspect-ratio: 16/9; background: #0a0e17; overflow: hidden;">
    <img
      src="https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=600&q=80"
      alt="Saved Article"
      style="width: 100%; height: 100%; object-fit: cover;"
    />
    <div style="position: absolute; top: 10px; left: 10px; width: 22px; height: 22px; border-radius: 6px; background: rgba(0,0,0,0.6); border: 1.5px solid rgba(255,255,255,0.4); display: flex; align-items: center; justify-content: center; color: #fff; font-size: 12px;">
      ✓
    </div>
  </div>
  <div style="padding: 16px;">
    <div style="display: flex; gap: 6px; margin-bottom: 6px;">
      <span class="fg-tag">COLLECTION: BACKEND</span>
    </div>
    <h3 style="font-family: var(--font-display); font-size: 15px; font-weight: 800; color: var(--text); margin-bottom: 6px;">
      Index Sharding & Rebalancing Topologies
    </h3>
    <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 14px; font-size: 11px; color: var(--dim);">
      <span>Saved on Oct 14, 2026</span>
      <span style="cursor: pointer; font-size: 14px;">🗑️</span>
    </div>
  </div>
</div>
    `,
    schemaJSON: {
      component: "SavedArticleCard",
      file: "src/components/saved/cards/SavedArticleCard.jsx",
      usage: "Rendered in the Saved Hub, supporting container assignments and bulk deletion."
    }
  }
];

// Write individual component HTML files
for (const comp of components) {
  const filePath = path.join(outputDir, comp.filename);
  const content = wrapHTML(comp);
  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Generated: ${comp.filename}`);
}

// Generate index.html (Master Gallery)
const categories = [...new Set(components.map(c => c.category))];

const indexHTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FocusGram Article Components & Blocks Directory</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&family=Outfit:wght@400;500;600;700&family=Syne:wght@700;800&display=swap" rel="stylesheet">
  <style>
    ${commonCSS}
    .catalog-header {
      padding: 30px 0 20px;
      margin-bottom: 24px;
      border-bottom: 1px solid var(--border);
    }
    .search-box {
      width: 100%;
      background: var(--surface);
      border: 1.5px solid var(--border);
      border-radius: 10px;
      padding: 12px 16px;
      color: var(--text);
      font-size: 14px;
      margin-top: 16px;
      outline: none;
      font-family: var(--font-body);
    }
    .search-box:focus { border-color: var(--accent-purple); }
    .category-title {
      font-family: var(--font-display);
      font-size: 20px;
      font-weight: 800;
      color: var(--text);
      margin: 32px 0 16px;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .cards-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 14px;
    }
    .catalog-item-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 18px;
      text-decoration: none;
      color: inherit;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      transition: all 0.2s;
      box-shadow: var(--shadow-card);
    }
    .catalog-item-card:hover {
      border-color: var(--accent-purple);
      transform: translateY(-2px);
    }
    .catalog-item-name {
      font-family: var(--font-display);
      font-size: 16px;
      font-weight: 800;
      color: var(--text);
      margin-bottom: 4px;
    }
    .catalog-item-desc {
      font-size: 12px;
      color: var(--sub);
      line-height: 1.5;
      margin-bottom: 12px;
    }
    .catalog-item-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 11px;
      color: var(--accent-purple);
      font-weight: 700;
    }
  </style>
</head>
<body>
  <div class="page-container">
    <div class="viewer-nav">
      <div style="font-family: var(--font-display); font-weight: 800; font-size: 16px; color: var(--text);">
        ⚡ FocusGram Component Library
      </div>
      <button id="theme-toggle-btn" class="theme-btn" onclick="toggleTheme()">☀️ Light Mode</button>
    </div>

    <div class="catalog-header">
      <div style="display: flex; gap: 8px; margin-bottom: 8px;">
        <span class="fg-tag">32 MODULAR BLOCKS</span>
        <span class="fg-tag-green">STANDALONE HTML / CSS</span>
      </div>
      <h1 style="font-family: var(--font-display); font-size: clamp(26px, 4vw, 36px); font-weight: 800;">
        Article Components Directory
      </h1>
      <p style="color: var(--sub); font-size: 14px; margin-top: 6px;">
        Every article block, card, and UI shell rendered as self-contained semantic HTML & CSS templates. Click any card to view its live preview, code snippet, and JSON schema contract.
      </p>
      <input type="text" class="search-box" id="search-input" placeholder="Filter components by name or keyword..." oninput="filterComponents()">
    </div>

    <div id="catalog-content">
      ${categories.map(cat => {
        const catItems = components.filter(c => c.category === cat);
        return `
          <div class="category-section" data-cat="${cat}">
            <div class="category-title">
              <span>${cat}</span>
              <span class="fg-tag" style="font-size: 9px;">${catItems.length}</span>
            </div>
            <div class="cards-grid">
              ${catItems.map(item => `
                <a href="${item.filename}" class="catalog-item-card" data-name="${item.title.toLowerCase()}" data-desc="${item.subtitle.toLowerCase()}">
                  <div>
                    <div class="catalog-item-name">${item.title}</div>
                    <div class="catalog-item-desc">${item.subtitle}</div>
                  </div>
                  <div class="catalog-item-footer">
                    <span>${item.filename}</span>
                    <span>View Block →</span>
                  </div>
                </a>
              `).join('')}
            </div>
          </div>
        `;
      }).join('')}
    </div>
  </div>

  <script>
    function filterComponents() {
      const q = document.getElementById('search-input').value.toLowerCase().trim();
      const cards = document.querySelectorAll('.catalog-item-card');
      const sections = document.querySelectorAll('.category-section');

      cards.forEach(card => {
        const name = card.getAttribute('data-name');
        const desc = card.getAttribute('data-desc');
        const match = !q || name.includes(q) || desc.includes(q);
        card.style.display = match ? 'flex' : 'none';
      });

      sections.forEach(sec => {
        const visibleCards = sec.querySelectorAll('.catalog-item-card[style*="display: flex"], .catalog-item-card:not([style*="display: none"])');
        sec.style.display = (q === '' || visibleCards.length > 0) ? 'block' : 'none';
      });
    }
  </script>
  ${themeScript}
</body>
</html>`;

fs.writeFileSync(path.join(outputDir, 'index.html'), indexHTML, 'utf8');
console.log('Generated: index.html (Master Component Directory)');
