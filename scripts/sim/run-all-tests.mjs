// One-command regression runner: discovers and runs every *-test.mjs in this dir,
// tallies assertions, and exits non-zero on any failure (CI-ready).
// Run: node scripts/sim/run-all-tests.mjs
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const dir = dirname(fileURLToPath(import.meta.url));
const tests = readdirSync(dir).filter((f) => f.endsWith('-test.mjs')).sort();

let totalPass = 0, totalFail = 0, suitesFailed = 0;
for (const t of tests) {
    try {
        const out = execFileSync('node', [join(dir, t)], { encoding: 'utf8' });
        const m = out.match(/(\d+) passed, (\d+) failed/);
        if (m) { totalPass += +m[1]; totalFail += +m[2]; }
        console.log(`  PASS  ${t.padEnd(24)} ${m ? m[0] : 'ran'}`);
    } catch (e) {
        suitesFailed++;
        console.log(`  FAIL  ${t}`);
        if (e.stdout) console.log(String(e.stdout).split('\n').filter((l) => l.includes('FAIL')).join('\n'));
    }
}
console.log(`\n${tests.length} suites · ${totalPass} assertions passed · ${totalFail} failed · ${suitesFailed} suites errored`);
process.exit(totalFail > 0 || suitesFailed > 0 ? 1 : 0);
