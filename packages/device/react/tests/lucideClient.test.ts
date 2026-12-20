import { expect, it } from 'vitest';
import { lucideClient } from '../docs/examples/local-apps/lucideClient.js';

it('preserves one Lucide client boundary per affected chunk, including after a rebuild', () => {
    const plugin = lucideClient();
    const icon = '/node_modules/lucide-react/dist/esm/Icon.mjs';
    const context = '/node_modules/lucide-react/dist/esm/context.mjs';
    const other = '/node_modules/other/dist/esm/Icon.mjs';
    const source = '"use strict";\n"use client";\nexport const text = "use client";';
    for (const id of [icon, context]) {
        expect(plugin.transform(source, id)?.code).toBe(
            '"use strict";\n\nexport const text = "use client";',
        );
    }
    expect(plugin.transform(source, other)).toBeUndefined();
    expect(plugin.renderChunk('app()', { moduleIds: [other] })).toBeUndefined();
    expect(plugin.renderChunk('app()', { moduleIds: [other, icon, context] })?.code).toBe(
        '"use client";\napp()',
    );
    expect(plugin.transform('export const text = "use client";', icon)).toBeUndefined();
    expect(plugin.renderChunk('app()', { moduleIds: [icon] })).toBeUndefined();
});
