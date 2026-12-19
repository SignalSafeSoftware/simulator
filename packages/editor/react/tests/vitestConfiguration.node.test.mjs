import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import configuration from "../vitest.config.ts";

test("keeps source ownership and complete per-file coverage in the actual test configuration", () => {
    assert.deepEqual(configuration.resolve.dedupe, ["react", "react-dom"]);
    const aliases = new Map(
        configuration.resolve.alias.map(({ find, replacement }) => [find, replacement]),
    );
    assert.equal(
        aliases.get("@signalsafe/simulator-editor-react/SimulatorEditor"),
        fileURLToPath(new URL("../src/shell/SimulatorEditor", import.meta.url)),
    );
    assert.equal(aliases.has("@signalsafe/simulator-editor-react/styles.css"), false);
    for (const [name, source] of aliases) {
        assert.ok(existsSync(source + ".ts") || existsSync(source + ".tsx"), name);
    }
    assert.deepEqual(configuration.test.coverage.thresholds, {
        perFile: true,
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100,
    });
});
