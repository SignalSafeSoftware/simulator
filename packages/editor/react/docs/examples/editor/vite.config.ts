import { defineConfig } from "vite";
import { lucideClient } from "../../../../../device/react/docs/examples/local-apps/lucideClient.ts";

export default defineConfig({
    plugins: [lucideClient()],
    base: process.env.PAGES_BASE ?? "/",
    build: {
        rolldownOptions: {
            output: {
                strictExecutionOrder: true,
                codeSplitting: {
                    includeDependenciesRecursively: false,
                    groups: [
                        { name: "react", test: /node_modules\/(?:react|react-dom|scheduler)\// },
                        { name: "vendor", test: /node_modules\//, maxSize: 550_000 },
                    ],
                },
            },
        },
        outDir: "dist",
    },
});
