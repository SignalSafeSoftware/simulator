// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { createPayload } from './support/createPayload.js';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { getInitialSessionState } from '../src/state/simulatorSessionInitialState.js';
import { minimalPhoneWorld } from './support/fixtureWorlds';
import ContactsView from '../src/views/contacts/ContactsView';
import EmailInboxList from '../src/views/email/EmailInboxList';
import EmailMessageDetail from '../src/views/email/EmailMessageDetail';
import MessagesThreadListView from '../src/views/messages/MessagesThreadListView';
import HomeSimulatorView from '../src/views/home/HomeSimulatorView';
import PhoneDialView from '../src/views/phone/PhoneDialView';
import PhoneHistoryList from '../src/views/phone/PhoneHistoryList';
import PhoneSimulatorView from '../src/views/phone/PhoneSimulatorView';
import SmsSimulatorView from '../src/views/messages/SmsSimulatorView';
import {
    SIM_CHANNEL,
    SIM_CHANNEL_EMAIL,
    SIM_CHANNEL_MESSAGES,
    SIM_CHANNEL_PHONE,
    SIM_EMAIL_INBOX,
    SIM_EMAIL_MESSAGE_DETAIL,
    SIM_MESSAGES,
    SIM_MESSAGES_THREAD_DETAIL,
    SIM_MESSAGES_THREAD_LIST,
    SIM_MESSAGES_THREAD_ROW,
    SIM_PHONE,
    SIM_PHONE_CONTACT_DETAIL,
    SIM_PHONE_CONTACT_LIST,
    SIM_PHONE_CONTACT_ROW,
    SIM_PHONE_CONTACT_ROW_AVATAR,
    SIM_PHONE_CONTACT_ROW_MAIN,
    SIM_PHONE_CONTACT_ROW_NAME,
    SIM_PHONE_CONTACT_ROW_NUMBER,
    SIM_PHONE_DIALER,
    SIM_PHONE_DIALER_BACKSPACE,
    SIM_PHONE_DIALER_CALL_BUTTON,
    SIM_PHONE_DIALER_NUMBER,
    SIM_PHONE_HISTORY_INCOMING_ROW,
    SIM_CALL_STATUS_BADGE_INCOMING,
    SIM_MESSAGES_BUBBLE,
    SIM_MESSAGES_BUBBLE_THEM,
    SIM_MESSAGES_MESSAGE_TIMELINE,
    SIM_ERROR,
    SIM_ERROR_DIAGNOSTICS,
    SIM_UNSUPPORTED,
    SIM_PHONE_INCOMING_CALL_HISTORY,
    SIM_PHONE_INCOMING_CALL_SCENE,
    SIM_RUNTIME,
    SIM_RUNTIME_APP_ROOT,
    SIM_RUNTIME_DIAGNOSTICS_BAND,
    SIM_RUNTIME_SCREEN,
    SIM_EMAIL_COMPOSE_ACTION,
    SIM_MESSAGES_COMPOSE_ACTION,
    SIM_SCREEN_HEADER_ROW,
    SIM_HOME_SETTINGS_BACK_BAR,
    SIM_HOME_SETTINGS_HEADER,
} from '../src/ui/styles/semanticSimulatorClasses.js';
import { SIM_BTN_SCREEN_BACK } from '../src/ui/styles/simulatorClasses.js';
import PhoneIncomingScene from '../src/views/phone/PhoneIncomingScene';
import { SimulatorDetailBackBar } from '../src/ui/layout/SimulatorDetail.js';
import { renderFailedSimulator } from './support/renderFailedSimulator.js';
import UnsupportedScreenFallback from '../src/UnsupportedScreenFallback';
vi.mock('../src/shell/PhoneSimulatorShell.js', () => ({
    default: ({ children }: { children?: React.ReactNode }) =>
        React.createElement('div', { 'data-testid': 'simulator-shell' }, children),
}));
vi.mock('../src/developer-tools/SimulatorDeveloperToolsPanel.js', () => ({
    default: () => null,
}));
import SimulatorWithSession from '../src/SimulatorWithSession';

function expectClasses(container: HTMLElement, ...names: string[]) {
    for (const name of names) {
        expect(container.getElementsByClassName(name).length, name).toBeGreaterThan(0);
    }
}

