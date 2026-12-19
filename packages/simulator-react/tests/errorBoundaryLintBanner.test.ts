// @vitest-environment jsdom
import { render, fireEvent, within } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderFailedSimulator } from './support/renderFailedSimulator.js';
import SimulatorLintBanner from '../src/developer-tools/SimulatorLintBanner.js';
import { SimulatorList, SimulatorListItem } from '../src/ui/lists/SimulatorList.js';

describe('error boundary and lint banner', () => {
    it('covers simulator error boundary fallback rendering and retry', () => {
        const onRetry = vi.fn();
        const renderer = renderFailedSimulator({
            fallbackTitle: 'Custom error',
            onRetry,
            showDiagnostics: true,
        });
        const text = renderer.container.textContent;
        expect(text).toContain('Custom error');
        expect(text).toContain('internal reducer dispatch failed');

        fireEvent.click(renderer.getByText('Dismiss'));
        expect(onRetry).toHaveBeenCalledTimes(1);
    });
    it('covers lint banner and simulator list components', () => {
        const bannerRenderer = render(
            React.createElement(SimulatorLintBanner, {
                warnings: [
                    { code: 'one', message: 'First warning', path: 'entry_point' },
                    { code: 'two', message: 'Second warning' },
                ],
            }),
        );
        expect(bannerRenderer.container.textContent).toContain('Template suggestions (2)');
        fireEvent.click(bannerRenderer.getByRole('button'));
        expect(bannerRenderer.getByTestId('simulator-lint-banner')).toBeInstanceOf(HTMLElement);
        const emptyBanner = render(
            React.createElement(SimulatorLintBanner, {
                warnings: [],
            }),
        );
        expect(emptyBanner.container.firstChild).toBeNull();
        const listRenderer = render(
            React.createElement(SimulatorList, {
                className: 'extra',
                children: React.createElement(SimulatorListItem, {
                    onClick: vi.fn(),
                    active: true,
                    variant: 'compact',
                    className: 'row-extra',
                    children: 'List entry',
                }),
            }),
        );
        expect(listRenderer.container.querySelector('ul')?.className).toContain('extra');
        expect(listRenderer.container.querySelector('li')?.className).toContain('row-extra');
        expect(within(listRenderer.container).getByRole('button').textContent).toBe('List entry');
    });
});
