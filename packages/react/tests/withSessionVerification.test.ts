// @vitest-environment jsdom
import { render, act } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { createState, mockState } from './support/withSessionSupport';
import SimulatorWithSession from '../src/SimulatorWithSession';

describe('SimulatorWithSession verification contexts', () => {
    it('uses app-specific verification context when the contacts modal is open', async () => {
        const dispatch = vi.fn();

        const view = render(
            React.createElement(SimulatorWithSession, {
                state: createState({
                    view: {
                        activeApp: 'messages',
                        contactsPanelOpen: true,
                        messages: { screen: 'thread_detail', stack: [], visibleCount: 0 },
                    },
                }),
                dispatch,
            }),
        );
        expect(mockState.latestContactsProps?.verificationContext).toEqual({
            name: 'Security Team',
            number: '+15550000002',
        });

        view.rerender(
            React.createElement(SimulatorWithSession, {
                state: createState({
                    view: { activeApp: 'phone', contactsPanelOpen: true },
                }),
                dispatch,
            }),
        );
        expect(mockState.latestContactsProps?.verificationContext).toEqual({
            name: 'Caller',
            number: '+15550000003',
        });

        view.rerender(
            React.createElement(SimulatorWithSession, {
                state: createState({
                    view: {
                        activeApp: 'email',
                        contactsPanelOpen: true,
                        email: { screen: 'detail', stack: ['list'], selectedMessageId: 'm1' },
                    },
                }),
                dispatch,
            }),
        );
        expect(mockState.latestContactsProps?.verificationContext).toEqual({
            name: 'alerts@example.test',
        });

        view.rerender(
            React.createElement(SimulatorWithSession, {
                state: createState({
                    view: {
                        activeApp: 'email',
                        showPrimaryMenu: false,
                        email: { screen: 'detail', stack: ['trash'], selectedMessageId: 'm1' },
                    },
                }),
                dispatch,
            }),
        );
        const emailSecondaryMenu = mockState.latestShellProps?.secondaryMenu;
        if (!emailSecondaryMenu) throw new Error('Missing secondary menu');
        expect(emailSecondaryMenu.activeId).toBe('trash');
        await act(async () => {
            emailSecondaryMenu.onSelect('outbox');
            emailSecondaryMenu.onSecondaryBack();
        });
        expect(dispatch).toHaveBeenCalledWith({
            type: 'NAV_LOCAL',
            app: 'email',
            screen: 'outbox',
        });
        expect(dispatch).toHaveBeenCalledWith({ type: 'BACK' });

        expect(mockState.latestDeveloperPanelProps?.payload).toBeTypeOf('object');
        expect(mockState.latestDeveloperPanelProps?.timelineEntries).toBeUndefined();
    });

    it('covers null verification contexts, unsupported fallback, and shell prop passthrough', () => {
        const dispatch = vi.fn();
        const exitLink = React.createElement('a', { href: '/leave' }, 'Leave');

        const view = render(
            React.createElement(SimulatorWithSession, {
                state: createState({
                    payload: {
                        sms: {
                            thread: { messages: [{ from: 'them', text: 'Hello' }] },
                            visibleMessageCount: 0,
                        },
                        phone: { content: null },
                        email: {
                            inbox: [],
                            selectedMessageId: 'missing',
                            selectedMessage: { subject: 'Alert', from: '', body: 'Body' },
                        },
                    },
                    view: {
                        activeApp: 'home',
                        showPrimaryMenu: true,
                        home: { screen: 'home' },
                        contactsPanelOpen: true,
                    },
                }),
                dispatch,
                exitLink,
                compact: true,
                developerTools: { enabled: false },
            }),
        );

        expect(mockState.latestContactsProps?.verificationContext).toBeNull();
        expect(mockState.latestShellProps?.exitSlot).toBe(exitLink);
        expect(mockState.latestShellProps?.exitTo).toBeUndefined();
        expect(mockState.latestShellProps?.compact).toBe(true);
        expect(mockState.latestShellProps?.hideBottomNav).toBe(false);
        expect(mockState.latestShellProps?.secondaryMenu).toBeUndefined();
        expect(view.container.textContent).toContain('home:home');
    });
});
