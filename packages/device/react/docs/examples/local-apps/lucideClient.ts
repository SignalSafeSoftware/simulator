// Rolldown drops module directives when bundling. Carry Lucide's client boundary
// to the start of each chunk that actually contains one of its client modules.
export function lucideClient() {
    const clients = new Set<string>();
    const directive = '"use client";';
    return {
        name: 'lucide-client-boundary',
        apply: 'build' as const,
        transform(code: string, id: string) {
            if (!/[/\\]lucide-react[/\\]dist[/\\]esm[/\\](?:Icon|context)\.mjs$/.test(id)) return;
            clients.delete(id);
            if (!code.startsWith(`"use strict";\n${directive}`)) return;
            clients.add(id);
            return { code: code.replace(directive, ''), map: null };
        },
        renderChunk(code: string, chunk: { moduleIds: readonly string[] }) {
            if (chunk.moduleIds.some((id) => clients.has(id))) {
                return { code: `${directive}\n${code}`, map: null };
            }
        },
    };
}
