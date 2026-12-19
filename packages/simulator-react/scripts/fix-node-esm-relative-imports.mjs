import { fileURLToPath } from 'node:url';
import { fixNodeEsmRelativeImports } from './node-esm.mjs';

fixNodeEsmRelativeImports(fileURLToPath(new URL('../dist', import.meta.url)));
