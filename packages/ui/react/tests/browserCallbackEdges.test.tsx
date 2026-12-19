// @vitest-environment jsdom
import { render, fireEvent } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import ScenarioBrowserWorkbench from '../src/apps/browser/ScenarioBrowserWorkbench';
import BrowserWorkbench from '../src/apps/browser/BrowserWorkbench';
import PhoneSimulatorView from '../src/views/phone/PhoneSimulatorView';
import type { PhoneVoicemailViewProps } from '../src/views/phone/PhoneVoicemailView';
import { createState } from './support/reducerSupport';
import {
    BROWSER_ACTION_TYPE,
    BROWSER_ACTION_VERSION,
    type BrowserAction,
} from '@signalsafe/simulator-core/apps/browserProtocol';

// Invalid messages cannot pass through the real browser sandbox.

vi.mock('../src/apps/browser/BrowserWorkbench', () => ({ default: vi.fn(() => null) }));
// The shared shell owns Back, so this view's contract has no local button.
vi.mock('../src/views/phone/PhoneVoicemailView', () => ({
    default: ({ onBack }: PhoneVoicemailViewProps) => <button onClick={onBack}>Back</button>,
}));

function workbenchCallbacks() {
    const props = vi.mocked(BrowserWorkbench).mock.lastCall?.[0];
    if (!props?.onAction || !props.onNavigate) throw new Error('Missing browser callbacks');
    return { onAction: props.onAction, onNavigate: props.onNavigate };
}

it('validates workbench callbacks across absent pages and unresolved action targets', () => {
    const action = vi.fn();
    const page = {
        id: 'one',
        url: 'https://example.test',
        title: 'Example',
        layout: 'landing' as const,
        buttons: [
            { label: 'Missing', targetPageId: 'missing' },
            { label: 'Same URL', href: 'https://example.test' },
        ],
    };
    const renderer = render(
        <ScenarioBrowserWorkbench payload={null} screen='one' onAction={action} />,
    );
    const absent = workbenchCallbacks();
    const message = (name: string, pageId = 'one'): BrowserAction => ({
        type: BROWSER_ACTION_TYPE,
        version: BROWSER_ACTION_VERSION,
        session: 'test',
        pageId,
        action: name,
        event: 'click',
        values: {},
    });
    absent.onAction(message('unknown'));
    absent.onNavigate({ ...page, id: 'missing', html: '' });
    expect(action).not.toHaveBeenCalled();
    renderer.rerender(
        <ScenarioBrowserWorkbench
            payload={{ defaultPageId: 'one', pages: [page] }}
            screen='one'
            onAction={action}
        />,
    );
    const child = workbenchCallbacks();
    child.onNavigate({ ...page, html: '' });
    child.onNavigate({ ...page, html: '' });
    child.onAction(message('unknown'));
    child.onAction(message('scenario-button:0'));
    child.onAction(message('scenario-download'));
    child.onAction(message('scenario-button:1'));
    child.onAction(message('unknown', 'missing'));
    expect(action).toHaveBeenCalledWith(expect.objectContaining({ type: 'download_click' }));
    renderer.unmount();
});

it('preserves the authored voicemail back callback contract', () => {
    const payload = {
        content: null,
        chosenIndex: null,
        callHistory: [
            { id: 'voice', callType: 'voicemail' as const, number: '', kind: 'voicemail' as const },
        ],
    };
    const dispatch = vi.fn();
    const state = createState({
        payload: { phone: payload },
        view: {
            activeApp: 'phone',
            phone: {
                screen: 'history',
                chosenIndex: null,
                stack: [],
                selectedHistoryEntryId: 'voice',
            },
        },
    });
    const renderer = render(
        <PhoneSimulatorView
            payload={payload}
            screen='history'
            phoneCapabilities={{ dial: true, voicemail: true, directory: false }}
            sessionState={state}
            sessionDispatch={dispatch}
            onNavigate={() => {}}
            onAction={() => {}}
        />,
    );
    fireEvent.click(renderer.getByRole('button', { name: 'Back' }));
    expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ entryId: null }));
    renderer.unmount();
});
