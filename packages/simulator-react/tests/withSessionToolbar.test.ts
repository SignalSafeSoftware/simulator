// @vitest-environment jsdom
import { render, act, fireEvent } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { createState, mockState } from './support/withSessionSupport';
import SimulatorWithSession from '../src/SimulatorWithSession';

describe('SimulatorWithSession toolbar and nav graph', () => {
    it('covers app-specific null verification contexts, secondary menu ids, and toolbar toggles', () => {
        const dispatch = vi.fn();

        const view = render(
            React.createElement(SimulatorWithSession, {
                state: createState({
                    payload: {
                        sms: {
                            thread: { messages: [{ text: 'Hello' }] },
                            visibleMessageCount: 0,
                        },
                        phone: { content: null },
                        email: {
                            inbox: [{ id: 'm1', subject: 'Alert', from: '' }],
                            selectedMessageId: 'missing',
                            selectedMessage: { subject: 'Alert', from: '', body: 'Body' },
                        },
                    },
                    view: {
                        activeApp: 'messages',
                        showPrimaryMenu: false,
                        contactsPanelOpen: true,
                        messages: { screen: 'new_thread', stack: [], visibleCount: 0 },
                    },
                }),
                dispatch,
                developerTools: {
                    enabled: true,
                    defaultExpanded: false,
                    sections: {
                        summary: true,
                        reachability: false,
                        timeline: false,
                        navGraph: false,
                        snapshotExport: false,
                        shortcuts: false,
                        runtimeIssues: false,
                    },
                },
            }),
        );
        expect(mockState.latestContactsProps?.verificationContext).toBeNull();
        expect(mockState.latestShellProps?.hideBottomNav).toBe(true);

        const toolbarButton = view.getByRole('button', { name: 'Summary', pressed: true });
        fireEvent.click(toolbarButton);
        expect(view.getByRole('button', { name: 'Summary', pressed: false })).toBeDefined();

        view.rerender(
            React.createElement(SimulatorWithSession, {
                state: createState({
                    payload: {
                        phone: { content: null },
                    },
                    view: {
                        activeApp: 'phone',
                        showPrimaryMenu: false,
                        contactsPanelOpen: true,
                        phone: { screen: 'directory', stack: [], chosenIndex: null },
                    },
                }),
                dispatch,
            }),
        );
        expect(mockState.latestContactsProps?.verificationContext).toBeNull();
        expect(mockState.latestShellProps?.secondaryMenu?.activeId).toBe('contacts');

        view.rerender(
            React.createElement(SimulatorWithSession, {
                state: createState({
                    payload: {
                        email: {
                            inbox: [{ id: 'm1', subject: 'Alert', from: '' }],
                            selectedMessageId: 'missing',
                            selectedMessage: { subject: 'Alert', from: '', body: 'Body' },
                        },
                    },
                    view: {
                        activeApp: 'email',
                        showPrimaryMenu: false,
                        contactsPanelOpen: true,
                        email: { screen: 'detail', stack: [], selectedMessageId: 'missing' },
                    },
                }),
                dispatch,
            }),
        );
        expect(mockState.latestContactsProps?.verificationContext).toBeNull();
        expect(mockState.latestShellProps?.hideBottomNav).toBe(true);
        expect(mockState.latestShellProps?.secondaryMenu?.activeId).toBe('list');

        view.rerender(
            React.createElement(SimulatorWithSession, {
                state: createState({
                    view: {
                        activeApp: 'email',
                        showPrimaryMenu: false,
                        email: { screen: 'outbox', stack: ['list'], selectedMessageId: null },
                    },
                }),
                dispatch,
            }),
        );
        expect(mockState.latestShellProps?.secondaryMenu?.activeId).toBe('outbox');
        expect(mockState.latestShellProps?.hideBottomNav).toBe(false);
    });

    it('covers fallback verification contexts, navigate-screen events, and non-cycle nav graph summaries', async () => {
        const dispatch = vi.fn();
        const onSimulatorEvent = vi.fn();

        mockState.buildSimulatorNavGraph.mockReturnValueOnce({
            entry: { app: 'internet', screen: 'landing' },
            nodes: [{ id: 'internet:landing', app: 'internet', screen: 'landing' }],
            edges: [],
            browserHasCycle: false,
        });

        const view = render(
            React.createElement(SimulatorWithSession, {
                state: createState({
                    payload: {
                        email: {
                            inbox: [],
                            selectedMessageId: 'missing',
                            selectedMessage: {
                                subject: 'Alert',
                                from: 'sender@example.test',
                                body: 'Body',
                            },
                        },
                    },
                    view: {
                        activeApp: 'email',
                        showPrimaryMenu: false,
                        contactsPanelOpen: true,
                        email: { screen: 'detail', stack: [], selectedMessageId: 'missing' },
                    },
                }),
                dispatch,
                onSimulatorEvent,
                developerTools: {
                    enabled: true,
                    defaultExpanded: true,
                    sections: {
                        summary: false,
                        reachability: false,
                        timeline: false,
                        navGraph: true,
                        snapshotExport: false,
                        shortcuts: false,
                        runtimeIssues: false,
                    },
                },
            }),
        );

        expect(mockState.latestContactsProps?.verificationContext).toEqual({
            name: 'sender@example.test',
        });
        expect(view.container.textContent).toContain(
            'Nav graph: 1 nodes, 0 edges, entry internet:landing',
        );
        expect(view.container.textContent).not.toContain('browser has cycle');

        await act(async () => {
            mockState.lastRenderContext?.onAction({
                type: 'navigate_screen',
                app: 'internet',
                screen: 'pricing',
            });
        });
        expect(onSimulatorEvent.mock.calls.map(([event]) => event.kind)).toContain('screen_viewed');

        view.rerender(
            React.createElement(SimulatorWithSession, {
                state: createState({
                    payload: {
                        sms: null,
                    },
                    view: {
                        activeApp: 'messages',
                        contactsPanelOpen: true,
                        messages: { screen: 'thread_detail', stack: [], visibleCount: 0 },
                    },
                }),
                dispatch,
            }),
        );
        expect(mockState.latestContactsProps?.verificationContext).toBeNull();

        view.rerender(
            React.createElement(SimulatorWithSession, {
                state: createState({
                    view: {
                        activeApp: 'phone',
                        showPrimaryMenu: false,
                        phone: { screen: 'voicemail', stack: ['history'], chosenIndex: null },
                    },
                }),
                dispatch,
            }),
        );
        expect(mockState.latestShellProps?.secondaryMenu?.activeId).toBe('history');
    });

    it('skips browser screen dispatch when submit targets are unresolved', async () => {
        const dispatch = vi.fn();
        const onSimulatorEvent = vi.fn();

        render(
            React.createElement(SimulatorWithSession, {
                state: createState({
                    payload: {
                        browser: {
                            defaultPageId: 'landing',
                            pages: [
                                {
                                    id: 'landing',
                                    url: 'https://example.test',
                                    title: 'Landing',
                                    layout: 'content',
                                },
                            ],
                        },
                    },
                    view: {
                        activeApp: 'internet',
                        internet: { screen: 'landing', stack: [] },
                    },
                }),
                dispatch,
                onSimulatorEvent,
            }),
        );

        await act(async () => {
            mockState.lastRenderContext?.onAction({
                type: 'submit_form',
                submitMetadata: { clicked: true },
            });
        });

        expect(dispatch).not.toHaveBeenCalledWith({ type: 'BROWSER_SCREEN', screen: 'result' });
        expect(onSimulatorEvent.mock.calls.map(([event]) => event.kind)).toContain(
            'form_submitted',
        );
    });
});
