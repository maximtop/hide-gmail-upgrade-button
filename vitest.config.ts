/**
 * @file Vitest configuration.
 */

import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        include: ['tests/**/*.test.ts'],
        setupFiles: ['tests/setup.ts'],
        environmentOptions: {
            happyDOM: {
                settings: {
                    // Pages under test link a stylesheet that exists only in a build.
                    disableCSSFileLoading: true,
                    handleDisabledFileLoadingAsSuccess: true,
                },
            },
        },
    },
});
