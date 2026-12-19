// @vitest-environment jsdom
import { render, fireEvent } from '@testing-library/react';
import { simulatorEnglish } from '../src/i18n/catalog.js';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderFailedSimulator } from './support/renderFailedSimulator.js';
import UnsupportedScreenFallback from '../src/UnsupportedScreenFallback';

describe('learner-safe simulator errors', () => {
    it('SimulatorErrorBoundary logs render errors but hides the message and stack by default', () => {
        const renderer = renderFailedSimulator();
        const text = renderer.container.textContent;
        expect(text).toContain(simulatorEnglish['fallback.learner_simulator_error_message']);
        expect(text).not.toContain('internal reducer');
        expect(text).not.toContain('foo.ts');
        expect(renderer.queryAllByTestId('simulator-error-diagnostics-stack')).toHaveLength(0);
        renderer.unmount();
    });
    it('SimulatorErrorBoundary shows diagnostics when showDiagnostics is true', () => {
        const renderer = renderFailedSimulator({ showDiagnostics: true });
        const text = renderer.container.textContent;
        expect(text).toContain('internal reducer dispatch failed');
        expect(renderer.getByTestId('simulator-error-diagnostics-stack')).toBeInstanceOf(
            HTMLElement,
        );
        renderer.unmount();
    });
    it('UnsupportedScreenFallback hides app/screen ids by default', () => {
        const renderer = render(
            React.createElement(UnsupportedScreenFallback, {
                app: 'phone',
                screen: 'secret_internal_screen',
            }),
        );
        const text = renderer.container.textContent;
        expect(text).toContain(simulatorEnglish['fallback.learner_unsupported_screen_message']);
        expect(text).not.toContain('secret_internal_screen');
        expect(text).not.toContain('App:');
    });
    it('UnsupportedScreenFallback shows app/screen when showDiagnostics is true', () => {
        const renderer = render(
            React.createElement(UnsupportedScreenFallback, {
                app: 'phone',
                screen: 'mystery',
                showDiagnostics: true,
            }),
        );
        const text = renderer.container.textContent;
        expect(text).toContain('App: phone');
        expect(text).toContain('Screen: mystery');
    });
    it('renders fallback UI and calls onRetry when dismiss is clicked', () => {
        const onRetry = vi.fn();
        const renderer = renderFailedSimulator({ onRetry });
        const fallback = renderer.getByTestId('simulator-error-fallback');
        expect(fallback).toBeInstanceOf(HTMLElement);
        expect(renderer.container.textContent).not.toContain('internal reducer');
        fireEvent.click(renderer.getByRole('button', { name: 'Dismiss' }));
        expect(onRetry).toHaveBeenCalledTimes(1);
        renderer.unmount();
    });
});
