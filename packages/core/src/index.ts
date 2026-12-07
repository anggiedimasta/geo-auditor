export interface GeoCheck {
  name: string;
  passed: boolean;
  weight: number;
  detail: string;
}

export interface GeoReport {
  url: string;
  score: number;
  maxScore: number;
  percentage: number;
  checks: GeoCheck[];
  fixes: string[];
  llmsTxt?: string;
}

const AI_BOTS = ['GPTBot', 'ClaudeBot', 'PerplexityBot', 'OAI-SearchBot', 'Claude-Web', 'anthropic-ai'];

export async function fetchText(path: string, base: string): Promise<string | null> {
  try {
    const res = await fetch(base.replace(/\/$/, '') + path);
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

export async function fetchHtml(base: string): Promise<string | null> {
  try {
    const res = await fetch(base);
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

function check(name: string, passed: boolean, weight: number, detail: string): GeoCheck {
  return { name, passed, weight, detail };
}

export function runChecks(html: string | null, robots: string | null, llms: string | null): GeoCheck[] {
  const checks: GeoCheck[] = [];

  // 1. AI crawlers
  const allowed = robots ? AI_BOTS.filter((bot) => new RegExp('User-agent:\\s*' + bot + '\\s*\\nAllow:\\s*/', 'i').test(robots)) : [];
  checks.push(check('AI crawlers in robots.txt', allowed.length >= 3, 10,
    allowed.length >= 3 ? allowed.length + '/' + AI_BOTS.length + ' AI bots allowed' : 'Only ' + allowed.length + '/' + AI_BOTS.length + ' allowed. Missing: ' + AI_BOTS.filter((b) => !allowed.includes(b)).join(', ')));

  // 2. llms.txt
  if (!llms) {
    checks.push(check('llms.txt exists', false, 15, 'No llms.txt found. Create one at /llms.txt'));
  } else {
    const hasTitle = /^#\s+.+/m.test(llms);
    const hasDesc = llms.length > 50;
    checks.push(check('llms.txt exists & valid', hasTitle && hasDesc, 15,
      hasTitle && hasDesc ? 'llms.txt found (' + llms.length + ' chars)' : 'llms.txt exists but incomplete (needs title + description)'));
  }

  // 3. JSON-LD
  const ldMatches = html?.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  if (!ldMatches || ldMatches.length === 0) {
    checks.push(check('JSON-LD structured data', false, 15, 'No JSON-LD found. Add schema.org markup.'));
  } else {
    const types = ldMatches.map((m) => { try { return JSON.parse(m.replace(/<script[^>]*>/, '').replace(/<\/script>/, ''))['@type'] ?? 'unknown'; } catch { return 'invalid'; } });
    checks.push(check('JSON-LD structured data', true, 15, ldMatches.length + ' block(s): ' + types.join(', ')));
  }

  // 4. Meta tags
  const meta = {
    title: /<title[^>]*>.+<\/title>/i.test(html ?? ''),
    description: /<meta[^>]*name=["']description["'][^>]*content=["'].+["']/i.test(html ?? ''),
    ogTitle: /<meta[^>]*property=["']og:title["']/i.test(html ?? ''),
    ogDesc: /<meta[^>]*property=["']og:description["']/i.test(html ?? ''),
    canonical: /<link[^>]*rel=["']canonical["']/i.test(html ?? ''),
  };
  const metaPassed = Object.values(meta).filter(Boolean).length >= 4;
  const metaMissing = Object.entries(meta).filter(([, v]) => !v).map(([k]) => k);
  checks.push(check('Essential meta tags', metaPassed, 10, metaPassed ? 'All essential meta tags present' : 'Missing: ' + metaMissing.join(', ')));

  // 5. Headings
  const h1s = html?.match(/<h1[^>]*>/gi) ?? [];
  const h2s = html?.match(/<h2[^>]*>/gi) ?? [];
  checks.push(check('Clear heading structure', h1s.length === 1 && h2s.length >= 2, 10,
    h1s.length === 1 && h2s.length >= 2 ? '1 H1, ' + h2s.length + ' H2s' : h1s.length + ' H1(s), ' + h2s.length + ' H2(s). Aim for 1 H1 and 2+ H2s.'));

  // 6. FAQ
  const hasFaq = /faq|frequently asked|pertanyaan yang sering/i.test(html ?? '');
  checks.push(check('FAQ section present', hasFaq, 10, hasFaq ? 'FAQ section detected' : 'No FAQ found. Add Q&A pairs for AI extraction.'));

  // 7. Sitemap
  const hasSitemap = robots?.includes('Sitemap:') ?? false;
  checks.push(check('Sitemap referenced', hasSitemap, 5, hasSitemap ? 'Sitemap found in robots.txt' : 'No sitemap reference in robots.txt'));

  return checks;
}

export function generateLlmsTxt(html: string | null, url: string): string {
  const domain = new URL(url).hostname;
  const title = html?.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim() ?? domain;
  const desc = html?.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i)?.[1]?.trim() ?? '';
  const lines = [`# ${title}`, ''];
  if (desc) { lines.push('> ' + desc, ''); }
  lines.push('## About', '', 'This is the official website of ' + domain + '.', '', '## Key Pages', '');
  lines.push('- / : Home page', '- /faq : Frequently Asked Questions', '- /track/stt : Shipment tracking', '- /check-price : Price calculator', '- /product : Products and services', '', '## Contact', '', 'Visit the website for contact information.', '');
  return lines.join('\n');
}

export async function audit(url: string, generateLlms: boolean = false): Promise<GeoReport> {
  const [html, robots, llms] = await Promise.all([
    fetchHtml(url),
    fetchText('/robots.txt', url),
    fetchText('/llms.txt', url),
  ]);

  const checks = runChecks(html, robots, llms);
  const maxScore = checks.reduce((s, c) => s + c.weight, 0);
  const score = checks.filter((c) => c.passed).reduce((s, c) => s + c.weight, 0);
  const percentage = Math.round((score / maxScore) * 100);
  const fixes = checks.filter((c) => !c.passed).map((c) => c.name + ': ' + c.detail);

  const report: GeoReport = { url, score, maxScore, percentage, checks, fixes };
  if (generateLlms || !llms) {
    report.llmsTxt = generateLlmsTxt(html, url);
  }
  return report;
}
