// @vitest-environment jsdom
import { act, fireEvent, render } from '@testing-library/react';
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SmsSimulatorView from '../src/views/messages/SmsSimulatorView';

afterEach(() => {
    vi.useRealTimers();
});

describe('sms thread view', () => {
    it('covers sms thread rendering, delayed reveal, attachments, and reply actions', () => {
        vi.useFakeTimers();
        const onAction = vi.fn();
        const onRevealNext = vi.fn();
        const onBack = vi.fn();

        const sms = render(
            React.createElement(SmsSimulatorView, {
                payload: null,
                visibleCount: 0,
                onAction,
                onRevealNext,
            }),
        );
        expect(sms.container.textContent).toContain('No messages for this scenario.');

        sms.rerender(
            React.createElement(SmsSimulatorView, {
                payload: {
                    thread: {
                        messages: [
                            {
                                from: 'them',
                                text: 'Hello',
                                delay_seconds: 1,
                                timestamp: '09:00',
                            },
                            {
                                from: 'me',
                                text: 'Attachment',
                                attachment: { label: 'invoice.pdf', url: '/invoice.pdf' },
                                delay_seconds: 1,
                            },
                            {
                                from: 'them',
                                text: 'No url attachment',
                                attachment: { label: 'note.txt' },
                            },
                        ],
                        sender_display_name: 'Security Team',
                        links: [
                            { href: 'https://example.test', text: 'Open example' },
                            {
                                href: 'https://example.test/doc',
                                text: 'Doc',
                                title: 'Reference',
                            },
                        ],
                    },
                    visibleMessageCount: 3,
                },
                visibleCount: 3,
                onAction,
                onRevealNext,
                onBack,
                showReplyBox: true,
            }),
        );
        act(() => {
            vi.runAllTimers();
        });
        expect(onRevealNext).toHaveBeenCalledTimes(3);
        fireEvent.click(sms.getByLabelText('Open attachment: invoice.pdf'));
        fireEvent.click(sms.getByLabelText('Link: Open example'));
        fireEvent.click(sms.getByLabelText('Link: Doc'));
        fireEvent.change(sms.getByLabelText('Reply to message'), { target: { value: ' Reply ' } });
        fireEvent.click(sms.getByRole('button', { name: 'Send' }));
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'click_link', href: '/invoice.pdf' }),
        );
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'click_link', href: 'https://example.test' }),
        );
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'send_reply', replyText: 'Reply' }),
        );
        expect(onBack).not.toHaveBeenCalled();

        sms.rerender(
            React.createElement(SmsSimulatorView, {
                payload: {
                    thread: { messages: [], sender_number: '+1555' },
                    visibleMessageCount: 0,
                },
                visibleCount: 0,
                onAction,
                onRevealNext,
                showReplyBox: false,
            }),
        );
        expect(sms.container.textContent).toContain('No messages in this thread.');
    });

    it('covers sms sender fallbacks, null delayed messages, and enter-to-send replies', () => {
        vi.useFakeTimers();
        const onAction = vi.fn();
        const onRevealNext = vi.fn();

        const renderer = render(
            React.createElement(SmsSimulatorView, {
                payload: {
                    thread: {
                        messages: [
                            null as never,
                            { from: 'them', text: 'Hello', delay_seconds: 1 },
                        ],
                        sender_number: '+15550000077',
                        links: [{ href: 'https://example.test/fallback', text: '' }],
                    },
                    visibleMessageCount: 0,
                },
                visibleCount: 0,
                onAction,
                onRevealNext,
            }),
        );

        expect(renderer.container.textContent).toContain('+1 555 000 0077');
        expect(renderer.container.textContent).toContain('No messages in this thread.');

        act(() => {
            vi.runAllTimers();
        });
        expect(onRevealNext).toHaveBeenCalledTimes(1);

        fireEvent.change(renderer.getByLabelText('Reply to message'), {
            target: { value: ' Enter send ' },
        });
        fireEvent.click(renderer.getByRole('button', { name: 'Send' }));
        fireEvent.click(renderer.getByLabelText('Link: https://example.test/fallback'));
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'send_reply', replyText: 'Enter send' }),
        );
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'click_link', href: 'https://example.test/fallback' }),
        );
    });

    it('covers sms unknown sender fallback and title-only links', () => {
        const onAction = vi.fn();

        const renderer = render(
            React.createElement(SmsSimulatorView, {
                payload: {
                    thread: {
                        messages: [{ from: 'them', text: 'Hello', timestamp: '09:30' }],
                        links: [{ title: 'Portal only' } as never],
                    },
                    visibleMessageCount: 1,
                },
                visibleCount: 1,
                onAction,
                onRevealNext: vi.fn(),
            }),
        );

        expect(renderer.container.textContent).toContain('Unknown');
        expect(renderer.container.textContent).toContain('Portal only');

        fireEvent.click(renderer.getByLabelText(/^Link:/));
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'click_link', href: undefined, linkIndex: 0 }),
        );
    });
});
