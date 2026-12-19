// @vitest-environment jsdom
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

import { getInitialSessionState } from '../src/state/simulatorSessionInitialState.js';
import {
    SIM_PHONE_CONTACT_DETAIL,
    SIM_PHONE_CONTACT_ROW,
} from '../src/ui/styles/semanticSimulatorClasses';
import { minimalPhoneWorld } from './support/fixtureWorlds';

vi.mock('../src/shell/PhoneSimulatorShell.js', () => ({
    default: ({ children }: { children?: React.ReactNode }) =>
        React.createElement('div', { 'data-testid': 'simulator-shell' }, children),
}));

vi.mock('../src/developer-tools/SimulatorDeveloperToolsPanel.js', () => ({
    default: () => null,
}));

import SimulatorWithSession from '../src/SimulatorWithSession';

describe('SimulatorWithSession host-owned phone contact detail', () => {
    it('passes hostOwnsPhoneContactDetail and onPhoneContactOpen to ContactsView on phone contacts screen', () => {
        const onPhoneContactOpen = vi.fn();
        const onSimulatorEvent = vi.fn();
        const dispatch = vi.fn();
        const state = getInitialSessionState(minimalPhoneWorld());
        state.view.activeApp = 'phone';
        state.view.phone.screen = 'contacts';
        state.view.showPrimaryMenu = true;

        const view = render(
            React.createElement(SimulatorWithSession, {
                state,
                dispatch,
                onSimulatorEvent,
                hostOwnsPhoneContactDetail: true,
                onPhoneContactOpen,
            }),
        );

        const row = view.getByRole('button', { name: /IT Helpdesk/ });
        expect(row.classList.contains(SIM_PHONE_CONTACT_ROW)).toBe(true);
        fireEvent.click(row);

        expect(onPhoneContactOpen).toHaveBeenCalledWith(
            expect.objectContaining({
                state,
                dispatch,
                contactId: 'c1',
                contact: expect.objectContaining({ id: 'c1', displayName: 'IT Helpdesk' }),
            }),
        );
        expect(view.container.querySelector('.' + SIM_PHONE_CONTACT_DETAIL)).toBeNull();
        expect(onSimulatorEvent).toHaveBeenCalled();
    });
});
