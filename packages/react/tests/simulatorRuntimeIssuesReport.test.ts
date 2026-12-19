// @vitest-environment jsdom
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { describe, expect, it } from 'vitest';
import SimulatorRuntimeIssuesReport from '../src/developer-tools/SimulatorRuntimeIssuesReport.js';

describe('SimulatorRuntimeIssuesReport', () => {
    it('renders the empty summary and empty-state text', () => {
        const renderer = render(
            React.createElement(SimulatorRuntimeIssuesReport, {
                issues: [],
                defaultExpanded: true,
            }),
        );

        const text = renderer.container.textContent;
        expect(text).toContain('Runtime issues— none');
        expect(text).toContain('No runtime issues detected.');
    });

    it('renders plural issue counts and node/choice locations', () => {
        const renderer = render(
            React.createElement(SimulatorRuntimeIssuesReport, {
                defaultExpanded: true,
                issues: [
                    {
                        severity: 'error',
                        message: 'Broken branch',
                        node_id: 'start',
                        choice_id: 'open',
                    },
                    { severity: 'warning', message: 'Dangling node', node_id: 'review' },
                ] as never,
            }),
        );

        const text = renderer.container.textContent;
        expect(text).toContain('Runtime issues— 2 issues, 1 error');
        expect(text).toContain('Broken branch (start / open)');
        expect(text).toContain('Dangling node (review)');
    });

    it('covers plural error summaries, fallback locations, and toggle behavior', () => {
        const renderer = render(
            React.createElement(SimulatorRuntimeIssuesReport, {
                className: 'custom-runtime-report',
                defaultExpanded: false,
                issues: [
                    { severity: 'error', message: 'Choice without node', choice_id: 'open' },
                    { severity: 'error', message: 'No location fields' },
                ] as never,
            }),
        );

        expect(renderer.getByTestId('simulator-runtime-issues-report').className).toContain(
            'custom-runtime-report',
        );
        expect(renderer.container.textContent).toContain('Runtime issues— 2 issues, 2 errors');

        fireEvent.click(renderer.getByRole('button'));

        const text = renderer.container.textContent;
        expect(text).toContain('Choice without node (node ? / open)');
        expect(text).toContain('No location fields');
        expect(text).not.toContain('No location fields (');
    });
});
