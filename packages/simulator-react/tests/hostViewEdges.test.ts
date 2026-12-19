// @vitest-environment jsdom
import { act, fireEvent, render, renderHook } from '@testing-library/react';
import React from 'react';
import { expect, it, vi } from 'vitest';
import { SimulatorCapabilitiesContext } from '../src/contract/capabilities';
import { getInitialSessionState } from '../src/state/simulatorSessionInitialState.js';
import { useSimulatorSessionHandlers } from '../src/hooks/useSimulatorSessionHandlers';
import { SimulatorActions } from '../src/actions/simulatorActions.js';
import { payload, submitForm } from './support/hostEdgesSupport';

it('hides disabled developer controls and returns from contact detail to the list', async () => {
    const { default: Controls } =
        await import('../src/developer-tools/SimulatorDeveloperControlsBar.js');
    const controls = render(
        React.createElement(Controls, {
            showSnapshotExport: false,
            showNavGraph: false,
            enableKeyboardShortcuts: false,
            snapshotCopied: false,
            graphCopied: false,
            shortcutsHelpOpen: false,
            navGraph: null,
            onCopySnapshot: vi.fn(),
            onCopyNavGraph: vi.fn(),
            onToggleShortcutsHelp: vi.fn(),
        }),
    );
    expect(controls.container.childElementCount).toBe(0);
    controls.unmount();
    const { default: Contacts } = await import('../src/views/contacts/ContactsView.js');
    const contacts = render(
        React.createElement(Contacts, {
            contacts: [{ id: 'one', displayName: 'Ada' }],
            onBack: vi.fn(),
            initialSelectedContactId: 'one',
        }),
    );
    fireEvent.click(contacts.getByRole('button', { name: 'Back to list' }));
    expect(contacts.container.querySelector('input')).not.toBeNull();
    contacts.unmount();
});
it('renders custom URL highlighting without losing surrounding address text', async () => {
    const { default: Chrome } = await import('../src/apps/browser/SimulatorBrowserChrome.js');
    const { renderToStaticMarkup } = await import('react-dom/server');
    const html = renderToStaticMarkup(
        React.createElement(Chrome, {
            title: 'Example',
            url: 'prefix-domain-suffix',
            urlHighlightSegments: [
                { start: 7, end: 13 },
                { start: 0, end: 0 },
            ],
        }),
    );
    expect(html).toContain('prefix-');
    expect(html).toContain('domain');
    expect(html).toContain('-suffix');
    const full = renderToStaticMarkup(
        React.createElement(Chrome, {
            title: 'Example',
            url: 'domain',
            urlHighlightSegments: [{ start: 0, end: 6 }],
        }),
    );
    expect(full).toContain('domain');
});
it('labels a selected trash message with its folder', async () => {
    const { default: Email } = await import('../src/views/email/EmailSimulatorView.js');
    const { renderToStaticMarkup } = await import('react-dom/server');
    const html = renderToStaticMarkup(
        React.createElement(Email, {
            payload: {
                inbox: [],
                outbox: [],
                trash: [{ id: 'one', subject: 'Deleted', from: 'ada' }],
                selectedMessage: null,
                selectedMessageId: 'one',
            },
            screen: 'detail',
            selectedMessageId: 'one',
            onAction: vi.fn(),
            onSelectMessage: vi.fn(),
            onBack: vi.fn(),
        }),
    );
    expect(html).toContain('Trash');
    expect(html).toContain('Deleted');
});
it('falls back from a failed conversation avatar and exposes loading status', async () => {
    const { default: Sms } = await import('../src/views/messages/SmsSimulatorView.js');
    const view = render(
        React.createElement(Sms, {
            payload: {
                thread: { messages: [] },
                visibleMessageCount: 0,
                avatarUrl: '/broken.png',
                loadingMessage: 'Fetching messages',
            },
            visibleCount: 0,
            onAction: vi.fn(),
            onRevealNext: vi.fn(),
        }),
    );
    fireEvent.error(view.getByAltText(''));
    expect(view.container.querySelectorAll('img')).toHaveLength(0);
    expect(view.getByText('Fetching messages', { selector: 'output' })).toBeDefined();
    view.unmount();
});
it.each(['phone', 'email'] as const)(
    'secondary %s menus do not treat the back item as a screen',
    async (app) => {
        const { useSimulatorSecondaryMenu } =
            await import('../src/hooks/useSimulatorSecondaryMenu.js');
        const { getSimulatorCapabilities } =
            await import('../src/utils/payload/simulatorCapabilities.js');
        const state = getInitialSessionState(
            payload({
                channel: app,
                entryPoint: { app, screen: app === 'phone' ? 'history' : 'list' },
            }),
        );
        state.view.showPrimaryMenu = false;
        const dispatch = vi.fn();
        const view = renderHook(() =>
            useSimulatorSecondaryMenu(
                state.view,
                dispatch,
                getSimulatorCapabilities(state.payload).phone,
            ),
        );
        const menu = view.result.current;
        if (!menu) throw new Error('Missing secondary menu');
        act(() => menu.onSelect('back'));
        expect(dispatch).not.toHaveBeenCalled();
        act(() => menu.onSecondaryBack());
        expect(dispatch).toHaveBeenCalledWith({ type: 'BACK' });
        view.unmount();
    },
);
it('ignores selection in an unconfigured email app', () => {
    const state = getInitialSessionState(payload({ channel: 'email' }));
    const dispatch = vi.fn();
    const view = renderHook(() =>
        useSimulatorSessionHandlers({ state, stateRef: { current: state }, dispatch }),
    );
    act(() => view.result.current.handleSelectEmail('missing'));
    expect(dispatch).not.toHaveBeenCalled();
    view.unmount();
});
it('navigates to a configured form target without an event observer', () => {
    const state = getInitialSessionState(
        payload({
            channel: 'browser',
            browser: {
                defaultPageId: 'form',
                pages: [
                    {
                        id: 'form',
                        url: 'https://example.test',
                        title: 'Form',
                        layout: 'form',
                        submitTargetPageId: 'done',
                    },
                    {
                        id: 'done',
                        url: 'https://example.test/done',
                        title: 'Done',
                        layout: 'content',
                    },
                ],
            },
        }),
    );
    state.view.internet.screen = 'form';
    const dispatch = vi.fn();
    const view = renderHook(() =>
        useSimulatorSessionHandlers({ state, stateRef: { current: state }, dispatch }),
    );
    act(() => view.result.current.handleAction(SimulatorActions.submitForm()));
    expect(dispatch).toHaveBeenCalledWith({ type: 'BROWSER_SCREEN', screen: 'done' });
    view.unmount();
});
it('blocks SMS replies while showing a host-provided reason', async () => {
    const { default: Sms } = await import('../src/views/messages/SmsSimulatorView.js');
    const onAction = vi.fn();
    const view = render(
        React.createElement(
            SimulatorCapabilitiesContext.Provider,
            { value: { sendMessage: { state: 'unavailable', reason: 'Offline' } } },
            React.createElement(Sms, {
                payload: { thread: { messages: [] }, visibleMessageCount: 0 },
                visibleCount: 0,
                onAction,
                onRevealNext: vi.fn(),
                showReplyBox: true,
            }),
        ),
    );
    expect(view.getByText('Offline', { selector: 'output' })).toBeDefined();
    submitForm(view.container);
    expect(onAction).not.toHaveBeenCalled();
    view.unmount();
});
it('does not report copied state when clipboard support is absent or writing is rejected', async () => {
    const { useSimulatorDeveloperControls } =
        await import('../src/developer-tools/useSimulatorDeveloperControls.js');
    const state = getInitialSessionState(payload({}));
    for (const navigator of [
        {},
        { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('Denied')) } },
    ]) {
        vi.stubGlobal('navigator', navigator);
        const view = renderHook(() =>
            useSimulatorDeveloperControls({
                state,
                stateRef: { current: state },
                dispatch: vi.fn(),
            }),
        );
        try {
            await act(async () => {
                view.result.current.exports.handleCopySnapshot();
                view.result.current.exports.handleCopyNavGraph();
            });
            expect(view.result.current.exports.snapshotCopied).toBe(false);
            expect(view.result.current.exports.graphCopied).toBe(false);
        } finally {
            view.unmount();
            vi.unstubAllGlobals();
        }
    }
});
it('removes the keyboard listener on unmount and ignores unrelated keys', async () => {
    const { useSimulatorDeveloperControls } =
        await import('../src/developer-tools/useSimulatorDeveloperControls.js');
    const addEventListener = vi.spyOn(document, 'addEventListener');
    const removeEventListener = vi.spyOn(document, 'removeEventListener');
    const state = getInitialSessionState(payload({}));
    const dispatch = vi.fn();
    const developerTools = { preset: 'preview' } as const;
    const stateRef = { current: state };
    try {
        const view = renderHook(() =>
            useSimulatorDeveloperControls({ state, stateRef, dispatch, developerTools }),
        );
        const callback = addEventListener.mock.calls.find(([type]) => type === 'keydown')?.[1];
        expect(callback).toBeTypeOf('function');
        const key = new KeyboardEvent('keydown', { key: 'z', cancelable: true });
        const stopPropagation = vi.spyOn(key, 'stopPropagation');
        fireEvent(document, key);
        expect(dispatch).not.toHaveBeenCalled();
        expect(stopPropagation).not.toHaveBeenCalled();
        view.unmount();
        expect(removeEventListener).toHaveBeenCalledWith('keydown', callback, true);
    } finally {
        addEventListener.mockRestore();
        removeEventListener.mockRestore();
    }
});
it('keeps stable history rows on prepend without scenario reveal timers', async () => {
    const { default: Sms } = await import('../src/views/messages/SmsSimulatorView.js');
    vi.useFakeTimers();
    try {
        const onRevealNext = vi.fn();
        const message = {
            id: 'saved',
            from: 'them' as const,
            text: 'Saved message',
            delay_seconds: 1,
        };
        const props = {
            payload: {
                mode: 'history' as const,
                visibleMessageCount: 0,
                thread: { messages: [message] },
            },
            visibleCount: 0,
            onRevealNext,
            onAction: vi.fn(),
            showReplyBox: false,
        };
        const view = render(React.createElement(Sms, props));
        const row = view.getAllByRole('listitem')[0];
        view.rerender(
            React.createElement(Sms, {
                ...props,
                payload: {
                    ...props.payload,
                    thread: {
                        messages: [{ ...message, id: 'older', text: 'Older message' }, message],
                    },
                },
            }),
        );
        expect(view.getAllByRole('listitem')[1]).toBe(row);
        act(() => {
            vi.runAllTimers();
        });
        expect(onRevealNext).not.toHaveBeenCalled();
        view.unmount();
    } finally {
        vi.useRealTimers();
    }
});
it('keeps existing list rows mounted while announcing continuation', async () => {
    const { SimulatorListGroup } = await import('../src/ui/lists/SimulatorListGroup.js');
    const view = render(
        React.createElement(
            SimulatorListGroup,
            { search: null },
            React.createElement('button', null, 'Retained row'),
        ),
    );
    const row = view.getByRole('button', { name: 'Retained row' });
    view.rerender(
        React.createElement(
            SimulatorListGroup,
            { search: null, loadingMore: true },
            React.createElement('button', null, 'Retained row'),
        ),
    );
    expect(view.getByRole('button', { name: 'Retained row' })).toBe(row);
    expect(view.container.querySelector('section')?.getAttribute('aria-busy')).toBe('true');
    expect(view.getByRole('status')).toBeDefined();
    view.unmount();
});
