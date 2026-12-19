// @vitest-environment jsdom
import { render, fireEvent } from '@testing-library/react';
import { createPayload } from './support/createPayload.js';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { getInitialSessionState } from '../src/state/simulatorSessionInitialState.js';
import { minimalPhoneWorld } from './support/fixtureWorlds';
import { collectBootstrapViolations } from './bootstrapClassDenylist';
vi.mock('../src/shell/PhoneSimulatorShell.js', () => ({
    default: ({ children }: { children?: React.ReactNode }) =>
        React.createElement('div', { 'data-testid': 'simulator-shell' }, children),
}));
vi.mock('../src/developer-tools/SimulatorDeveloperToolsPanel.js', () => ({
    default: () => null,
}));
vi.mock('../src/views/contacts/ContactsView.js', () => ({
    default: () =>
        React.createElement('div', { 'data-testid': 'default-contacts-view' }, 'default'),
}));
import SimulatorWithSession from '../src/SimulatorWithSession';
describe('SimulatorWithSession render slots', () => {
    it('passes renderChoice to the active screen and allows host-owned choice UI', () => {
        const renderChoice = vi.fn((choice) =>
            React.createElement(
                'button',
                {
                    type: 'button',
                    'data-testid': 'host-choice',
                    onClick: choice.onClick,
                },
                choice.label,
            ),
        );
        const dispatch = vi.fn();
        const state = getInitialSessionState(minimalPhoneWorld());
        const view = render(
            React.createElement(SimulatorWithSession, {
                state,
                dispatch,
                renderChoice,
            }),
        );
        expect(renderChoice).toHaveBeenCalled();
        const hostChoices = view.getAllByTestId('host-choice');
        expect(hostChoices.length).toBeGreaterThanOrEqual(1);
        expect(hostChoices.some((node) => node.textContent === 'ANSWER')).toBe(true);
        expect(collectBootstrapViolations(view.container)).toEqual([]);
    });
    it('passes renderFeedback to browser screens and allows host-owned feedback UI', () => {
        const renderFeedback = vi.fn((feedback) =>
            React.createElement('div', { 'data-testid': 'host-feedback' }, feedback.message),
        );
        const dispatch = vi.fn();
        const state = getInitialSessionState(
            createPayload({
                channel: 'browser',
                templateKey: 'browser-warning',
                name: 'Browser warning',
                topicTags: [],
                runId: null,
                attemptId: null,
                entryPoint: { app: 'internet', screen: 'landing' },
                browser: {
                    defaultPageId: 'landing',
                    pages: [
                        {
                            id: 'landing',
                            url: 'https://example.test',
                            title: 'Landing',
                            layout: 'content',
                            content: 'Page body',
                            warningBanner: 'Verify the sender before clicking.',
                        },
                    ],
                },
            }),
        );
        const view = render(
            React.createElement(SimulatorWithSession, {
                state,
                dispatch,
                renderFeedback,
            }),
        );
        expect(renderFeedback).toHaveBeenCalledWith(
            expect.objectContaining({ message: 'Verify the sender before clicking.' }),
        );
        expect(view.getByTestId('host-feedback')).toBeDefined();
    });
    it('keeps the default contact overlay exit in a footer with the original toggle action', () => {
        const dispatch = vi.fn();
        const state = getInitialSessionState(minimalPhoneWorld());
        state.view.contactsPanelOpen = true;
        const view = render(React.createElement(SimulatorWithSession, { state, dispatch }));
        const close = view.getByRole('button', { name: 'Close' });
        expect(close.closest('.simulator-modal__footer')).not.toBeNull();
        fireEvent.click(close);
        expect(dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_CONTACTS_PANEL' });
    });
    it('uses renderContactsOverlay instead of the default contacts view', () => {
        const renderContactsOverlay = vi.fn(({ contacts, onClose }) =>
            React.createElement(
                'div',
                { 'data-testid': 'host-contacts-overlay' },
                `${contacts.length} contacts`,
                React.createElement('button', { type: 'button', onClick: onClose }, 'Close'),
            ),
        );
        const dispatch = vi.fn();
        const state = getInitialSessionState(minimalPhoneWorld());
        state.view.contactsPanelOpen = true;
        const view = render(
            React.createElement(SimulatorWithSession, {
                state,
                dispatch,
                renderContactsOverlay,
            }),
        );
        expect(renderContactsOverlay).toHaveBeenCalledWith(
            expect.objectContaining({
                contacts: expect.any(Array),
                onClose: expect.any(Function),
            }),
        );
        expect(view.getByTestId('host-contacts-overlay')).toBeDefined();
        expect(view.queryAllByTestId('default-contacts-view')).toHaveLength(0);
    });
    it('passes renderIncomingCallExtra to the phone incoming_call screen', () => {
        const renderIncomingCallExtra = vi.fn(() =>
            React.createElement(
                'div',
                { 'data-testid': 'host-incoming-call-extra' },
                'Previous calls',
            ),
        );
        const dispatch = vi.fn();
        const state = getInitialSessionState(
            createPayload({
                ...minimalPhoneWorld(),
                phone: {
                    content: {
                        transcript: 'Incoming call.',
                        choices: [],
                        caller_name: 'Alice Chen',
                        phone_number: '+1 (555) 100-2000',
                    },
                    chosenIndex: null,
                    callHistory: [
                        {
                            id: 'ph1',
                            number: '+1-555-100-2000',
                            name: 'Alice Chen',
                            kind: 'incoming',
                            timestamp: 'Today 9:15 AM',
                        },
                    ],
                },
            }),
        );
        state.view.activeApp = 'phone';
        state.view.phone.screen = 'incoming_call';
        const view = render(
            React.createElement(SimulatorWithSession, {
                state,
                dispatch,
                renderIncomingCallExtra,
            }),
        );
        expect(renderIncomingCallExtra).toHaveBeenCalledWith(
            expect.objectContaining({
                state,
                dispatch,
                content: expect.objectContaining({ caller_name: 'Alice Chen' }),
                callHistory: expect.arrayContaining([expect.objectContaining({ id: 'ph1' })]),
            }),
        );
        expect(view.getByTestId('host-incoming-call-extra')).toBeDefined();
        expect(view.getByTestId('phone-incoming-call-extra')).toBeDefined();
    });
});