describe('semantic simulator class hooks', () => {
    it('renders runtime and channel classes on SimulatorWithSession', () => {
        const dispatch = vi.fn();
        const state = getInitialSessionState(minimalPhoneWorld());
        const view = render(React.createElement(SimulatorWithSession, { state, dispatch }));

        expectClasses(
            view.container,
            SIM_RUNTIME,
            SIM_RUNTIME_APP_ROOT,
            SIM_RUNTIME_SCREEN,
            SIM_CHANNEL,
            SIM_CHANNEL_PHONE,
        );
    });
    it('renders runtime app root without diagnostics band when developer tools are disabled', () => {
        const dispatch = vi.fn();
        const state = getInitialSessionState(minimalPhoneWorld());
        const view = render(React.createElement(SimulatorWithSession, { state, dispatch }));

        expectClasses(view.container, SIM_RUNTIME_APP_ROOT);
        expect(view.container.getElementsByClassName(SIM_RUNTIME_DIAGNOSTICS_BAND)).toHaveLength(0);
    });
    it('renders diagnostics band when developer tools are enabled', () => {
        const dispatch = vi.fn();
        const state = getInitialSessionState(minimalPhoneWorld());
        const view = render(
            React.createElement(SimulatorWithSession, {
                state,
                dispatch,
                developerTools: { enabled: true },
            }),
        );

        expectClasses(view.container, SIM_RUNTIME_DIAGNOSTICS_BAND, SIM_RUNTIME_APP_ROOT);
    });
    it('renders email channel modifier when email app is active', () => {
        const dispatch = vi.fn();
        const state = getInitialSessionState(
            createPayload({
                ...minimalPhoneWorld(),
                channel: 'email',
                entryPoint: { app: 'email', screen: 'list' },
                email: {
                    selectedMessage: null,
                    selectedMessageId: null,
                    inbox: [{ id: 'm1', subject: 'Hi', from: 'a@b.c', unread: false }],
                    outbox: [],
                    trash: [],
                },
            }),
        );
        state.view.activeApp = 'email';
        state.view.email.screen = 'list';
        const view = render(React.createElement(SimulatorWithSession, { state, dispatch }));

        expectClasses(view.container, SIM_CHANNEL_EMAIL);
    });
    it('renders phone semantic classes on phone views', () => {
        const view = render(
            React.createElement(PhoneSimulatorView, {
                payload: {
                    content: null,
                    chosenIndex: null,
                    callHistory: [],
                },
                phoneCapabilities: { dial: true, voicemail: false, directory: false },
                screen: 'history',
                onNavigate: vi.fn(),
                onAction: vi.fn(),
            }),
        );

        expectClasses(view.container, SIM_PHONE, SIM_PHONE_INCOMING_CALL_HISTORY);
        view.rerender(React.createElement(PhoneDialView, { onDial: vi.fn() }));

        expectClasses(view.container, SIM_PHONE_DIALER, SIM_PHONE_DIALER_CALL_BUTTON);
    });
    it('renders phone contact list and row classes', () => {
        const view = render(
            React.createElement(PhoneSimulatorView, {
                payload: { content: null, chosenIndex: null, callHistory: [] },
                contacts: [{ id: 'c1', displayName: 'Alex', number: '555' }],
                phoneCapabilities: { dial: true, voicemail: false, directory: false },
                screen: 'contacts',
                onNavigate: vi.fn(),
                onAction: vi.fn(),
            }),
        );

        expectClasses(
            view.container,
            SIM_PHONE_CONTACT_LIST,
            SIM_PHONE_CONTACT_ROW,
            SIM_PHONE_CONTACT_ROW_MAIN,
            SIM_PHONE_CONTACT_ROW_NAME,
        );
    });
    it('renders contact row avatar class in ContactsView', () => {
        const view = render(
            React.createElement(ContactsView, {
                contacts: [{ id: 'c1', displayName: 'Alex', number: '555' }],
                onBack: vi.fn(),
                phoneLocalNavItems: [{ id: 'contacts', label: 'Contacts' }],
                onPhoneNavSelect: vi.fn(),
            }),
        );

        expectClasses(
            view.container,
            SIM_PHONE_CONTACT_ROW_AVATAR,
            SIM_PHONE_CONTACT_ROW_MAIN,
            SIM_PHONE_CONTACT_ROW_NAME,
            SIM_PHONE_CONTACT_ROW_NUMBER,
        );
    });
    it('renders compact contact row main/name/number classes without phone local nav', () => {
        const view = render(
            React.createElement(ContactsView, {
                contacts: [{ id: 'c1', displayName: 'Alice Chen', number: '+1 555-0100' }],
                onBack: vi.fn(),
            }),
        );

        expectClasses(
            view.container,
            SIM_PHONE_CONTACT_ROW,
            SIM_PHONE_CONTACT_ROW_MAIN,
            SIM_PHONE_CONTACT_ROW_NAME,
            SIM_PHONE_CONTACT_ROW_NUMBER,
        );
    });
    it('renders contact detail class in ContactsView', () => {
        const view = render(
            React.createElement(ContactsView, {
                contacts: [{ id: 'c1', displayName: 'Alex', number: '555' }],
                onBack: vi.fn(),
                initialSelectedContactId: 'c1',
                phoneLocalNavItems: [{ id: 'contacts', label: 'Contacts' }],
                onPhoneNavSelect: vi.fn(),
            }),
        );

        expectClasses(view.container, SIM_PHONE_CONTACT_DETAIL);
    });
    it('renders email semantic classes', () => {
        const view = render(
            React.createElement(EmailInboxList, {
                inbox: [
                    {
                        id: 'm1',
                        subject: 'Subject',
                        from: 'sender@example.test',
                        from_display_name: 'Sender',
                        unread: true,
                    },
                ],
                selectedMessageId: null,
                onSelectMessage: vi.fn(),
                onCompose: vi.fn(),
            }),
        );

        expectClasses(
            view.container,
            SIM_EMAIL_INBOX,
            'prototype-mail-content',
            SIM_SCREEN_HEADER_ROW,
        );
        expect(
            view.container
                .getElementsByClassName(SIM_EMAIL_COMPOSE_ACTION)
                .item(0)
                ?.getAttribute('aria-label'),
        ).toBe('Compose email');
        view.rerender(
            React.createElement(EmailMessageDetail, {
                message: {
                    subject: 'Subject',
                    from: 'sender@example.test',
                    body: 'Body',
                },
                onAction: vi.fn(),
            }),
        );

        expectClasses(view.container, SIM_EMAIL_MESSAGE_DETAIL, 'prototype-message-body');
    });
    it('renders messages semantic classes', () => {
        const view = render(
            React.createElement(MessagesThreadListView, {
                threads: [{ id: 't1', preview: 'Hello', senderName: 'Alex' }],
                onSelectThread: vi.fn(),
                onCompose: vi.fn(),
            }),
        );

        expectClasses(
            view.container,
            SIM_MESSAGES,
            SIM_MESSAGES_THREAD_LIST,
            SIM_MESSAGES_THREAD_ROW,
            SIM_SCREEN_HEADER_ROW,
        );
        expect(
            view.container
                .getElementsByClassName(SIM_MESSAGES_COMPOSE_ACTION)
                .item(0)
                ?.getAttribute('aria-label'),
        ).toBe('New thread');
        view.rerender(
            React.createElement(SmsSimulatorView, {
                payload: {
                    visibleMessageCount: 0,
                    thread: {
                        sender_display_name: 'Alex',
                        messages: [{ from: 'them', text: 'Hi' }],
                    },
                },
                visibleCount: 1,
                onAction: vi.fn(),
                onRevealNext: vi.fn(),
            }),
        );

        expectClasses(view.container, SIM_MESSAGES_THREAD_DETAIL);
    });
    it('renders explicit Home Settings chrome hooks without changing the back button name', () => {
        const view = render(
            React.createElement(HomeSimulatorView, {
                payload: { widgets: [], featuredApps: [], settingsSections: [] },
                homeCapabilities: { store: false, settings: true },
                screen: 'settings',
                onNavigate: vi.fn(),
                onAction: vi.fn(),
                onBack: vi.fn(),
            }),
        );

        expectClasses(view.container, SIM_HOME_SETTINGS_BACK_BAR, SIM_HOME_SETTINGS_HEADER);
        expect(view.getByRole('button', { name: 'Back to Home' })).toBeInstanceOf(
            HTMLButtonElement,
        );
    });
    it('renders incoming call history wrapper on PhoneHistoryList', () => {
        const view = render(
            React.createElement(PhoneHistoryList, {
                entries: [],
                incomingCallContent: {
                    transcript: 'Incoming',
                    choices: [],
                    caller_name: 'Alex',
                    phone_number: '555',
                },
                hasVoicemail: false,
                onSelectIncoming: vi.fn(),
                onSelectVoicemail: vi.fn(),
            }),
        );

        expectClasses(view.container, SIM_PHONE_INCOMING_CALL_HISTORY);
    });
    it('renders messages channel modifier when messages app is active', () => {
        const dispatch = vi.fn();
        const state = getInitialSessionState(
            createPayload({
                ...minimalPhoneWorld(),
                channel: 'sms',
                entryPoint: { app: 'messages', screen: 'threads' },
                sms: {
                    thread: { messages: [] },
                    visibleMessageCount: 0,
                    threads: [{ id: 't1', preview: 'Hi', senderName: 'Alex' }],
                },
            }),
        );
        state.view.activeApp = 'messages';
        state.view.messages.screen = 'threads';
        const view = render(React.createElement(SimulatorWithSession, { state, dispatch }));

        expectClasses(view.container, SIM_CHANNEL_MESSAGES);
    });
    it('renders incoming call scene semantic classes', () => {
        const view = render(
            React.createElement(PhoneIncomingScene, {
                content: {
                    transcript: 'Incoming call.',
                    choices: [],
                    caller_name: 'Alex',
                    phone_number: '+15550000000',
                },
                onAnswer: vi.fn(),
                onIgnore: vi.fn(),
            }),
        );

        expectClasses(
            view.container,
            SIM_PHONE_INCOMING_CALL_SCENE,
            'simulator-caller-avatar',
            'simulator-screen__header',
            'simulator-call-number',
            'simulator-call-actions',
        );
    });
    it('renders screen-back class on SimulatorDetailBackBar', () => {
        const view = render(
            React.createElement(SimulatorDetailBackBar, {
                onBack: vi.fn(),
                title: 'Detail',
                ariaLabel: 'Back to list',
            }),
        );

        const backButton = view.getByRole('button', { name: 'Back to list' });
        expect(backButton.classList).toContain(SIM_BTN_SCREEN_BACK);
    });
    it('renders contact row avatar in PhoneSimulatorView contacts screen', () => {
        const view = render(
            React.createElement(PhoneSimulatorView, {
                payload: { content: null, chosenIndex: null, callHistory: [] },
                contacts: [{ id: 'c1', displayName: 'Alex', number: '555' }],
                phoneCapabilities: { dial: true, voicemail: false, directory: false },
                screen: 'contacts',
                onNavigate: vi.fn(),
                onAction: vi.fn(),
            }),
        );

        expectClasses(view.container, SIM_PHONE_CONTACT_ROW_AVATAR);
    });
    it('renders history incoming row and status badge classes', () => {
        const view = render(
            React.createElement(PhoneHistoryList, {
                entries: [],
                incomingCallContent: {
                    transcript: 'Incoming',
                    choices: [],
                    caller_name: 'Alex',
                    phone_number: '+15550000000',
                },
                hasVoicemail: false,
                onSelectIncoming: vi.fn(),
                onSelectVoicemail: vi.fn(),
            }),
        );

        expectClasses(
            view.container,
            SIM_PHONE_HISTORY_INCOMING_ROW,
            SIM_CALL_STATUS_BADGE_INCOMING,
        );
    });
    it('renders dialer number and backspace semantic classes', () => {
        const view = render(React.createElement(PhoneDialView, { onDial: vi.fn() }));

        expectClasses(view.container, SIM_PHONE_DIALER_NUMBER, SIM_PHONE_DIALER_BACKSPACE);
    });
    it('renders messages timeline and bubble semantic classes', () => {
        const view = render(
            React.createElement(SmsSimulatorView, {
                payload: {
                    visibleMessageCount: 0,
                    thread: {
                        sender_display_name: 'Alex',
                        messages: [{ from: 'them', text: 'Hello' }],
                    },
                },
                visibleCount: 1,
                onAction: vi.fn(),
                onRevealNext: vi.fn(),
            }),
        );

        expectClasses(
            view.container,
            SIM_MESSAGES_MESSAGE_TIMELINE,
            SIM_MESSAGES_BUBBLE,
            SIM_MESSAGES_BUBBLE_THEM,
        );
    });
    it('renders error and unsupported semantic classes', () => {
        const view = renderFailedSimulator({ showDiagnostics: true });
        expectClasses(view.container, SIM_ERROR, SIM_ERROR_DIAGNOSTICS);
        view.rerender(
            React.createElement(UnsupportedScreenFallback, {
                app: 'phone',
                screen: 'unknown',
                showDiagnostics: true,
            }),
        );

        expectClasses(view.container, SIM_UNSUPPORTED);
    });
});
