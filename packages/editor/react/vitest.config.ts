import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
import manifest from "./package.json" with { type: "json" };

export default defineConfig({
    resolve: {
        dedupe: ["react", "react-dom"],
        // Exercise the same public entry points as the isolated example, against this source tree.
        alias: Object.entries(manifest.exports).flatMap(([subpath, entry]) => {
            if (typeof entry === "string") return [];
            const source = entry.import.replace("./dist/", "./src/").replace(/\.js$/, "");
            return [
                {
                    find: manifest.name + subpath.slice(1),
                    replacement: fileURLToPath(new URL(source, import.meta.url)),
                },
            ];
        }),
    },
    test: {
        environment: "jsdom",
        setupFiles: ["./tests/setup.ts"],
        include: ["tests/**/*.test.{ts,tsx}"],
        coverage: {
            provider: "v8",
            thresholds: {
                perFile: true,
                statements: 100,
                branches: 100,
                functions: 100,
                lines: 100,
            },
            include: [
                "src/**/*.{ts,tsx}",
                "scripts/clean-dist.mjs",
                "scripts/check-package-artifacts.mjs",
                "scripts/check-release.mjs",
                "docs/examples/editor/src/**/*.{ts,tsx}",
                "docs/examples/editor/vite.config.ts",
            ],
            reporter: ["text", "json-summary", "lcov"],
        },
    },
});
