// @vitest-environment jsdom
import { render, act, fireEvent } from '@testing-library/react';
import type { PhoneSimulatorShellProps } from '../src/shell/PhoneSimulatorShell.js';
import type { SimulatorRenderContext } from '../src/screenRegistry/types.js';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

const mockState = vi.hoisted(() => ({
    latestShellProps: null as PhoneSimulatorShellProps | null,
    latestRenderContext: null as SimulatorRenderContext | null,
}));

vi.mock('../src/shell/PhoneSimulatorShell.js', () => ({
    default: (props: PhoneSimulatorShellProps) => {
        mockState.latestShellProps = props;
        return null;
    },
}));

vi.mock('../src/developer-tools/SimulatorDeveloperToolsPanel.js', () => ({
    default: () => null,
}));

vi.mock('../src/views/contacts/ContactsView.js', () => ({
    default: () => null,
}));

vi.mock('../src/screenRegistry/registry.js', () => ({
    renderActiveScreen: (_app: string, ctx: SimulatorRenderContext) => {
        mockState.latestRenderContext = ctx;
        return null;
    },
}));

vi.mock('../src/SimulatorErrorBoundary.js', () => ({
    default: ({ children }: { children: React.ReactNode }) => children,
}));

vi.mock('../src/UnsupportedScreenFallback.js', () => ({
    default: () => null,
}));

vi.mock('../src/utils/navigation/screenMetadata.js', () => ({
    getScreenMetadata: () => ({ app: 'phone', screen: 'history', label: 'History' }),
}));

vi.mock('../src/utils/payload/simulatorCapabilities.js', () => ({
    getSimulatorCapabilities: () => ({ phone: {} }),
}));

vi.mock('../src/utils/navigation/phoneLocalNavItems.js', () => ({
    getPhoneLocalNavItems: () => [
        { id: 'history', label: 'History', icon: 'H' },
        { id: 'contacts', label: 'Contacts', icon: 'C' },
        { id: 'back', label: 'Back', icon: 'B' },
    ],
}));

import SimulatorWithSession from '../src/SimulatorWithSession';

function createState(overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return {
        payload: {
            channel: 'email',
            contacts: [],
            browser: { pages: [], defaultPageId: 'landing' },
            email: { inbox: [], selectedMessageId: null, selectedMessage: null },
            ...((overrides.payload as Record<string, unknown> | undefined) ?? {}),
        },
        view: {
            activeApp: 'phone',
            showPrimaryMenu: false,
            phone: { screen: 'history', stack: [], chosenIndex: null },
            email: { screen: 'list', stack: [], selectedMessageId: null },
            messages: { screen: 'threads', stack: [], visibleCount: 0 },
            internet: { screen: 'landing', stack: [] },
            home: { screen: 'home' },
            contactsPanelOpen: false,
            contactsSearchQuery: '',
            actionHistory: [],
            ...((overrides.view as Record<string, unknown> | undefined) ?? {}),
        },
    };
}

describe('SimulatorWithSession', () => {
    it('maps phone detail screens to the expected secondary menu tab', () => {
        mockState.latestShellProps = null;

        render(
            React.createElement(SimulatorWithSession, {
                state: createState({
                    view: {
                        activeApp: 'phone',
                        showPrimaryMenu: false,
                        phone: { screen: 'add_contact', stack: [], chosenIndex: null },
                    },
                }) as never,
                dispatch: vi.fn(),
            }),
        );

        const secondaryMenu = capturedSecondaryMenu();
        expect(secondaryMenu.activeId).toBe('contacts');
    });

    it('uses the prior email stack entry as the secondary menu active item', () => {
        mockState.latestShellProps = null;

        render(
            React.createElement(SimulatorWithSession, {
                state: createState({
                    view: {
                        activeApp: 'email',
                        showPrimaryMenu: false,
                        email: { screen: 'detail', stack: ['outbox'], selectedMessageId: 'm1' },
                    },
                }) as never,
                dispatch: vi.fn(),
            }),
        );

        const secondaryMenu = capturedSecondaryMenu();
        expect(secondaryMenu.activeId).toBe('outbox');
    });

    it('renders keyboard shortcuts in a native dialog when enabled and opened', () => {
        const view = render(
            React.createElement(SimulatorWithSession, {
                state: createState() as never,
                dispatch: vi.fn(),
                developerTools: {
                    enabled: true,
                    sections: { shortcuts: true },
                },
            }),
        );

        fireEvent.click(view.getByRole('button', { name: 'Keyboard shortcuts' }));
        expect(view.getByRole('dialog', { name: 'Simulator keyboard shortcuts' })).toHaveProperty(
            'open',
            true,
        );
    });

    it('ignores submit-form navigation when the current page target is missing and ignores invalid email selections', async () => {
        const dispatch = vi.fn();
        const onSimulatorEvent = vi.fn();
        mockState.latestRenderContext = null;

        render(
            React.createElement(SimulatorWithSession, {
                state: createState({
                    payload: {
                        browser: {
                            pages: [{ id: 'landing', submitTargetPageId: 'missing-target' }],
                            defaultPageId: 'landing',
                        },
                        email: {
                            inbox: [{ id: 'm1', subject: 'Inbox', from: 'sender@example.test' }],
                            selectedMessageId: null,
                            selectedMessage: null,
                        },
                    },
                    view: {
                        activeApp: 'internet',
                        internet: { screen: 'landing', stack: [] },
                    },
                }) as never,
                dispatch,
                onSimulatorEvent,
            }),
        );

        const renderContext = capturedRenderContext();

        await act(async () => {
            renderContext.onAction({ type: 'submit_form' });
            renderContext.onSelectEmail('missing-message');
        });

        expect(dispatch).toHaveBeenCalledWith({
            type: 'SIMULATOR_ACTION',
            action: { type: 'submit_form' },
        });
        expect(dispatch).not.toHaveBeenCalledWith({
            type: 'BROWSER_SCREEN',
            screen: 'missing-target',
        });
        expect(dispatch).not.toHaveBeenCalledWith({
            type: 'SELECT_EMAIL',
            messageId: 'missing-message',
        });
        expect(onSimulatorEvent).toHaveBeenCalledWith(
            expect.objectContaining({ kind: 'form_submitted' }),
        );
        expect(onSimulatorEvent).not.toHaveBeenCalledWith(
            expect.objectContaining({
                kind: 'screen_viewed',
                app: 'internet',
                screen: 'missing-target',
            }),
        );
    });
});

function capturedSecondaryMenu() {
    const menu = mockState.latestShellProps?.secondaryMenu;
    if (!menu) throw new Error('Expected the shell to receive a secondary menu');
    return menu;
}
function capturedRenderContext() {
    const context = mockState.latestRenderContext;
    if (!context) throw new Error('Expected a render context');
    return context;
}
