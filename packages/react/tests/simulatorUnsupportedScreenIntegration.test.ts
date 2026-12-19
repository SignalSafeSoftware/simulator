// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { simulatorEnglish } from '../src/i18n/catalog.js';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

import { getInitialSessionState } from '../src/state/simulatorSessionInitialState.js';

import { minimalPhoneWorld } from './support/fixtureWorlds';

vi.mock('../src/shell/PhoneSimulatorShell.js', () => ({
    default: ({ children }: { children?: React.ReactNode }) =>
        React.createElement('div', { 'data-testid': 'simulator-shell' }, children),
}));

vi.mock('../src/developer-tools/SimulatorDeveloperToolsPanel.js', () => ({
    default: () => null,
}));

vi.mock('../src/views/contacts/ContactsView.js', () => ({
    default: () => null,
}));

vi.mock('../src/screenRegistry/registry.js', () => ({
    renderActiveScreen: () => null,
}));

import SimulatorWithSession from '../src/SimulatorWithSession';

describe('SimulatorWithSession unsupported screen fallback', () => {
    it('shows learner-safe fallback copy when the screen registry returns null', () => {
        const dispatch = vi.fn();
        const state = getInitialSessionState(minimalPhoneWorld());

        const renderer = render(
            React.createElement(SimulatorWithSession, {
                state,
                dispatch,
            }),
        );

        const text = renderer.container.textContent;
        expect(text).toContain(simulatorEnglish['fallback.learner_unsupported_screen_message']);
        expect(text).not.toContain('incoming_call');
        expect(renderer.getByTestId('simulator-unsupported-screen')).toBeInstanceOf(HTMLElement);
    });
});
