#!/usr/bin/env bun
import { audit } from '@geo-auditor/core';

const args = process.argv.slice(2);
let url = args.find((a) => !a.startsWith('--')) ?? '';
if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url;

if (!url) {
  console.log('Usage: geo-auditor <url>');
  console.log('Example: geo-auditor https://lionparcel.com');
  process.exit(1);
}

const report = await audit(url);

console.log('\n🔍 GEO Auditor — scanning ' + report.url + '\n');

// Category scores
console.log('Category Scores:');
for (const cat of report.categories) {
  const bar = '█'.repeat(Math.round(cat.percentage / 10)) + '░'.repeat(10 - Math.round(cat.percentage / 10));
  console.log('  ' + cat.name.padEnd(20) + bar + ' ' + cat.score + '/' + cat.maxScore + ' (' + cat.percentage + '%)');
}

console.log('\nOverall: ' + report.score + '/' + report.maxScore + ' (' + report.percentage + '%) — Grade: ' + report.grade);

// Detailed checks
console.log('\nDetailed Checks:');
for (const cat of report.categories) {
  console.log('\n  [' + cat.name + ']');
  for (const c of cat.checks) {
    const icon = c.passed ? '✅' : '❌';
    console.log('    ' + icon + ' ' + c.name + ' (' + c.weight + 'pts) — ' + c.detail);
  }
}

// Priority fixes
if (report.fixes.length > 0) {
  console.log('\n⚠️  Priority fixes (sorted by priority):');
  for (const f of report.fixes) {
    console.log('   - ' + f);
  }
} else {
  console.log('\n✅ All checks passed! Perfect GEO score.');
}

// How to fix
const failedWithFix = report.checks.filter((c) => !c.passed && c.howToFix);
if (failedWithFix.length > 0) {
  console.log('\n📋 How to fix:');
  for (const c of failedWithFix) {
    console.log('\n  [' + c.priority.toUpperCase() + '] ' + c.name);
    console.log('  ' + (c.howToFix ?? '').split('\n').join('\n  '));
  }
}
