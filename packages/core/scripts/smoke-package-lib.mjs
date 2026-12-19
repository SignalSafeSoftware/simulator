import { verifyTarballContents, runExampleChecks } from './smoke-package-checks.mjs';
import path from 'node:path';

import { createSmokeTest } from '../../../scripts/smoke-consumer.mjs';

export const runSmokePackage = createSmokeTest(path.resolve(import.meta.dirname, '..'), {
    verifyTarballContents,
    runExampleChecks,
});
