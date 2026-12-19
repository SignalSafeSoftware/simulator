// @vitest-environment jsdom
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import SimulatorBrowserChrome from '../src/apps/browser/SimulatorBrowserChrome.js';

describe('SimulatorBrowserChrome', () => {
    it('covers highlighted url rendering, title fallback, and nav button handlers', () => {
        const onBack = vi.fn();
        const onForward = vi.fn();
        const onRefresh = vi.fn();
        const onHome = vi.fn();

        const renderer = render(
            React.createElement(
                SimulatorBrowserChrome,
                {
                    title: '',
                    url: '',
                    urlHighlightSegments: [{ start: 20, end: 30 }],
                    onBack,
                    onForward,
                    onRefresh,
                    onHome,
                },
                React.createElement('div', null, 'Page body'),
            ),
        );

        expect(renderer.container.textContent).toContain('Web Page Title');
        expect(renderer.container.textContent).toContain('Page body');

        fireEvent.click(renderer.getByLabelText('Back page'));
        fireEvent.click(renderer.getByLabelText('Forward page'));
        fireEvent.click(renderer.getByLabelText('Refresh'));
        fireEvent.click(renderer.getByLabelText('Home'));

        expect(onBack).toHaveBeenCalledTimes(1);
        expect(onForward).toHaveBeenCalledTimes(1);
        expect(onRefresh).toHaveBeenCalledTimes(1);
        expect(onHome).toHaveBeenCalledTimes(1);
    });

    it('covers unhighlighted url rendering and repeated highlight key generation', () => {
        const renderer = render(
            React.createElement(SimulatorBrowserChrome, {
                title: 'Portal',
                url: 'https://evil.example.test/login',
                urlHighlightSegments: [
                    { start: 8, end: 12 },
                    { start: 21, end: 26 },
                ],
            }),
        );

        const highlighted = renderer.container.querySelectorAll('span[style*="background-color"]');
        expect(highlighted).toHaveLength(2);
        expect(renderer.container.textContent).toContain('Internet');
        expect(renderer.container.textContent).toContain('https://evil.example.test/login');
    });

    it('covers invalid highlight ranges that collapse back to plain text', () => {
        const renderer = render(
            React.createElement(SimulatorBrowserChrome, {
                title: 'Portal',
                url: 'https://example.test',
                urlHighlightSegments: [
                    { start: 10, end: 10 },
                    { start: 50, end: 60 },
                ],
            }),
        );

        const highlighted = renderer.container.querySelectorAll('span[style*="background-color"]');
        expect(highlighted).toHaveLength(0);
        expect(renderer.container.textContent).toContain('https://example.test');
    });
});

it('keeps the plain URL readable with explicitly empty highlights', () => {
    const renderer = render(
        React.createElement(SimulatorBrowserChrome, {
            title: 'Portal',
            url: 'https://example.test/plain',
            urlHighlightSegments: [],
        }),
    );
    expect(renderer.container.querySelector('input')?.value).toBe('https://example.test/plain');
    expect(renderer.container.querySelector('input')?.readOnly).toBe(true);
    expect(renderer.container.querySelectorAll('span[style*="background-color"]')).toHaveLength(0);
});
