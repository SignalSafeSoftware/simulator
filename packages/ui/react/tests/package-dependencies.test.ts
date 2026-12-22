import { it } from 'vitest';
import { checkDependencies } from '../../../../tests/package-dependencies';

it('declares all built runtime dependencies and keeps Bootstrap external', () => {
    checkDependencies(new URL('../', import.meta.url));
});
