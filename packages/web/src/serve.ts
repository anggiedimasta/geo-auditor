#!/usr/bin/env bun
import { audit } from '@geo-auditor/core';

const PORT = parseInt(process.env.PORT ?? '3000', 10);

const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>GEO Auditor</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700&family=Geist+Mono:wght@400;500&display=swap');

    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Geist', system-ui, sans-serif; background: oklch(0.145 0 0); color: oklch(0.985 0 0); padding: 2rem; max-width: 1000px; margin: 0 auto; }

    :root {
      --radius: 0.625rem;
      --background: oklch(0.145 0 0);
      --foreground: oklch(0.985 0 0);
      --card: oklch(0.205 0 0);
      --card-foreground: oklch(0.985 0 0);
      --primary: oklch(0.577 0.245 27.325);
      --primary-foreground: oklch(0.971 0.013 17.38);
      --secondary: oklch(0.269 0 0);
      --secondary-foreground: oklch(0.985 0 0);
      --muted: oklch(0.269 0 0);
      --muted-foreground: oklch(0.708 0 0);
      --accent: oklch(0.269 0 0);
      --accent-foreground: oklch(0.985 0 0);
      --destructive: oklch(0.704 0.191 22.216);
      --border: oklch(1 0 0 / 10%);
      --input: oklch(1 0 0 / 15%);
      --ring: oklch(0.556 0 0);
      --success: oklch(0.6 0.15 150);
      --warning: oklch(0.72 0.16 70);
    }

    h1 { font-size: 1.5rem; font-weight: 600; letter-spacing: -0.025em; margin-bottom: 0.25rem; }
    .subtitle { color: var(--muted-foreground); margin-bottom: 1.5rem; font-size: 0.875rem; }
    .controls { display: flex; gap: 0.75rem; margin-bottom: 1.5rem; align-items: center; flex-wrap: wrap; }
    input, button { padding: 0.5rem 1rem; border-radius: var(--radius); border: 1px solid var(--border); background: var(--card); color: var(--foreground); font-size: 0.875rem; font-family: inherit; }
    button { cursor: pointer; background: var(--primary); color: var(--primary-foreground); border: none; font-weight: 500; }
    button:hover { opacity: 0.9; }
    button:disabled { opacity: 0.5; cursor: not-allowed; }
    .score-box { display: flex; align-items: center; gap: 1.5rem; margin: 1.5rem 0; flex-wrap: wrap; }
    .score-num { font-size: 2.5rem; font-weight: 700; letter-spacing: -0.025em; }
    .score-num.low { color: var(--destructive); }
    .score-num.mid { color: var(--warning); }
    .score-num.high { color: var(--success); }
    .grade { font-size: 1.5rem; font-weight: 700; padding: 0.5rem 1rem; border-radius: var(--radius); background: var(--secondary); color: var(--secondary-foreground); }
    .categories { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 0.75rem; margin: 1.5rem 0; }
    .cat { background: var(--card); border: 1px solid var(--border); padding: 1rem; border-radius: var(--radius); }
    .cat h3 { font-size: 0.75rem; color: var(--muted-foreground); margin-bottom: 0.5rem; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 500; }
    .cat .bar { height: 6px; background: var(--muted); border-radius: 3px; margin: 0.5rem 0; overflow: hidden; }
    .cat .bar-fill { height: 100%; border-radius: 3px; transition: width 0.3s; }
    .cat .score-text { font-weight: 600; font-size: 0.875rem; }
    .checks { margin: 1.5rem 0; }
    .check { display: flex; align-items: flex-start; gap: 0.75rem; padding: 0.75rem; border-bottom: 1px solid var(--border); }
    .check .icon { font-size: 0.75rem; flex-shrink: 0; width: 44px; text-align: center; font-family: 'Courier New', monospace; font-weight: 700; letter-spacing: 0.05em; }
    .check .name { font-weight: 500; font-size: 0.875rem; }
    .check .detail { color: var(--muted-foreground); font-size: 0.8125rem; margin-top: 0.25rem; }
    .check .priority { font-size: 0.6875rem; padding: 0.125rem 0.5rem; border-radius: 0.25rem; margin-left: 0.5rem; font-weight: 500; }
    .priority.high { background: oklch(0.577 0.245 27.325 / 0.2); color: oklch(0.704 0.191 22.216); }
    .priority.medium { background: oklch(0.72 0.16 70 / 0.2); color: oklch(0.72 0.16 70); }
    .priority.low { background: oklch(0.6 0.15 245 / 0.2); color: oklch(0.6 0.15 245); }
    .cat-section { margin: 1.5rem 0; }
    .cat-section h2 { font-size: 1rem; font-weight: 600; color: var(--muted-foreground); margin-bottom: 0.5rem; border-bottom: 1px solid var(--border); padding-bottom: 0.5rem; text-transform: uppercase; letter-spacing: 0.05em; }
    .fixes { background: oklch(0.577 0.245 27.325 / 0.1); border: 1px solid oklch(0.577 0.245 27.325 / 0.3); padding: 1rem; border-radius: var(--radius); margin: 1.5rem 0; }
    .fixes h3 { color: oklch(0.704 0.191 22.216); margin-bottom: 0.5rem; font-size: 0.875rem; font-weight: 600; }
    .fixes li { margin-left: 1.5rem; color: oklch(0.704 0.191 22.216); margin-bottom: 0.25rem; font-size: 0.8125rem; }
    .howto { background: var(--card); border: 1px solid var(--border); padding: 1rem; border-radius: var(--radius); margin: 1.5rem 0; }
    .howto h3 { color: var(--foreground); margin-bottom: 0.75rem; font-size: 0.875rem; font-weight: 600; }
    .howto-item { margin-bottom: 1rem; padding-bottom: 1rem; border-bottom: 1px solid var(--border); }
    .howto-item:last-child { border-bottom: none; margin-bottom: 0; padding-bottom: 0; }
    .howto-item .title { font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem; }
    .howto-item .fix { color: var(--muted-foreground); font-size: 0.8125rem; white-space: pre-wrap; font-family: var(--font-mono); background: var(--background); padding: 0.5rem; border-radius: calc(var(--radius) - 2px); margin-top: 0.25rem; border: 1px solid var(--border); }
    .status { margin-top: 1rem; color: var(--muted-foreground); font-size: 0.8125rem; }
  </style>
