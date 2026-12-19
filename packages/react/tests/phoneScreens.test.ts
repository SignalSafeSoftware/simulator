// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react';
import React from 'react';
import { assert, describe, expect, it, vi } from 'vitest';
import PhoneDialView from '../src/views/phone/PhoneDialView';
import PhoneHistoryList from '../src/views/phone/PhoneHistoryList';
import PhoneSimulatorView from '../src/views/phone/PhoneSimulatorView';

describe('phone screens', () => {
    it('appends keypad digits when the input cannot report a selection', () => {
        const dial = render(React.createElement(PhoneDialView, { onDial: vi.fn() }));
        const number = dial.getByRole('textbox');
        assert.instanceOf(number, HTMLInputElement);
        fireEvent.change(number, { target: { value: '12' } });
        vi.spyOn(number, 'selectionStart', 'get').mockReturnValue(null);
        vi.spyOn(number, 'selectionEnd', 'get').mockReturnValue(null);

        fireEvent.click(dial.getByLabelText('Digit 3 DEF'));
        expect(number.value).toBe('123');
        expect(document.activeElement).toBe(number);
    });

    it('covers phone simulator screens, dialer, and history list interactions', () => {
        const onDial = vi.fn();
        const dial = render(React.createElement(PhoneDialView, { onDial }));
        for (const label of ['Digit 1', 'Digit 2 ABC', 'Digit 3 DEF', 'Digit 0 +', 'Backspace']) {
            fireEvent.click(dial.getByLabelText(label));
        }
        fireEvent.click(dial.getByRole('button', { name: 'Call' }));
        expect(onDial).toHaveBeenCalledWith('123');
        dial.unmount();

        const onSelectIncoming = vi.fn();
        const onSelectVoicemail = vi.fn();
        const onSelectEntry = vi.fn();
        const history = render(
            React.createElement(PhoneHistoryList, {
                entries: [
                    {
                        id: 'call-1',
                        number: '+15550000001',
                        name: 'Alice',
                        kind: 'incoming',
                        timestamp: 'Today',
                    },
                    {
                        id: 'call-2',
                        number: '+15550000002',
                        kind: 'missed',
                        label: 'Missed call',
                        timestamp: 'Yesterday',
                    },
                    {
                        id: 'call-3',
                        number: '+15550000003',
                        kind: 'voicemail',
                        timestamp: 'Earlier',
                    },
                ],
                incomingCallContent: {
                    transcript: 'Incoming',
                    choices: [],
                    caller_name: 'Bob',
                    phone_number: '+15550000004',
                },
                hasVoicemail: true,
                onSelectIncoming,
                onSelectVoicemail,
                onSelectEntry,
            }),
        );
        fireEvent.click(history.getByLabelText('Incoming call'));
        fireEvent.click(history.getByLabelText('Voicemail'));
        fireEvent.click(history.getByText('Alice'));
        expect(onSelectEntry).toHaveBeenCalledWith('call-1');
        fireEvent.change(history.getByLabelText('Search calls'), { target: { value: 'zzz' } });
        fireEvent.keyDown(history.getByLabelText('Search calls'), { key: 'Enter' });
        expect(onSelectIncoming).toHaveBeenCalled();
        expect(onSelectVoicemail).toHaveBeenCalledTimes(1);
        expect(history.container.textContent).toContain('No results for "zzz".');

        history.rerender(
            React.createElement(PhoneHistoryList, {
                key: 'history-default-kind',
                entries: [
                    {
                        id: 'call-4',
                        number: '+15550000005',
                        kind: 'incoming',
                        timestamp: 'Later',
                    },
                ],
                incomingCallContent: null,
                hasVoicemail: false,
                onSelectIncoming,
                onSelectVoicemail,
                onSelectEntry,
            }),
        );
        expect(history.container.textContent).toContain('Incoming');
        fireEvent.click(history.getByRole('button'));
        expect(onSelectEntry).toHaveBeenCalledWith('call-4');

        history.rerender(
            React.createElement(PhoneHistoryList, {
                entries: [],
                incomingCallContent: null,
                hasVoicemail: false,
                onSelectIncoming,
                onSelectVoicemail,
            }),
        );
        expect(history.container.textContent).toContain('No recent calls.');
        history.unmount();

        const onNavigate = vi.fn();
        const onAction = vi.fn();
        const onDismissIncoming = vi.fn();
        const onBack = vi.fn();
        const phone = render(
            React.createElement(PhoneSimulatorView, {
                payload: null,
                phoneCapabilities: { dial: true, voicemail: true, directory: true },
                screen: 'history',
                onNavigate,
                onAction,
            }),
        );
        expect(phone.container.textContent).toContain('No phone for this scenario.');

        phone.rerender(
            React.createElement(PhoneSimulatorView, {
                payload: { content: null as never, chosenIndex: null },
                phoneCapabilities: { dial: true, voicemail: true, directory: true },
                screen: 'incoming_call',
                onNavigate,
                onAction,
            }),
        );
        expect(phone.container.textContent).toContain('No incoming call for this scenario.');

        phone.rerender(
            React.createElement(PhoneSimulatorView, {
                payload: {
                    content: {
                        transcript: 'Incoming call',
                        choices: [],
                        caller_name: 'Bob',
                        phone_number: '+15550000004',
                    },
                    chosenIndex: null,
                    callHistory: [{ id: 'call-1', number: '+15550000001', kind: 'incoming' }],
                    voicemailTranscript: 'Leave a message',
                    voicemailCallerName: 'Alice',
                    voicemailTimestamp: 'Now',
                },
                contacts: [{ id: 'c1', displayName: 'Alice', number: '+15550000001' }],
                phoneCapabilities: { dial: true, voicemail: true, directory: true },
                screen: 'incoming_call',
                onNavigate,
                onAction,
                onDismissIncoming,
                onBack,
            }),
        );
        fireEvent.click(phone.getByLabelText('Answer call'));
        fireEvent.click(phone.getByLabelText('Decline call'));
        expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ type: 'answer_call' }));
        expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ type: 'ignore_call' }));
        expect(onDismissIncoming).toHaveBeenCalledTimes(2);

        phone.rerender(
            React.createElement(PhoneSimulatorView, {
                payload: {
                    content: {
                        transcript: 'Incoming call',
                        choices: [],
                        caller_name: 'Bob',
                        phone_number: '+15550000004',
                    },
                    chosenIndex: null,
                    callHistory: [
                        {
                            id: 'call-1',
                            number: '+15550000001',
                            kind: 'incoming',
                            timestamp: 'Today',
                        },
                    ],
                    voicemailTranscript: 'Leave a message',
                    voicemailCallerName: 'Alice',
                    voicemailTimestamp: 'Now',
                },
                contacts: [{ id: 'c1', displayName: 'Alice', number: '+15550000001' }],
                phoneCapabilities: { dial: true, voicemail: true, directory: true },
                screen: 'contacts',
                onNavigate,
                onAction,
                onDismissIncoming,
                onBack,
            }),
        );
        fireEvent.click(phone.getByLabelText('Add contact'));
        fireEvent.click(phone.getByText('Call'));
        expect(onNavigate).toHaveBeenCalledWith('add_contact');
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'dial_phone', dialedNumber: '+15550000001' }),
        );

        phone.rerender(
            React.createElement(PhoneSimulatorView, {
                payload: {
                    content: { transcript: 'Incoming call', choices: [] },
                    chosenIndex: null,
                    voicemailTranscript: 'Leave a message',
                },
                contacts: [],
                phoneCapabilities: { dial: true, voicemail: true, directory: true },
                screen: 'add_contact',
                onNavigate,
                onAction,
                onBack,
            }),
        );
        expect(phone.container.textContent).toContain(
            'Contact creation is not configured for this scenario.',
        );
        expect(phone.container.querySelectorAll('input')).toHaveLength(0);
        fireEvent.click(phone.getByRole('button', { name: 'Back to contacts' }));
        expect(onNavigate).toHaveBeenCalledWith('contacts');

        phone.rerender(
            React.createElement(PhoneSimulatorView, {
                payload: {
                    content: { transcript: 'Incoming call', choices: [] },
                    chosenIndex: null,
                    voicemailTranscript: 'Leave a message',
                    voicemailCallerName: 'Alice',
                    voicemailTimestamp: 'Now',
                },
                contacts: [],
                phoneCapabilities: { dial: true, voicemail: true, directory: true },
                screen: 'dial',
                onNavigate,
                onAction,
                onBack,
            }),
        );
        fireEvent.click(phone.getByLabelText('Digit 2 ABC'));
        fireEvent.click(phone.getByRole('button', { name: 'Call' }));
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'dial_phone', dialedNumber: '2' }),
        );

        phone.rerender(
            React.createElement(PhoneSimulatorView, {
                payload: {
                    content: { transcript: 'Incoming call', choices: [] },
                    chosenIndex: null,
                    voicemailTranscript: 'Leave a message',
                    voicemailCallerName: 'Alice',
                    voicemailTimestamp: 'Now',
                },
                contacts: [],
                phoneCapabilities: { dial: true, voicemail: true, directory: true },
                screen: 'voicemail',
                onNavigate,
                onAction,
                onBack,
            }),
        );
        expect(phone.container.textContent).toContain('Leave a message');

        phone.rerender(
            React.createElement(PhoneSimulatorView, {
                payload: {
                    content: { transcript: 'Incoming call', choices: [] },
                    chosenIndex: null,
                    voicemailTranscript: null as never,
                },
                contacts: [],
                phoneCapabilities: { dial: true, voicemail: true, directory: true },
                screen: 'voicemail',
                onNavigate,
                onAction,
                onBack,
            }),
        );
        expect(phone.container.textContent).toContain('No voicemail.');

        phone.rerender(
            React.createElement(PhoneSimulatorView, {
                payload: {
                    content: {
                        transcript: 'Incoming call',
                        choices: [],
                        caller_name: 'Bob',
                        phone_number: '+15550000004',
                    },
                    chosenIndex: null,
                    callHistory: [
                        {
                            id: 'call-1',
                            number: '+15550000001',
                            kind: 'incoming',
                            timestamp: 'Today',
                        },
                        {
                            id: 'call-2',
                            number: '+15550000002',
                            kind: 'outgoing',
                            label: 'Outbound call',
                            timestamp: 'Yesterday',
                        },
                    ],
                    voicemailTranscript: 'Leave a message',
                },
                contacts: [],
                phoneCapabilities: { dial: true, voicemail: true, directory: true },
                screen: 'history',
                onNavigate,
                onAction,
                onDismissIncoming,
                onBack,
            }),
        );
        expect(phone.container.textContent).toContain('Call History');
        fireEvent.click(phone.getByLabelText('Incoming call'));
        fireEvent.click(phone.getByLabelText('Voicemail'));
        fireEvent.click(phone.getByLabelText('Dial'));
        fireEvent.click(phone.getByLabelText('Back'));
        expect(onNavigate).toHaveBeenCalledWith('incoming_call');
        expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ type: 'open_voicemail' }));
        expect(onNavigate).toHaveBeenCalledWith('voicemail');
        expect(onNavigate).toHaveBeenCalledWith('dial');
        expect(onBack).toHaveBeenCalled();

        phone.rerender(
            React.createElement(PhoneSimulatorView, {
                payload: {
                    content: { transcript: 'Incoming call', choices: [] },
                    chosenIndex: null,
                },
                contacts: [],
                phoneCapabilities: { dial: true, voicemail: true, directory: true },
                screen: 'contacts',
                onNavigate,
                onAction,
                onBack,
            }),
        );
        expect(phone.container.textContent).toContain('No contacts.');
    });
});
