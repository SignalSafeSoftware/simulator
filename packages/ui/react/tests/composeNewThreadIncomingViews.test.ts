// @vitest-environment jsdom
import { render, fireEvent, act } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import DirectoryView from '../src/views/contacts/DirectoryView';
import EmailComposeView from '../src/views/email/EmailComposeView';
import MessagesNewThreadView from '../src/views/messages/MessagesNewThreadView';
import PhoneIncomingScene from '../src/views/phone/PhoneIncomingScene';

describe('compose, new thread and incoming call views', () => {
    it('covers standalone compose, new-thread, and incoming-call views', async () => {
        const onCancel = vi.fn();
        const onSend = vi.fn();
        const composeRenderer = render(
            React.createElement(EmailComposeView, {
                onSend,
                onCancel,
            }),
        );
        for (const [label, value] of [
            ['TO', ' user@example.test '],
            ['BCC', 'hidden@example.test'],
            ['Subject', ' Subject '],
            ['Body', ' Body '],
        ] as const) {
            fireEvent.change(composeRenderer.getByLabelText(label), { target: { value } });
        }
        await act(async () => {
            fireEvent.click(composeRenderer.getByLabelText('Send'));
        });
        expect(onSend).toHaveBeenCalledWith({
            to: 'user@example.test',
            bcc: 'hidden@example.test',
            subject: 'Subject',
            body: ' Body ',
        });
        expect(onCancel).toHaveBeenCalled();

        const onBack = vi.fn();
        const threadRenderer = render(
            React.createElement(MessagesNewThreadView, { onBack, onSend: vi.fn() }),
        );
        composeRenderer.unmount();
        fireEvent.change(threadRenderer.getByLabelText('Phone number'), {
            target: { value: '+15551230000' },
        });
        fireEvent.change(threadRenderer.getByLabelText('Message body'), {
            target: { value: 'Hello' },
        });
        await act(async () => {
            fireEvent.click(threadRenderer.getByLabelText('Send'));
        });
        fireEvent.click(threadRenderer.getByLabelText('Cancel'));
        expect(onBack).toHaveBeenCalledTimes(2);

        const onAnswer = vi.fn();
        const onIgnore = vi.fn();
        const incomingRenderer = render(
            React.createElement(PhoneIncomingScene, {
                content: {
                    transcript: 'Incoming call.',
                    choices: [],
                    phone_number: '+15550000000',
                    caller_name: 'Security Team',
                    caller_title: 'urgent',
                    avatar_url: 'https://example.test/avatar.png',
                },
                onAnswer,
                onIgnore,
            }),
        );
        fireEvent.click(incomingRenderer.getByLabelText('Answer call'));
        fireEvent.click(incomingRenderer.getByLabelText('Decline call'));
        expect(onAnswer).toHaveBeenCalledTimes(1);
        expect(onIgnore).toHaveBeenCalledTimes(1);

        incomingRenderer.rerender(
            React.createElement(PhoneIncomingScene, {
                content: {
                    transcript: 'Incoming call.',
                    choices: [],
                    urgency: 'urgent',
                } as never,
                onAnswer,
                onIgnore,
            }),
        );
        expect(incomingRenderer.container.textContent).toContain('Unknown');
        expect(incomingRenderer.container.textContent).toContain('urgent');
        expect(incomingRenderer.container.querySelectorAll('.simulator-call-number')).toHaveLength(
            0,
        );
    });

    it('shows directory entry detail when initialSelectedDirectoryId is set', () => {
        const directoryRenderer = render(
            React.createElement(DirectoryView, {
                directory: [
                    {
                        id: 'helpdesk',
                        label: 'IT Helpdesk',
                        number: '+15550123456',
                        description: 'Password resets.',
                    },
                ],
                contacts: null,
                onBack: vi.fn(),
                onAction: vi.fn(),
                initialSelectedDirectoryId: 'helpdesk',
            }),
        );
        const text = directoryRenderer.container.textContent;
        expect(text).toContain('IT Helpdesk');
        expect(text).toContain('Password resets.');
        expect(text).toContain('Change');
    });
});
