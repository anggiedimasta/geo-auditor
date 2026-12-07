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
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #e2e8f0; padding: 2rem; max-width: 900px; margin: 0 auto; }
    h1 { margin-bottom: 1rem; }
    .controls { display: flex; gap: 1rem; margin-bottom: 1.5rem; align-items: center; flex-wrap: wrap; }
    input, button { padding: 0.5rem 1rem; border-radius: 0.5rem; border: 1px solid #334155; background: #1e293b; color: #e2e8f0; font-size: 1rem; }
    button { cursor: pointer; background: #3b82f6; border: none; }
    button:hover { background: #2563eb; }
    button:disabled { opacity: 0.5; cursor: not-allowed; }
    .check { display: flex; align-items: flex-start; gap: 0.75rem; padding: 0.75rem; border-bottom: 1px solid #334155; }
    .check .icon { font-size: 1.25rem; }
    .check .name { font-weight: 600; }
    .check .detail { color: #94a3b8; font-size: 0.875rem; margin-top: 0.25rem; }
    .score { font-size: 2rem; font-weight: 700; margin: 1.5rem 0; }
    .score.low { color: #f87171; }
    .score.mid { color: #fbbf24; }
    .score.high { color: #4ade80; }
    .llms { background: #1e293b; padding: 1rem; border-radius: 0.5rem; white-space: pre-wrap; font-family: monospace; font-size: 0.875rem; margin-top: 1rem; max-height: 400px; overflow: auto; }
    .status { margin-top: 1rem; color: #94a3b8; font-size: 0.875rem; }
    .fixes { background: #450a0a; padding: 1rem; border-radius: 0.5rem; margin-top: 1rem; }
    .fixes h3 { color: #fca5a5; margin-bottom: 0.5rem; }
    .fixes li { margin-left: 1.5rem; color: #fca5a5; }
  </style>
</head>
<body>
  <h1>GEO Auditor</h1>
  <p style="color:#94a3b8;margin-bottom:1.5rem;">Audit a website's Generative Engine Optimization readiness</p>
  <div class="controls">
    <input id="url" value="https://lionparcel.com" style="width: 400px;" placeholder="https://example.com" />
    <button id="scan">Scan</button>
    <label><input type="checkbox" id="genllms" checked /> Generate llms.txt</label>
  </div>
  <div id="result"></div>
  <div class="status" id="status"></div>
  <script>
    const result = document.getElementById('result');
    const status = document.getElementById('status');

    async function scan() {
      const url = document.getElementById('url').value;
      const genLlms = document.getElementById('genllms').checked;
      status.textContent = 'Scanning ' + url + '...';
      result.innerHTML = '';
      try {
        const res = await fetch('/api/audit?url=' + encodeURIComponent(url) + '&generate=' + genLlms);
        const data = await res.json();
        const scoreClass = data.percentage >= 70 ? 'high' : data.percentage >= 40 ? 'mid' : 'low';
        let html = '<div class="score ' + scoreClass + '">' + data.score + '/' + data.maxScore + ' (' + data.percentage + '%)</div>';
        html += '<div>';
        for (const c of data.checks) {
          html += '<div class="check"><span class="icon">' + (c.passed ? '✅' : '❌') + '</span><div><div class="name">' + c.name + ' (' + c.weight + 'pts)</div><div class="detail">' + c.detail + '</div></div></div>';
        }
        html += '</div>';
        if (data.fixes && data.fixes.length > 0) {
          html += '<div class="fixes"><h3>Priority fixes:</h3><ul>';
          for (const f of data.fixes) html += '<li>' + f + '</li>';
          html += '</ul></div>';
        }
        if (data.llmsTxt) {
          html += '<h3 style="margin-top:1.5rem;">Generated llms.txt</h3><div class="llms">' + escapeHtml(data.llmsTxt) + '</div>';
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
      const genLlms = url.searchParams.get('generate') === 'true';
      if (!targetUrl) return Response.json({ error: 'Missing url param' }, { status: 400 });

      try {
        const report = await audit(targetUrl, genLlms);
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
