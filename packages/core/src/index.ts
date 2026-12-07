export interface GeoCheck {
  name: string;
  passed: boolean;
  weight: number;
  detail: string;
  category: string;
  priority: 'high' | 'medium' | 'low';
  howToFix?: string;
}

export interface GeoCategory {
  name: string;
  score: number;
  maxScore: number;
  percentage: number;
  checks: GeoCheck[];
}

export interface GeoReport {
  url: string;
  score: number;
  maxScore: number;
  percentage: number;
  categories: GeoCategory[];
  checks: GeoCheck[];
  fixes: string[];
  grade: string;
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

function check(name: string, passed: boolean, weight: number, detail: string, category: string, priority: 'high' | 'medium' | 'low', howToFix?: string): GeoCheck {
  return { name, passed, weight, detail, category, priority, howToFix };
}

export function runChecks(html: string | null, robots: string | null, llms: string | null, url: string = ''): GeoCheck[] {
  const checks: GeoCheck[] = [];

  // === AI Readiness (25 pts) ===

  // robots.txt exists
  checks.push(check(
    'robots.txt exists',
    robots !== null,
    3,
    robots ? 'robots.txt found' : 'No robots.txt found. Create one at /robots.txt',
    'AI Readiness', 'medium',
    'Create a robots.txt file in your public directory.'
  ));

  // AI crawlers allowed
  const allowed = robots ? AI_BOTS.filter((bot) => new RegExp('User-agent:\\s*' + bot + '\\s*\\nAllow:\\s*/', 'i').test(robots)) : [];
  const missingBots = AI_BOTS.filter((b) => !allowed.includes(b));
  checks.push(check(
    'AI crawlers allowed in robots.txt',
    allowed.length >= 3,
    10,
    allowed.length >= 3 ? allowed.length + '/' + AI_BOTS.length + ' AI bots allowed: ' + allowed.join(', ') : 'Only ' + allowed.length + '/' + AI_BOTS.length + ' allowed. Missing: ' + missingBots.join(', '),
    'AI Readiness', 'high',
    'Add to robots.txt:\n' + missingBots.map((b) => 'User-agent: ' + b + '\nAllow: /').join('\n')
  ));

  // llms.txt exists
  checks.push(check(
    'llms.txt exists',
    llms !== null,
    5,
    llms ? 'llms.txt found (' + llms.length + ' chars)' : 'No llms.txt found. Create one at /llms.txt',
    'AI Readiness', 'high',
    'Create an llms.txt file. See https://llmstxt.org for the spec.'
  ));

  // llms.txt has title
  const hasTitle = llms ? /^#\s+.+/m.test(llms) : false;
  checks.push(check(
    'llms.txt has title (# heading)',
    hasTitle,
    2,
    hasTitle ? 'Title found in llms.txt' : 'llms.txt missing # title heading',
    'AI Readiness', 'medium',
    'Add a top-level heading: # Your Site Name'
  ));

  // llms.txt has description
  const hasDesc = llms ? llms.length > 50 : false;
  checks.push(check(
    'llms.txt has description',
    hasDesc,
    2,
    hasDesc ? 'Description found (' + (llms?.length ?? 0) + ' chars)' : 'llms.txt too short or missing description',
    'AI Readiness', 'medium',
    'Add a description blockquote: > Your site description here.'
  ));

  // llms.txt has key pages
  const hasPages = llms ? /## (Key Pages|Pages|Links)/i.test(llms) : false;
  checks.push(check(
    'llms.txt lists key pages',
    hasPages,
    3,
    hasPages ? 'Key pages section found' : 'llms.txt missing key pages section',
    'AI Readiness', 'low',
    'Add a "## Key Pages" section listing important URLs.'
  ));

  // === Structured Data (20 pts) ===

  // JSON-LD present
  const ldMatches = html?.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  checks.push(check(
    'JSON-LD structured data present',
    !!ldMatches && ldMatches.length > 0,
    10,
    ldMatches && ldMatches.length > 0 ? ldMatches.length + ' JSON-LD block(s) found' : 'No JSON-LD found. Add schema.org markup.',
    'Structured Data', 'high',
    'Add <script type="application/ld+json"> with Organization, FAQ, or Service schema. See https://schema.org'
  ));

  // Organization schema
  const hasOrg = ldMatches ? ldMatches.some((m) => /"Organization"|"WebSite"/i.test(m)) : false;
  checks.push(check(
    'Organization/WebSite schema',
    hasOrg,
    5,
    hasOrg ? 'Organization or WebSite schema found' : 'No Organization/WebSite schema. Add for brand identity.',
    'Structured Data', 'medium',
    'Add JSON-LD: {"@type": "Organization", "name": "Your Org", "url": "https://yoursite.com"}'
  ));

  // FAQ schema
  const hasFaqSchema = ldMatches ? ldMatches.some((m) => /"FAQPage"/i.test(m)) : false;
  checks.push(check(
    'FAQPage schema',
    hasFaqSchema,
    5,
    hasFaqSchema ? 'FAQPage schema found' : 'No FAQPage schema. Add for Q&A rich results.',
    'Structured Data', 'low',
    'Add JSON-LD: {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": "...", "acceptedAnswer": {"@type": "Answer", "text": "..."}}]}'
  ));

  // === Technical SEO (20 pts) ===

  // Title tag
  const hasTitleTag = /<title[^>]*>.+<\/title>/i.test(html ?? '');
  checks.push(check(
    'Title tag present',
    hasTitleTag,
    3,
    hasTitleTag ? 'Title tag found' : 'No <title> tag found',
    'Technical SEO', 'high',
    'Add <title>Your Page Title</title> in <head>.'
  ));

  // Meta description
  const hasMetaDesc = /<meta[^>]*name=["']description["'][^>]*content=["'].+["']/i.test(html ?? '');
  checks.push(check(
    'Meta description present',
    hasMetaDesc,
    3,
    hasMetaDesc ? 'Meta description found' : 'No meta description found',
    'Technical SEO', 'high',
    'Add <meta name="description" content="Your description (150-160 chars)" />'
  ));

  // OG title
  const hasOgTitle = /<meta[^>]*property=["']og:title["']/i.test(html ?? '');
  checks.push(check(
    'Open Graph title (og:title)',
    hasOgTitle,
    2,
    hasOgTitle ? 'og:title found' : 'Missing og:title',
    'Technical SEO', 'medium',
    'Add <meta property="og:title" content="Your Title" />'
  ));

  // OG description
  const hasOgDesc = /<meta[^>]*property=["']og:description["']/i.test(html ?? '');
  checks.push(check(
    'Open Graph description (og:description)',
    hasOgDesc,
    2,
    hasOgDesc ? 'og:description found' : 'Missing og:description',
    'Technical SEO', 'medium',
    'Add <meta property="og:description" content="Your description" />'
  ));

  // Canonical URL
  const hasCanonical = /<link[^>]*rel=["']canonical["']/i.test(html ?? '');
  checks.push(check(
    'Canonical URL',
    hasCanonical,
    2,
    hasCanonical ? 'Canonical link found' : 'Missing canonical URL',
    'Technical SEO', 'medium',
    'Add <link rel="canonical" href="https://yoursite.com/page" />'
  ));

  // HTTPS
  const isHttps = url.startsWith('https://');
  checks.push(check(
    'HTTPS enabled',
    isHttps,
    3,
    isHttps ? 'Site uses HTTPS' : 'Site does not use HTTPS',
    'Technical SEO', 'high',
    'Enable HTTPS with an SSL certificate.'
  ));

  // Sitemap
  const hasSitemap = robots?.includes('Sitemap:') ?? false;
  checks.push(check(
    'Sitemap referenced in robots.txt',
    hasSitemap,
    5,
    hasSitemap ? 'Sitemap found in robots.txt' : 'No sitemap reference in robots.txt',
    'Technical SEO', 'medium',
    'Add "Sitemap: https://yoursite.com/sitemap.xml" to robots.txt'
  ));

  // === Content Structure (15 pts) ===

  // H1 count
  const h1s = html?.match(/<h1[^>]*>/gi) ?? [];
  checks.push(check(
    'Single H1 tag',
    h1s.length === 1,
    5,
    h1s.length === 1 ? 'Exactly 1 H1 found' : 'Found ' + h1s.length + ' H1(s). Aim for exactly 1.',
    'Content Structure', 'high',
    'Ensure each page has exactly one <h1> tag.'
  ));

  // H2 count
  const h2s = html?.match(/<h2[^>]*>/gi) ?? [];
  checks.push(check(
    'Multiple H2 sections (2+)',
    h2s.length >= 2,
    5,
    h2s.length >= 2 ? h2s.length + ' H2s found' : 'Only ' + h2s.length + ' H2(s). Aim for 2+.',
    'Content Structure', 'medium',
    'Add <h2> sections to structure your content.'
  ));

  // FAQ section
  const hasFaq = /faq|frequently asked|pertanyaan yang sering/i.test(html ?? '');
  checks.push(check(
    'FAQ section present',
    hasFaq,
    5,
    hasFaq ? 'FAQ section detected' : 'No FAQ found. Add Q&A pairs for AI extraction.',
    'Content Structure', 'medium',
    'Add an FAQ section with clear question-answer pairs.'
  ));

  return checks;
}

export function calculateGrade(percentage: number): string {
  if (percentage >= 90) return 'A+';
  if (percentage >= 80) return 'A';
  if (percentage >= 70) return 'B';
  if (percentage >= 60) return 'C';
  if (percentage >= 50) return 'D';
  return 'F';
}

export async function audit(url: string): Promise<GeoReport> {
  if (!/^https?:\/\//i.test(url)) {
    url = 'https://' + url;
  }
  const [html, robots, llms] = await Promise.all([
    fetchHtml(url),
    fetchText('/robots.txt', url),
    fetchText('/llms.txt', url),
  ]);

  const checks = runChecks(html, robots, llms, url);

  // Build categories
  const categoryNames = ['AI Readiness', 'Structured Data', 'Technical SEO', 'Content Structure'];
  const categories: GeoCategory[] = categoryNames.map((name) => {
    const catChecks = checks.filter((c) => c.category === name);
    const score = catChecks.filter((c) => c.passed).reduce((s, c) => s + c.weight, 0);
    const maxScore = catChecks.reduce((s, c) => s + c.weight, 0);
    return {
      name,
      score,
      maxScore,
      percentage: maxScore > 0 ? Math.round((score / maxScore) * 100) : 0,
      checks: catChecks,
    };
  });

  const maxScore = checks.reduce((s, c) => s + c.weight, 0);
  const score = checks.filter((c) => c.passed).reduce((s, c) => s + c.weight, 0);
  const percentage = Math.round((score / maxScore) * 100);

  const fixes = checks
    .filter((c) => !c.passed)
    .sort((a, b) => {
      const priorityOrder = { high: 0, medium: 1, low: 2 };
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    })
    .map((c) => '[' + c.priority.toUpperCase() + '] ' + c.name + ': ' + c.detail);

  return {
    url,
    score,
    maxScore,
    percentage,
    categories,
    checks,
    fixes,
    grade: calculateGrade(percentage),
  };
}
