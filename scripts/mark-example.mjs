// Notes down fingerprints of the invented family, so that a build can refuse it in a real one. Run this after changing example/.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, marksOf } from './lib/family.mjs';
writeFileSync(join(root, 'scripts', 'lib', 'example-marks.json'), JSON.stringify(marksOf(join(root, 'example')), null, 1) + '\n');
console.log('Updated scripts/lib/example-marks.json');