</head>
<body>
  <h1>GEO Auditor</h1>
  <p class="subtitle">Detailed Generative Engine Optimization readiness audit</p>
  <div class="controls">
    <input id="url" value="https://lionparcel.com" style="width: 400px;" placeholder="https://example.com" />
    <button id="scan">Scan</button>
  </div>
  <div id="result"></div>
  <div class="status" id="status"></div>
  <script>
    const result = document.getElementById('result');
    const status = document.getElementById('status');

    async function scan() {
      const url = document.getElementById('url').value;
      status.textContent = 'Scanning ' + url + '...';
      result.innerHTML = '';
      try {
        const res = await fetch('/api/audit?url=' + encodeURIComponent(url));
        const data = await res.json();
        const scoreClass = data.percentage >= 70 ? 'high' : data.percentage >= 40 ? 'mid' : 'low';
        let html = '';

        // Score + Grade
        html += '<div class="score-box">';
        html += '<div class="score-num ' + scoreClass + '">' + data.score + '/' + data.maxScore + ' (' + data.percentage + '%)</div>';
        html += '<div class="grade">' + data.grade + '</div>';
        html += '</div>';

        // Category scores
        html += '<div class="categories">';
        for (const cat of data.categories) {
          const pct = cat.percentage;
          const color = pct >= 70 ? '#4ade80' : pct >= 40 ? '#fbbf24' : '#f87171';
          html += '<div class="cat">';
          html += '<h3>' + cat.name + '</h3>';
          html += '<div class="bar"><div class="bar-fill" style="width:' + pct + '%;background:' + color + '"></div></div>';
          html += '<div class="score-text">' + cat.score + '/' + cat.maxScore + ' (' + pct + '%)</div>';
          html += '</div>';
        }
        html += '</div>';

        // Detailed checks by category
        for (const cat of data.categories) {
          html += '<div class="cat-section"><h2>' + cat.name + '</h2>';
          for (const c of cat.checks) {
            html += '<div class="check">';
            html += '<span class="icon">' + (c.passed ? 'PASS' : 'FAIL') + '</span>';
            html += '<div style="flex:1"><div class="name">' + c.name + ' (' + c.weight + 'pts)';
            if (!c.passed) html += '<span class="priority ' + c.priority + '">' + c.priority + '</span>';
            html += '</div><div class="detail">' + c.detail + '</div></div>';
            html += '</div>';
          }
          html += '</div>';
        }

        // Priority fixes
        if (data.fixes && data.fixes.length > 0) {
          html += '<div class="fixes"><h3>Priority fixes (sorted by priority):</h3><ul>';
          for (const f of data.fixes) html += '<li>' + f + '</li>';
          html += '</ul></div>';
        }

        // How to fix
        const failedWithFix = data.checks.filter((c) => !c.passed && c.howToFix);
        if (failedWithFix.length > 0) {
          html += '<div class="howto"><h3>How to fix:</h3>';
          for (const c of failedWithFix) {
            html += '<div class="howto-item">';
            html += '<div class="title">[' + c.priority.toUpperCase() + '] ' + c.name + '</div>';
            html += '<div class="fix">' + escapeHtml(c.howToFix) + '</div>';
            html += '</div>';
          }
          html += '</div>';
        }

        result.innerHTML = html;
        status.textContent = 'Done.';
      } catch (e) {
        status.textContent = 'Error: ' + e.message;
      }
    }

    function escapeHtml(s) {
      return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
    }

    document.getElementById('scan').addEventListener('click', scan);
    document.getElementById('url').addEventListener('keydown', (e) => { if (e.key === 'Enter') scan(); });
    scan();
  </script>
</body>
</html>`;

const server = Bun.serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);

    if (url.pathname === '/') {
      return new Response(HTML, { headers: { 'Content-Type': 'text/html' } });
    }

    if (url.pathname === '/api/audit') {
      const targetUrl = url.searchParams.get('url') ?? '';
      if (!targetUrl) return Response.json({ error: 'Missing url param' }, { status: 400 });

      try {
        const report = await audit(targetUrl);
        return Response.json(report);
      } catch (e) {
        return Response.json({ error: String(e) }, { status: 500 });
      }
    }

    return new Response('Not found', { status: 404 });
  },
});

console.log('GEO Auditor running at http://localhost:' + PORT);
console.log('Press Ctrl+C to stop.');
