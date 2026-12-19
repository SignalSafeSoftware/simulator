// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import ContactsView from '../src/views/contacts/ContactsView';
import EmailMessageDetail from '../src/views/email/EmailMessageDetail';
import EmailInboxList from '../src/views/email/EmailInboxList';
import MessagesThreadListView from '../src/views/messages/MessagesThreadListView';
import PhoneHistoryList from '../src/views/phone/PhoneHistoryList';
import SmsSimulatorView from '../src/views/messages/SmsSimulatorView';

describe('simulator accessible list views', () => {
    it('renders inbox rows as buttons and still selects a message', () => {
        const onSelectMessage = vi.fn();
        const onCompose = vi.fn();
        const onSearchSubmit = vi.fn();

        const view = render(
            React.createElement(EmailInboxList, {
                inbox: [
                    {
                        id: 'm1',
                        subject: 'Subject',
                        from: 'sender@example.test',
                        from_display_name: 'Sender Name',
                        unread: true,
                        date_at: 'Today',
                    },
                ],
                selectedMessageId: null,
                onSelectMessage,
                onCompose,
                onSearchSubmit,
            }),
        );

        const composeButton = screen.getByLabelText('Compose email');
        expect(screen.getByRole('button', { name: /Sender Name/ }).getAttribute('type')).toBe(
            'button',
        );

        expect(view.container.textContent).toContain('Sender Name');
        expect(view.container.textContent).toContain('Today');

        fireEvent.click(composeButton);
        fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'zzz' } });
        fireEvent.keyDown(screen.getByLabelText('Search'), {
            key: 'Enter',
        });

        expect(onCompose).toHaveBeenCalledTimes(1);
        expect(onSearchSubmit).toHaveBeenCalled();
        expect(view.container.textContent).toContain('No results for "zzz".');

        view.rerender(
            React.createElement(EmailInboxList, {
                key: 'email-inbox-reset',
                inbox: [
                    {
                        id: 'm1',
                        subject: 'Subject',
                        from: 'sender@example.test',
                        unread: true,
                    },
                ],
                selectedMessageId: null,
                onSelectMessage,
            }),
        );

        fireEvent.click(screen.getByRole('button', { name: /Subject/ }));

        expect(onSelectMessage).toHaveBeenCalledWith('m1');
    });

    it('covers controlled inbox search, trash empty state, and selected row styling', () => {
        const onSelectMessage = vi.fn();
        const onSearchChange = vi.fn();
        const onSearchSubmit = vi.fn();

        const view = render(
            React.createElement(EmailInboxList, {
                inbox: [
                    {
                        id: 'm1',
                        subject: 'Reset password',
                        from: 'alerts@example.test',
                        snippet: 'Review your login attempt',
                    },
                ],
                selectedMessageId: 'm1',
                onSelectMessage,
                searchQuery: 'alerts',
                onSearchChange,
                onSearchSubmit,
            }),
        );

        expect(screen.getByRole('button', { name: /Reset password/ }).classList).toContain(
            'simulator-surface--selected',
        );

        fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'reset' } });
        fireEvent.keyDown(screen.getByLabelText('Search'), {
            key: 'Enter',
        });
        expect(onSearchChange).toHaveBeenCalledWith('reset');
        expect(onSearchSubmit).toHaveBeenCalledWith('alerts');

        view.rerender(
            React.createElement(EmailInboxList, {
                inbox: [],
                selectedMessageId: null,
                onSelectMessage,
                folderLabel: 'Deleted mail',
                folder: 'trash',
            }),
        );
        expect(view.container.textContent).toContain('No emails in Trash.');
    });

    it('covers inbox sender-field searches and default empty search submit handler', () => {
        const onSelectMessage = vi.fn();

        const view = render(
            React.createElement(EmailInboxList, {
                inbox: [
                    {
                        id: 'm1',
                        subject: 'Quarterly notice',
                        from: 'alerts@example.test',
                        from_display_name: 'Security Team',
                        snippet: 'Review your activity',
                    },
                ],
                selectedMessageId: null,
                onSelectMessage,
            }),
        );

        fireEvent.change(screen.getByLabelText('Search'), {
            target: { value: 'alerts@example.test' },
        });
        fireEvent.keyDown(screen.getByLabelText('Search'), {
            key: 'Enter',
        });
        expect(view.container.textContent).toContain('Security Team');

        fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'Security Team' } });
        expect(view.container.textContent).toContain('Security Team');
        expect(view.container.textContent).not.toContain('No results for');

        view.rerender(
            React.createElement(EmailInboxList, {
                inbox: [],
                selectedMessageId: null,
                onSelectMessage,
            }),
        );
        expect(view.container.textContent).toContain('No emails.');
    });

    it('covers inbox search with missing subject and sender fields', () => {
        const view = render(
            React.createElement(EmailInboxList, {
                inbox: [
                    {
                        id: 'm2',
                        // @ts-expect-error A missing subject from untyped input must retain its runtime fallback.
                        subject: undefined,
                        // @ts-expect-error A missing sender from untyped input must retain its runtime fallback.
                        from: undefined,
                        from_display_name: undefined,
                        snippet: 'Only snippet text',
                    },
                ],
                selectedMessageId: null,
                onSelectMessage: vi.fn(),
            }),
        );

        fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'snippet' } });

        expect(view.container.textContent).toContain('Only snippet text');
        expect(view.container.textContent).not.toContain('No results for');
    });

    it('renders phone contact rows as buttons and still opens the selected contact', () => {
        const onOpenContact = vi.fn();

        render(
            React.createElement(ContactsView, {
                contacts: [{ id: 'c1', displayName: 'Ada Lovelace', number: '555-0100' }],
                onBack: vi.fn(),
                phoneLocalNavItems: [{ id: 'contacts', label: 'Contacts' }],
                onOpenContact,
            }),
        );

        const rowButton = screen.getByRole('button', { name: /Ada Lovelace/ });
        expect(rowButton.classList).toContain('simulator-border--top-none');

        fireEvent.click(rowButton);

        expect(onOpenContact).toHaveBeenCalledWith('c1');
    });

    it('renders actionable phone history rows as buttons and passive rows as non-buttons', () => {
        const view = render(
            React.createElement(PhoneHistoryList, {
                entries: [
                    {
                        id: 'call-1',
                        number: '555-0100',
                        kind: 'incoming',
                    },
                ],
                incomingCallContent: {
                    transcript: 'Call now.',
                    choices: [],
                    caller_name: 'Security Team',
                },
                hasVoicemail: true,
                onSelectIncoming: vi.fn(),
                onSelectVoicemail: vi.fn(),
            }),
        );

        expect(screen.getAllByRole('button').length).toBeGreaterThanOrEqual(2);
        expect(
            view.container.querySelector(
                'div.simulator-surface--white, div.simulator-surface--light',
            ),
        ).not.toBeNull();
    });

    it('renders the sms message timeline with native list markup', () => {
        render(
            React.createElement(SmsSimulatorView, {
                payload: {
                    thread: {
                        messages: [{ from: 'them', text: 'Hello' }],
                        sender_display_name: 'Security Team',
                    },
                    visibleMessageCount: 1,
                },
                visibleCount: 1,
                onAction: vi.fn(),
                onRevealNext: vi.fn(),
            }),
        );

        const timeline = screen.getByLabelText('Message timeline');
        expect(timeline.localName).toBe('ul');
        expect(timeline.querySelectorAll('li')).toHaveLength(1);
    });

    it('covers email message detail fallback fields and action buttons', () => {
        const onAction = vi.fn();
        const onBack = vi.fn();

        const view = render(
            React.createElement(EmailMessageDetail, {
                message: {
                    from: 'sender@example.test',
                    from_display_name: '',
                    to: undefined,
                    subject: undefined,
                    body: undefined,
                    links: [
                        { href: 'https://example.test', text: '' },
                        { href: 'https://example.test', text: '' },
                    ],
                    attachment_name: 'invoice.pdf',
                    attachment_type: '',
                } as never,
                onAction,
            }),
        );

        const text = view.container.textContent;
        expect(text).toContain('From: sender@example.test');
        expect(text).toContain('To: ');
        expect(text).toContain('(No subject)');
        expect(view.container.querySelector('.prototype-message-body')?.childNodes).toHaveLength(0);
        expect(screen.queryByLabelText('Back to inbox')).toBeNull();

        const links = screen.getAllByRole('button', { name: 'https://example.test' });
        expect(links).toHaveLength(2);
        fireEvent.click(links[0]!);
        fireEvent.click(screen.getByLabelText('Open attachment'));
        fireEvent.click(screen.getByLabelText('Download attachment'));
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'click_link', href: 'https://example.test' }),
        );
        expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ type: 'open_attachment' }));
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'download_attachment' }),
        );

        view.rerender(
            React.createElement(EmailMessageDetail, {
                message: {
                    from: 'sender@example.test',
                    from_display_name: 'Sender Name',
                    to: 'user@example.test',
                    subject: 'Subject',
                    body: 'Body',
                    links: [],
                } as never,
                onAction,
                onBack,
            }),
        );
        expect(screen.getByRole('button', { name: 'Forward' }).hasAttribute('disabled')).toBe(true);
        expect(screen.getByRole('button', { name: 'Dispose' }).hasAttribute('disabled')).toBe(true);
        fireEvent.click(screen.getByLabelText('Back'));
        expect(onBack).toHaveBeenCalledTimes(1);

        view.rerender(
            React.createElement(EmailMessageDetail, {
                message: {
                    from: undefined,
                    from_display_name: null,
                    to: 'user@example.test',
                    subject: 'No sender',
                    body: 'Body',
                    links: [{ text: 'Open portal' }, { title: 'Portal only' }],
                } as never,
                onAction,
            }),
        );
        expect(view.container.textContent).toContain('From: ');
        fireEvent.click(screen.getByRole('button', { name: 'Open portal' }));
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'click_link', href: undefined }),
        );
    });

    it('renders thread rows as buttons and covers compose and search handlers', () => {
        const onSelectThread = vi.fn();
        const onCompose = vi.fn();

        const view = render(
            React.createElement(MessagesThreadListView, {
                threads: [
                    {
                        id: 't1',
                        preview: 'Preview text',
                        senderName: 'Security Team',
                        timestamp: '09:00',
                        unread: true,
                    },
                ],
                onSelectThread,
                onCompose,
            }),
        );

        fireEvent.click(screen.getByLabelText('New thread'));
        fireEvent.change(screen.getByLabelText('Search threads'), { target: { value: 'zzz' } });
        fireEvent.keyDown(screen.getByLabelText('Search threads'), {
            key: 'Enter',
        });
        expect(onCompose).toHaveBeenCalledTimes(1);
        expect(view.container.textContent).toContain('No results for "zzz".');

        view.rerender(
            React.createElement(MessagesThreadListView, {
                key: 'thread-reset',
                threads: [
                    {
                        id: 't1',
                        preview: 'Preview text',
                        senderName: 'Security Team',
                        timestamp: '09:00',
                    },
                ],
                onSelectThread,
                onCompose,
            }),
        );
        fireEvent.click(screen.getByRole('button', { name: 'Security Team Preview text 09:00' }));
        expect(onSelectThread).toHaveBeenCalledWith('t1');

        view.rerender(
            React.createElement(MessagesThreadListView, {
                threads: [],
                onSelectThread,
            }),
        );
        expect(view.container.textContent).toContain('No conversations.');
    });

    it('covers thread sender fallbacks, search matches, and non-top-row border styling', () => {
        const onSelectThread = vi.fn();

        const view = render(
            React.createElement(MessagesThreadListView, {
                threads: [
                    {
                        id: 't1',
                        preview: 'Security notice',
                        senderNumber: '+15550000001',
                        unread: false,
                    },
                    {
                        id: 't2',
                        // @ts-expect-error A missing preview from untyped input must retain its runtime fallback.
                        preview: undefined,
                    },
                ],
                onSelectThread,
            }),
        );

        expect(view.container.textContent).toContain('+1 555 000 0001');
        expect(view.container.textContent).toContain('Unknown');
        const rowButtons = view.container.querySelectorAll('button.simulator-messages__thread-row');
        expect(rowButtons[1]!.className).toContain('simulator-border--top-none');

        fireEvent.change(screen.getByLabelText('Search threads'), { target: { value: '0001' } });
        expect(view.container.textContent).toContain('+1 555 000 0001');
        expect(view.container.textContent).not.toContain('No sender preview');

        fireEvent.change(screen.getByLabelText('Search threads'), { target: { value: 'preview' } });
        expect(view.container.textContent).toContain('No results for "preview".');
    });
});
