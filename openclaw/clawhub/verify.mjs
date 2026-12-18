import { readFileSync } from 'node:fs';
import { verifyAndDeduplicateFindings } from '../../lib/review-precision.ts';

const findings = JSON.parse(readFileSync(0, 'utf8'));
if (!Array.isArray(findings)) throw new Error('Expected a JSON array of findings');
console.log(JSON.stringify(verifyAndDeduplicateFindings(findings, {
  repoRoot: process.cwd(), sandboxReadOnly: true
})));
