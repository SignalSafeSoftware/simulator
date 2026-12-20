import { defineConfig } from 'vite';

import { lucideClient } from './lucideClient.ts';

export default defineConfig({
    plugins: [lucideClient()],
    // Relative assets work at both /simulator-device/ and a custom domain root.
    base: './',
    build: {
        rolldownOptions: {
            output: {
                codeSplitting: {
                    includeDependenciesRecursively: false,
                    groups: [
                        // Keep the original data URLs for offline photo details and backups.
                        { name: 'photos', test: /\/photos\/.*\.jpg/, maxSize: 400_000 },
                        { name: 'react', test: /node_modules\/(?:react|react-dom|scheduler)\// },
                        { name: 'phone-numbers', test: /node_modules\/libphonenumber-js\// },
                    ],
                },
            },
        },
    },
});
