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
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #e2e8f0; padding: 2rem; max-width: 1000px; margin: 0 auto; }
    h1 { margin-bottom: 0.5rem; }
    .subtitle { color: #94a3b8; margin-bottom: 1.5rem; }
    .controls { display: flex; gap: 1rem; margin-bottom: 1.5rem; align-items: center; flex-wrap: wrap; }
    input, button { padding: 0.5rem 1rem; border-radius: 0.5rem; border: 1px solid #334155; background: #1e293b; color: #e2e8f0; font-size: 1rem; }
    button { cursor: pointer; background: #3b82f6; border: none; }
    button:hover { background: #2563eb; }
    button:disabled { opacity: 0.5; cursor: not-allowed; }
    .score-box { display: flex; align-items: center; gap: 2rem; margin: 1.5rem 0; flex-wrap: wrap; }
    .score-num { font-size: 3rem; font-weight: 700; }
    .score-num.low { color: #f87171; }
    .score-num.mid { color: #fbbf24; }
    .score-num.high { color: #4ade80; }
    .grade { font-size: 2rem; font-weight: 700; padding: 0.5rem 1rem; border-radius: 0.5rem; background: #1e293b; }
    .categories { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; margin: 1.5rem 0; }
    .cat { background: #1e293b; padding: 1rem; border-radius: 0.5rem; }
    .cat h3 { font-size: 0.875rem; color: #94a3b8; margin-bottom: 0.5rem; text-transform: uppercase; letter-spacing: 0.05em; }
    .cat .bar { height: 8px; background: #334155; border-radius: 4px; margin: 0.5rem 0; overflow: hidden; }
    .cat .bar-fill { height: 100%; border-radius: 4px; transition: width 0.3s; }
    .cat .score-text { font-weight: 600; }
    .checks { margin: 1.5rem 0; }
    .check { display: flex; align-items: flex-start; gap: 0.75rem; padding: 0.75rem; border-bottom: 1px solid #334155; }
    .check .icon { font-size: 1.25rem; flex-shrink: 0; }
    .check .name { font-weight: 600; }
    .check .detail { color: #94a3b8; font-size: 0.875rem; margin-top: 0.25rem; }
    .check .priority { font-size: 0.75rem; padding: 0.125rem 0.5rem; border-radius: 0.25rem; margin-left: 0.5rem; }
    .priority.high { background: #7f1d1d; color: #fca5a5; }
    .priority.medium { background: #78350f; color: #fcd34d; }
    .priority.low { background: #1e3a5f; color: #93c5fd; }
    .fixes { background: #450a0a; padding: 1rem; border-radius: 0.5rem; margin: 1.5rem 0; }
    .fixes h3 { color: #fca5a5; margin-bottom: 0.5rem; }
    .fixes li { margin-left: 1.5rem; color: #fca5a5; margin-bottom: 0.25rem; }
    .howto { background: #1e293b; padding: 1rem; border-radius: 0.5rem; margin: 1.5rem 0; }
    .howto h3 { color: #93c5fd; margin-bottom: 0.75rem; }
    .howto-item { margin-bottom: 1rem; padding-bottom: 1rem; border-bottom: 1px solid #334155; }
    .howto-item:last-child { border-bottom: none; margin-bottom: 0; padding-bottom: 0; }
    .howto-item .title { font-weight: 600; margin-bottom: 0.25rem; }
    .howto-item .fix { color: #94a3b8; font-size: 0.875rem; white-space: pre-wrap; font-family: monospace; background: #0f172a; padding: 0.5rem; border-radius: 0.25rem; margin-top: 0.25rem; }
    .status { margin-top: 1rem; color: #94a3b8; font-size: 0.875rem; }
    .cat-section { margin: 1.5rem 0; }
    .cat-section h2 { font-size: 1.125rem; color: #94a3b8; margin-bottom: 0.5rem; border-bottom: 1px solid #334155; padding-bottom: 0.5rem; }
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
            html += '<span class="icon">' + (c.passed ? '[PASS]' : '[FAIL]') + '</span>';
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
