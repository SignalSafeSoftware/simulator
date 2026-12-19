// @vitest-environment jsdom
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import BrowserPageRenderer from '../src/views/browser/BrowserPageRenderer';
import BrowserSimulatorView from '../src/views/browser/BrowserSimulatorView';
import EmailSimulatorView from '../src/views/email/EmailSimulatorView';

describe('browser and email views', () => {
    it('covers browser simulator states and page renderer variants', () => {
        const onAction = vi.fn();
        const onBack = vi.fn();

        const renderer = render(
            React.createElement(BrowserSimulatorView, {
                payload: null,
                screen: 'landing',
                onAction,
            }),
        );
        expect(renderer.container.textContent).toContain('No browser for this scenario.');

        renderer.rerender(
            React.createElement(BrowserSimulatorView, {
                payload: { pages: [], defaultPageId: 'landing' },
                screen: 'landing',
                onAction,
            }),
        );
        expect(renderer.container.textContent).toContain('No pages for this site.');

        renderer.rerender(
            React.createElement(BrowserSimulatorView, {
                payload: {
                    defaultPageId: 'landing',
                    pages: [
                        {
                            id: 'landing',
                            url: 'https://phish.example.test',
                            title: 'Landing',
                            layout: 'content',
                            content: 'Read this first',
                            warningBanner: 'Warning',
                            showMediaPlaceholder: true,
                            buttons: [
                                {
                                    label: 'Continue',
                                    href: 'https://phish.example.test/next',
                                    targetPageId: 'next',
                                },
                            ],
                        },
                    ],
                },
                screen: 'landing',
                stack: ['previous'],
                onAction,
                onBack,
            }),
        );
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'open_page', pageId: 'landing' }),
        );
        fireEvent.click(renderer.getByText('Continue'));
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'click_link',
                href: 'https://phish.example.test/next',
                linkIndex: 0,
                pageId: 'next',
            }),
        );

        const callsAfterFirstOpen = onAction.mock.calls.length;
        renderer.rerender(
            React.createElement(BrowserSimulatorView, {
                payload: {
                    defaultPageId: 'landing',
                    pages: [
                        {
                            id: 'landing',
                            url: 'https://phish.example.test',
                            title: 'Landing',
                            layout: 'content',
                            content: 'Read this first',
                        },
                    ],
                },
                screen: 'landing',
                onAction,
            }),
        );
        expect(onAction.mock.calls).toHaveLength(callsAfterFirstOpen);

        renderer.rerender(
            React.createElement(BrowserSimulatorView, {
                payload: {
                    defaultPageId: 'landing',
                    pages: [
                        {
                            id: 'landing',
                            url: 'https://fallback.example.test',
                            title: 'Fallback Landing',
                            layout: 'content',
                            content: 'Fallback content',
                        },
                    ],
                },
                screen: 'missing-page',
                onAction,
            }),
        );
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'open_page', pageId: 'landing' }),
        );

        const pageRenderer = render(
            React.createElement(BrowserPageRenderer, {
                page: {
                    id: 'login',
                    url: 'https://secure.example.test/login',
                    title: 'Secure Login',
                    layout: 'login',
                    content: 'Sign in',
                    formFields: [
                        { name: 'email', label: 'Email', type: 'email' },
                        { name: 'password', label: 'Password', type: 'password' },
                    ],
                },
                onAction,
                onBack,
            }),
        );
        fireEvent.click(pageRenderer.getByRole('button', { name: 'Submit' }));
        fireEvent.click(pageRenderer.getByText('Cancel'));
        expect(onBack).toHaveBeenCalled();

        pageRenderer.rerender(
            React.createElement(BrowserPageRenderer, {
                page: {
                    id: 'download',
                    url: 'https://files.example.test/download',
                    title: 'Download',
                    layout: 'download',
                    content: 'Download now',
                    buttons: [{ label: 'Installer', href: '/installer.exe' }],
                    warningBanner: 'Verify the source',
                    showMediaPlaceholder: true,
                },
                onAction,
            }),
        );
        fireEvent.click(pageRenderer.getByText('Installer'));
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'download_click', downloadTarget: '/installer.exe' }),
        );

        pageRenderer.rerender(
            React.createElement(BrowserPageRenderer, {
                page: {
                    id: 'fallback',
                    url: 'https://odd.example.test',
                    title: 'Odd',
                    layout: 'weird-layout',
                    content: 'Fallback page',
                    buttons: [{ label: 'Open', href: '/open', targetPageId: 'odd-target' }],
                },
                onAction,
            }),
        );
        fireEvent.click(pageRenderer.getByText('Open'));
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'click_link',
                href: '/open',
                linkIndex: 0,
                pageId: 'odd-target',
            }),
        );

        pageRenderer.rerender(
            React.createElement(BrowserPageRenderer, {
                page: {
                    id: 'result',
                    url: 'https://secure.example.test/result',
                    title: 'Done',
                    layout: 'result',
                },
                onAction,
            }),
        );
        expect(pageRenderer.container.textContent).toContain('Simulation complete.');
    });

    it('covers email simulator list, detail fallback, and compose flows', () => {
        const onAction = vi.fn();
        const onSelectMessage = vi.fn();
        const onBack = vi.fn();
        const onNavigate = vi.fn();

        const renderer = render(
            React.createElement(EmailSimulatorView, {
                payload: {
                    inbox: [
                        {
                            id: 'm1',
                            subject: 'Inbox subject',
                            from: 'inbox@example.test',
                            snippet: 'Inbox snippet',
                        },
                    ],
                    outbox: [{ id: 'm2', subject: 'Outbox subject', from: 'outbox@example.test' }],
                    trash: [{ id: 'm3', subject: 'Trash subject', from: 'trash@example.test' }],
                    selectedMessage: null,
                    selectedMessageId: null,
                },
                screen: 'list',
                selectedMessageId: null,
                onAction,
                onSelectMessage,
                onBack,
                onNavigate,
            }),
        );
        expect(renderer.container.textContent).toContain('Inbox snippet');

        fireEvent.click(renderer.getByLabelText('Compose email'));
        expect(onNavigate).toHaveBeenCalledWith('compose');

        renderer.rerender(
            React.createElement(EmailSimulatorView, {
                payload: {
                    inbox: [
                        {
                            id: 'm1',
                            subject: 'Inbox subject',
                            from: 'inbox@example.test',
                            snippet: 'Inbox snippet',
                        },
                    ],
                    outbox: [{ id: 'm2', subject: 'Outbox subject', from: 'outbox@example.test' }],
                    trash: [{ id: 'm3', subject: 'Trash subject', from: 'trash@example.test' }],
                    selectedMessage: null,
                    selectedMessageId: null,
                },
                screen: 'detail',
                selectedMessageId: 'm1',
                onAction,
                onSelectMessage,
                onBack,
                onNavigate,
            }),
        );
        expect(renderer.container.querySelector('.prototype-message-body')?.textContent).toBe(
            'Inbox snippet',
        );

        renderer.rerender(
            React.createElement(EmailSimulatorView, {
                payload: {
                    inbox: [],
                    outbox: [],
                    trash: [],
                    selectedMessage: {
                        subject: 'Detail subject',
                        from: 'detail@example.test',
                        body: 'Body text',
                        links: [{ href: 'https://detail.example.test', text: 'Open detail' }],
                        attachment_name: 'invoice.pdf',
                        attachment_type: 'pdf',
                    },
                    selectedMessageId: 'detail-1',
                },
                screen: 'detail',
                selectedMessageId: 'detail-1',
                onAction,
                onSelectMessage,
                onBack,
                onNavigate,
            }),
        );
        fireEvent.click(renderer.getByLabelText('Open detail'));
        fireEvent.click(renderer.getByLabelText('Open attachment'));
        fireEvent.click(renderer.getByLabelText('Download attachment'));
        fireEvent.click(renderer.getByLabelText('Reply'));
        expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ type: 'click_link' }));
        expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ type: 'open_attachment' }));
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'download_attachment' }),
        );
        expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ type: 'send_reply' }));

        renderer.rerender(
            React.createElement(EmailSimulatorView, {
                payload: null,
                screen: 'compose',
                selectedMessageId: null,
                onAction,
                onSelectMessage,
                onBack,
                onNavigate,
            }),
        );
        expect(renderer.getByLabelText('Send').hasAttribute('disabled')).toBe(true);
        onBack.mockClear();
        const form = renderer.container.querySelector('form');
        if (!form) throw new Error('Expected email compose form');
        fireEvent.submit(form);
        expect(onBack).not.toHaveBeenCalled();
        fireEvent.click(renderer.getByLabelText('Cancel'));
        expect(onBack).toHaveBeenCalledOnce();

        renderer.rerender(
            React.createElement(EmailSimulatorView, {
                payload: {
                    inbox: [
                        {
                            id: 'm1',
                            subject: 'Inbox subject',
                            from: 'inbox@example.test',
                            snippet: 'Inbox snippet',
                        },
                    ],
                    outbox: [
                        {
                            id: 'm2',
                            subject: 'Outbox subject',
                            from: 'outbox@example.test',
                            snippet: 'Outbox snippet',
                        },
                    ],
                    trash: [],
                    selectedMessage: null,
                    selectedMessageId: null,
                },
                screen: 'outbox',
                selectedMessageId: null,
                onAction,
                onSelectMessage,
                onBack,
                onNavigate,
            }),
        );
        expect(renderer.container.textContent).toContain('Outbox snippet');
        fireEvent.click(renderer.getByLabelText('Compose email'));
        fireEvent.click(renderer.getByLabelText('Trash'));
        fireEvent.click(renderer.getByLabelText('Back'));
        expect(onNavigate).toHaveBeenCalledWith('compose');
        expect(onNavigate).toHaveBeenCalledWith('trash');
        expect(onBack).toHaveBeenCalled();

        renderer.rerender(
            React.createElement(EmailSimulatorView, {
                payload: {
                    inbox: [],
                    outbox: [],
                    trash: [],
                    selectedMessage: null,
                    selectedMessageId: null,
                },
                screen: 'trash',
                selectedMessageId: null,
                onAction,
                onSelectMessage,
                onBack,
                onNavigate,
            }),
        );
        expect(renderer.container.textContent).toContain('No emails in Trash.');

        renderer.rerender(
            React.createElement(EmailSimulatorView, {
                payload: {
                    inbox: [
                        {
                            id: 'm1',
                            subject: 'Inbox subject',
                            from: 'inbox@example.test',
                            snippet: 'Inbox snippet',
                        },
                    ],
                    outbox: [],
                    trash: [],
                    selectedMessage: null,
                    selectedMessageId: null,
                },
                screen: 'detail',
                selectedMessageId: 'missing-message',
                onAction,
                onSelectMessage,
                onBack,
                onNavigate,
            }),
        );
        expect(renderer.container.textContent).toContain('Inbox snippet');

        fireEvent.click(renderer.getByLabelText('Compose email'));
        expect(onNavigate).toHaveBeenCalledWith('compose');

        renderer.rerender(
            React.createElement(EmailSimulatorView, {
                payload: {
                    inbox: [],
                    outbox: [{ id: 'm2', subject: 'Outbox subject', from: 'outbox@example.test' }],
                    trash: [],
                    selectedMessage: null,
                    selectedMessageId: null,
                },
                screen: 'detail',
                selectedMessageId: 'm2',
                onAction,
                onSelectMessage,
                onBack,
                onNavigate,
            }),
        );
        expect(renderer.container.querySelector('.prototype-message-body')?.textContent).toBe('');
    });
});
