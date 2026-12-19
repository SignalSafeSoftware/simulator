// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { simulatorEnglish } from '../src/i18n/catalog.js';
import React from 'react';
import { describe, expect, it } from 'vitest';
import UnsupportedScreenFallback from '../src/UnsupportedScreenFallback';

describe('UnsupportedScreenFallback', () => {
    it('renders learner-safe copy by default', () => {
        const filled = render(
            React.createElement(UnsupportedScreenFallback, {
                app: 'phone',
                screen: 'mystery',
            }),
        );

        const text = filled.container.textContent;
        expect(text).toContain(simulatorEnglish['fallback.learner_unsupported_screen_message']);
        expect(text).not.toContain('App: phone');
        expect(text).not.toContain('Screen: mystery');
        expect(filled.getByTestId('simulator-unsupported-screen').getAttribute('role')).toBe(
            'alert',
        );
    });

    it('renders app and screen when showDiagnostics is true', () => {
        const filled = render(
            React.createElement(UnsupportedScreenFallback, {
                app: 'phone',
                screen: 'mystery',
                showDiagnostics: true,
            }),
        );
        const empty = render(
            React.createElement(UnsupportedScreenFallback, {
                app: 'email',
                screen: '',
                showDiagnostics: true,
            }),
        );

        expect(filled.container.textContent).toContain('App: phone');
        expect(filled.container.textContent).toContain('Screen: mystery');
        expect(empty.container.textContent).toContain('Screen: (empty)');
    });
});
