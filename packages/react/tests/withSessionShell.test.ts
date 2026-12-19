// @vitest-environment jsdom
import { render, act, fireEvent } from '@testing-library/react';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createState, mockState } from './support/withSessionSupport';
import SimulatorWithSession from '../src/SimulatorWithSession';

describe('SimulatorWithSession shell interactions', () => {
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('dispatches and emits events for shell channel changes and render-context callbacks', async () => {
        const dispatch = vi.fn();
        const onSimulatorEvent = vi.fn();
        render(
            React.createElement(SimulatorWithSession, {
                state: createState({
                    view: {
                        activeApp: 'phone',
                        phone: { screen: 'history', stack: [], chosenIndex: null },
                        messages: { screen: 'threads', stack: [], visibleCount: 0 },
                    },
                }),
                dispatch,
                onSimulatorEvent,
            }),
        );

        expect(mockState.latestShellProps).not.toBeNull();
        expect(mockState.lastRenderApp).toBe('phone');
        expect(mockState.lastRenderContext).not.toBeNull();

        await act(async () => {
            mockState.latestShellProps?.onChannelChange('sms');
            mockState.lastRenderContext?.onSmsRevealNext();
            mockState.lastRenderContext?.onSelectThread('thread-1');
            mockState.lastRenderContext?.onOpenContactFromPhone?.('c1');
            mockState.lastRenderContext?.onSelectEmail('missing');
            mockState.lastRenderContext?.onSelectEmail('m1');
        });

        expect(dispatch).toHaveBeenCalledWith({ type: 'SWITCH_APP', app: 'messages' });
        expect(dispatch).toHaveBeenCalledWith({ type: 'SMS_REVEAL_NEXT' });
        expect(dispatch).toHaveBeenCalledWith({
            type: 'NAV_LOCAL',
            app: 'messages',
            screen: 'thread_detail',
        });
        expect(dispatch).toHaveBeenCalledWith({ type: 'SELECT_EMAIL', messageId: 'm1' });
        expect(onSimulatorEvent.mock.calls.map(([event]) => event.kind)).toEqual(
            expect.arrayContaining([
                'app_opened',
                'thread_opened',
                'contact_opened',
                'email_opened',
            ]),
        );
    });

    it('handles submit-form navigation, secondary menus, developer controls, and keyboard shortcuts', async () => {
        const dispatch = vi.fn();
        const onSimulatorEvent = vi.fn();
        vi.useFakeTimers();
        vi.stubGlobal('navigator', { clipboard: { writeText: mockState.writeText } });

        const view = render(
            React.createElement(SimulatorWithSession, {
                state: createState({
                    view: {
                        activeApp: 'phone',
                        showPrimaryMenu: false,
                        phone: { screen: 'dial', stack: [], chosenIndex: null },
                        internet: { screen: 'landing', stack: [] },
                    },
                }),
                dispatch,
                onSimulatorEvent,
                developerTools: {
                    enabled: true,
                    defaultExpanded: true,
                    sections: {
                        summary: true,
                        reachability: true,
                        timeline: true,
                        navGraph: true,
                        snapshotExport: true,
                        shortcuts: true,
                        runtimeIssues: true,
                    },
                },
                developerToolsTimelineEntries: [
                    {
                        kind: 'session_started',
                        timestamp: '2026-01-01T10:00:00Z',
                        app: 'phone',
                        screen: 'dial',
                    },
                ],
                developerToolsRuntimeIssues: [
                    { severity: 'warning', message: 'Issue', node_id: 'start' },
                ],
            }),
        );

        await act(async () => {
            mockState.lastRenderContext?.onAction({
                type: 'submit_form',
                submitMetadata: { clicked: true },
            });
        });
        expect(dispatch).toHaveBeenCalledWith({
            type: 'SIMULATOR_ACTION',
            action: { type: 'submit_form', submitMetadata: { clicked: true } },
        });
        expect(dispatch).toHaveBeenCalledWith({ type: 'BROWSER_SCREEN', screen: 'result' });
        expect(onSimulatorEvent.mock.calls.map(([event]) => event.kind)).toEqual(
            expect.arrayContaining(['form_submitted', 'screen_viewed']),
        );

        const secondaryMenu = mockState.latestShellProps?.secondaryMenu;
        if (!secondaryMenu) throw new Error('Missing secondary menu');
        await act(async () => {
            secondaryMenu.onSelect('contacts');
            secondaryMenu.onSecondaryBack();
        });
        expect(dispatch).toHaveBeenCalledWith({
            type: 'NAV_LOCAL',
            app: 'phone',
            screen: 'contacts',
        });
        expect(dispatch).toHaveBeenCalledWith({ type: 'BACK' });

        await act(async () => {
            fireEvent.click(
                view.getByRole('button', { name: 'Copy simulator snapshot for debug' }),
            );
            fireEvent.click(view.getByRole('button', { name: 'Copy nav graph for debug' }));
            fireEvent.click(view.getByRole('button', { name: 'Keyboard shortcuts' }));
        });
        await act(async () => {
            vi.runAllTimers();
        });

        expect(mockState.captureSimulatorSnapshot).toHaveBeenCalled();
        expect(mockState.snapshotToJson).toHaveBeenCalled();
        expect(mockState.buildSimulatorNavGraph).toHaveBeenCalled();
        expect(mockState.simulatorNavGraphToJson).toHaveBeenCalled();
        expect(mockState.writeText).toHaveBeenCalledWith('{"snapshot":true}');
        expect(mockState.writeText).toHaveBeenCalledWith('{"graph":true}');
        expect(view.container.textContent).toContain(
            'Nav graph: 1 nodes, 1 edges, entry email:list, browser has cycle',
        );
        expect(view.getByRole('dialog')).toHaveProperty('open', true);

        const keyboardEvent = new KeyboardEvent('keydown', { key: '?', cancelable: true });
        const stopPropagation = vi.spyOn(keyboardEvent, 'stopPropagation');
        fireEvent(document, keyboardEvent);
        expect(mockState.handleSimulatorKeyboard).toHaveBeenCalled();
        expect(keyboardEvent.defaultPrevented).toBe(true);
        expect(stopPropagation).toHaveBeenCalled();

        fireEvent.keyDown(document, { key: 'm' });
        expect(dispatch).toHaveBeenCalledWith({ type: 'SWITCH_APP', app: 'messages' });

        fireEvent.keyDown(document, { key: 'f' });
        expect(mockState.focusSimulatorSearch).toHaveBeenCalled();

        fireEvent.keyDown(document, { key: 'b' });
        expect(dispatch).toHaveBeenCalledWith({ type: 'BACK' });

        expect(fireEvent.keyDown(document, { key: 'Escape' })).toBe(false);
        expect(view.queryByRole('dialog')).toBeNull();
    });
});
