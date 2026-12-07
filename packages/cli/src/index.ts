#!/usr/bin/env bun
import { audit } from '@geo-auditor/core';

const args = process.argv.slice(2);
const url = args.find((a) => !a.startsWith('--')) ?? '';
const generateLlms = args.includes('--generate-llms');

if (!url) {
  console.log('Usage: geo-auditor <url> [--generate-llms]');
  console.log('Example: geo-auditor https://lionparcel.com --generate-llms');
  process.exit(1);
}

const report = await audit(url, generateLlms);

console.log('\n🔍 GEO Auditor — scanning ' + report.url + '\n');
console.log('Checks:');
for (const c of report.checks) {
  const icon = c.passed ? '✅' : '❌';
  console.log('  ' + icon + ' ' + c.name + ' (' + c.weight + 'pts) — ' + c.detail);
}

console.log('\nGEO Score: ' + report.score + '/' + report.maxScore + ' (' + report.percentage + '%)');

if (report.score < report.maxScore * 0.6) {
  console.log('\n⚠️  GEO score below 60%. Priority fixes:');
  for (const f of report.fixes) {
    console.log('   - ' + f);
  }
} else {
  console.log('\n✅ GEO score is good. Consider adding more structured data and content.');
}

if (report.llmsTxt) {
  console.log('\n--- Generated llms.txt ---');
  console.log(report.llmsTxt);
  console.log('--- End ---');
  console.log('\nSave this as /llms.txt in your public directory.');
}
