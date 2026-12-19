// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import PhoneHistoryList from '../src/views/phone/PhoneHistoryList';
import PhoneSimulatorView from '../src/views/phone/PhoneSimulatorView';
import type { PhoneVoicemailViewProps } from '../src/views/phone/PhoneVoicemailView';

// The real voicemail header is title-only. Exercise the supplied navigation callback separately.
vi.mock('../src/views/phone/PhoneVoicemailView.js', () => ({
    default: ({ onBack }: PhoneVoicemailViewProps) =>
        React.createElement('button', { onClick: onBack }, 'Return from voicemail'),
}));

describe('phone history list', () => {
    it('covers explicit history kinds, timestamp search, and non-actionable rows', () => {
        const onSelectIncoming = vi.fn();
        const onSelectVoicemail = vi.fn();

        const renderer = render(
            React.createElement(PhoneHistoryList, {
                entries: [
                    {
                        id: 'v1',
                        number: '+15550000001',
                        kind: 'voicemail',
                        label: 'Voicemail alert',
                        timestamp: 'Monday',
                    },
                    {
                        id: 'o1',
                        number: '+15550000002',
                        kind: 'outgoing',
                        label: 'Out to support',
                        timestamp: 'Tuesday',
                    },
                    {
                        id: 'u1',
                        number: '+15550000003',
                        kind: 'unknown',
                        label: 'Something else',
                        timestamp: 'Wednesday',
                    },
                ],
                incomingCallContent: {
                    transcript: 'Incoming',
                    choices: [],
                    caller_name: 'Caller',
                    phone_number: '+15550000009',
                },
                hasVoicemail: true,
                onSelectIncoming,
                onSelectVoicemail,
            }),
        );

        expect(renderer.container.textContent).toContain('Voicemail');
        expect(renderer.container.textContent).toContain('Outbound');
        expect(renderer.container.textContent).toContain('Incoming');

        fireEvent.change(renderer.getByLabelText('Search calls'), { target: { value: 'Tuesday' } });
        const filteredText = renderer.container.textContent;
        expect(filteredText).toContain('Tuesday');
        expect(filteredText).not.toContain('Monday');
        expect(filteredText).not.toContain('Wednesday');
    });

    it('covers incoming-number search, custom-kind fallback labels, and unknown passive rows', () => {
        const onSelectIncoming = vi.fn();
        const onSelectVoicemail = vi.fn();

        const renderer = render(
            React.createElement(PhoneHistoryList, {
                entries: [
                    { id: 'custom-1', number: '', kind: 'mystery' as never, timestamp: 'Soon' },
                    {
                        id: 'voice-1',
                        number: '+15550000003',
                        kind: 'voicemail',
                        timestamp: 'Later',
                    },
                ],
                incomingCallContent: {
                    transcript: 'Incoming',
                    choices: [],
                    caller_name: '',
                    phone_number: '+15550000077',
                },
                hasVoicemail: true,
                onSelectIncoming,
                onSelectVoicemail,
            }),
        );

        expect(renderer.container.textContent).toContain('Unknown');
        expect(renderer.container.textContent).toContain('Call');

        fireEvent.change(renderer.getByLabelText('Search calls'), { target: { value: '0077' } });
        expect(renderer.container.textContent).toContain('+1 555 000 0077');
        expect(renderer.container.textContent).not.toContain('Later');

        fireEvent.change(renderer.getByLabelText('Search calls'), { target: { value: 'voice' } });
        expect(renderer.container.textContent).toContain('Voicemail');

        fireEvent.click(renderer.getByLabelText('Voicemail'));
        expect(onSelectVoicemail).toHaveBeenCalledTimes(1);
        expect(onSelectIncoming).not.toHaveBeenCalled();
    });

    it('covers voicemail history row selection, timestamp-only matches, and incoming-number filtering', () => {
        const onSelectIncoming = vi.fn();
        const onSelectVoicemail = vi.fn();
        const onSelectEntry = vi.fn();

        const renderer = render(
            React.createElement(PhoneHistoryList, {
                entries: [
                    {
                        id: 'call-1',
                        number: '+15550000001',
                        kind: 'incoming',
                        timestamp: 'Tomorrow',
                    },
                    { id: 'call-2', number: '', kind: 'voicemail', name: 'Mailbox' },
                ],
                incomingCallContent: {
                    transcript: 'Incoming',
                    choices: [],
                    phone_number: '+15550009999',
                },
                hasVoicemail: false,
                onSelectIncoming,
                onSelectVoicemail,
                onSelectEntry,
            }),
        );

        fireEvent.change(renderer.getByLabelText('Search calls'), {
            target: { value: 'Tomorrow' },
        });
        expect(renderer.container.textContent).toContain('Tomorrow');

        fireEvent.change(renderer.getByLabelText('Search calls'), { target: { value: '9999' } });
        expect(renderer.container.textContent).toContain('+15550009999');

        fireEvent.change(renderer.getByLabelText('Search calls'), { target: { value: 'Mailbox' } });
        expect(renderer.container.textContent).toContain('Voicemail');

        fireEvent.click(renderer.getByText('Mailbox'));
        expect(onSelectVoicemail).toHaveBeenCalledTimes(1);
        expect(onSelectEntry).not.toHaveBeenCalled();
        expect(onSelectIncoming).not.toHaveBeenCalled();
    });

    it('wires the default voicemail back handler when no explicit handler is provided', () => {
        const onNavigate = vi.fn();

        const renderer = render(
            React.createElement(PhoneSimulatorView, {
                payload: {
                    content: { transcript: 'Incoming call', choices: [] },
                    chosenIndex: null,
                    voicemailTranscript: 'Leave a message',
                },
                contacts: [],
                phoneCapabilities: { dial: true, voicemail: true, directory: true },
                screen: 'voicemail',
                onNavigate,
                onAction: vi.fn(),
            }),
        );

        fireEvent.click(renderer.getByRole('button', { name: 'Return from voicemail' }));
        expect(onNavigate).toHaveBeenCalledWith('history');
    });
});
