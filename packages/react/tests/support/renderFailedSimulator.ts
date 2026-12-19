import { render } from '@testing-library/react';
import { createElement } from 'react';
import { expect, vi } from 'vitest';
import SimulatorErrorBoundary, {
    type SimulatorErrorBoundaryProps,
} from '../../src/SimulatorErrorBoundary.js';

export function renderFailedSimulator(options: Omit<SimulatorErrorBoundaryProps, 'children'> = {}) {
    const failure = new Error('internal reducer dispatch failed at src/state/foo.ts:42');
    function Boom(): never {
        throw failure;
    }

    const onCaughtError = vi.fn();
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
        const view = render(
            createElement(SimulatorErrorBoundary, { ...options, children: createElement(Boom) }),
            { onCaughtError },
        );
        expect(onCaughtError).toHaveBeenCalledExactlyOnceWith(
            failure,
            expect.objectContaining({ componentStack: expect.stringContaining('Boom') }),
        );
        expect(errors).toHaveBeenCalledExactlyOnceWith(
            '[Simulator] Render error:',
            failure,
            expect.stringContaining('Boom'),
        );
        return view;
    } finally {
        errors.mockRestore();
    }
}
