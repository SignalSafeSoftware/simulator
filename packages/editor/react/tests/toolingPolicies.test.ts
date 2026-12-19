// @vitest-environment node
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";

const root = fileURLToPath(new URL("../", import.meta.url));

afterEach(() => {
    vi.restoreAllMocks();
    vi.doUnmock("node:fs");
    vi.unstubAllEnvs();
    vi.resetModules();
});

async function runScript(name: string, files: Readonly<Record<string, string>>) {
    vi.resetModules();
    vi.doMock("node:fs", () => ({
        readFileSync: (path: string | URL) => {
            const fullPath = path instanceof URL ? fileURLToPath(path) : path;
            const entry = Object.entries(files).find(([key]) => resolve(root, key) === fullPath);
            if (!entry) throw new Error(`Unexpected fixture read: ${fullPath}`);
            return entry[1];
        },
    }));
    return import(new URL(`../scripts/${name}.mjs`, import.meta.url).href);
}

describe("local artifact integrity", () => {
    it("accepts a registry-only manifest with absent optional groups", async () => {
        const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
        await runScript("check-package-artifacts", { "package.json": '{"name":"fixture"}' });
        expect(log).toHaveBeenCalledWith("Verified 0 local artifacts for fixture.");
    });

    it("verifies each managed local artifact once across dependency groups", async () => {
        const content = "fixture archive";
        const hash = createHash("sha256").update(content).digest("hex");
        const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
        await runScript("check-package-artifacts", {
            "package.json": JSON.stringify({
                name: "fixture",
                dependencies: { a: "file:vendor/npm/a.tgz", registry: "^1.0.0" },
                devDependencies: { duplicate: "file:vendor/npm/a.tgz" },
                resolutions: { also: "file:vendor/npm/a.tgz" },
            }),
            "vendor/npm/manifest.json": JSON.stringify({ "vendor/npm/a.tgz": hash }),
            "vendor/npm/a.tgz": content,
        });
        expect(log).toHaveBeenCalledWith("Verified 1 local artifacts for fixture.");
    });

    it.each([
        { range: "file:outside.tgz", manifest: {}, message: "Unmanaged local artifact" },
        {
            range: "file:vendor/npm/a.tgz",
            manifest: {},
            message: "Missing or changed artifact checksum",
        },
        {
            range: "file:vendor/npm/a.tgz",
            manifest: {
                "vendor/npm/a.tgz": createHash("sha256").update("archive").digest("hex"),
                "vendor/npm/stale.tgz": "unused",
            },
            message: "Stale artifact manifest entry",
        },
    ])("rejects $message", async ({ range, manifest, message }) => {
        await expect(
            runScript("check-package-artifacts", {
                "package.json": JSON.stringify({ dependencies: { a: range } }),
                "vendor/npm/manifest.json": JSON.stringify(manifest),
                "vendor/npm/a.tgz": "archive",
            }),
        ).rejects.toThrow(message);
    });

    it("prohibits local dependencies in release mode while accepting registry dependencies", async () => {
        const previous = [...process.argv];
        vi.spyOn(console, "log").mockImplementation(() => undefined);
        process.argv.push("--release");
        try {
            await expect(
                runScript("check-package-artifacts", {
                    "package.json": JSON.stringify({
                        dependencies: { a: "file:vendor/npm/a.tgz" },
                    }),
                }),
            ).rejects.toThrow("must be replaced with published versions");
            await runScript("check-package-artifacts", {
                "package.json": JSON.stringify({ dependencies: { a: "^1.0.0" } }),
            });
        } finally {
            process.argv.splice(0, process.argv.length, ...previous);
        }
    });
});

describe("release and build configuration", () => {
    it.each(["0.1.5", "12.34.56"])("accepts the release version %s", async (version) => {
        await runScript("check-release", { "package.json": JSON.stringify({ version }) });
    });

    it.each(["0.1.5-local.1", "01.2.3", "v1.2.3"])(
        "rejects candidate version %s",
        async (version) => {
            await expect(
                runScript("check-release", {
                    "package.json": JSON.stringify({ version }),
                }),
            ).rejects.toThrow("publishing requires an explicitly authorized release version");
        },
    );

    it.each([undefined, "/editor/"])("uses the configured Pages base %s", async (base) => {
        vi.stubEnv("PAGES_BASE", base);
        const config = await import("../docs/examples/editor/vite.config");
        expect(config.default).toMatchObject({
            base: base ?? "/",
            build: { outDir: "dist", rolldownOptions: { output: { strictExecutionOrder: true } } },
        });
    });
});
