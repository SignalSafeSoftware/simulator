// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import SimulatorReachabilityReport from '../src/developer-tools/SimulatorReachabilityReport.js';
import BrowserPageRenderer from '../src/views/browser/BrowserPageRenderer';
import ContactsView from '../src/views/contacts/ContactsView.js';
import { contactMatchesSearch, contextMatchesContact } from '../src/views/contacts/ContactsView.js';

describe('simulator UI hotspot coverage', () => {
    it('shows contact detail when initialSelectedContactId is set (title-only header optional)', () => {
        const renderer = render(
            React.createElement(ContactsView, {
                contacts: [
                    {
                        id: 'it-helpdesk',
                        displayName: 'IT Helpdesk',
                        number: '+1-555-012-3456',
                    },
                ],
                onBack: vi.fn(),
                initialSelectedContactId: 'it-helpdesk',
                contactDetailTitleOnly: true,
            }),
        );
        const text = renderer.container.textContent;
        expect(text).toContain('IT Helpdesk');
        expect(text).toContain('Phone numbers');
        expect(text).toContain('+1 555 012 3456');
        expect(text).not.toContain('← Back');
    });

    it('covers contact search helpers and contacts view states', () => {
        const contact = {
            id: 'c1',
            displayName: 'Ada Lovelace',
            number: '+1 (555) 0100',
            email: 'ada@example.test',
        };
        expect(contactMatchesSearch(contact, '')).toBe(true);
        expect(contactMatchesSearch(contact, 'Ada')).toBe(true);
        expect(contactMatchesSearch(contact, '0100')).toBe(true);
        expect(contactMatchesSearch(contact, 'example.test')).toBe(true);
        expect(contactMatchesSearch(contact, '!!!')).toBe(false);
        expect(contactMatchesSearch(contact, 'missing')).toBe(false);
        expect(contactMatchesSearch(contact, '   ')).toBe(false);
        expect(
            contactMatchesSearch({ ...contact, email: 'ADA@EXAMPLE.TEST' }, 'ADA@EXAMPLE.TEST'),
        ).toBe(true);

        expect(contextMatchesContact(contact, { number: '+15550100' })).toBe(true);
        expect(contextMatchesContact(contact, { name: 'ada lovelace' })).toBe(true);
        expect(contextMatchesContact(contact, { name: 'Grace Hopper', number: '+1999' })).toBe(
            false,
        );
        expect(
            contextMatchesContact({ ...contact, number: undefined }, { number: '+15550100' }),
        ).toBe(false);

        const onBack = vi.fn();
        const onOpenContact = vi.fn();
        const onSearchSubmit = vi.fn();
        const onSearchChange = vi.fn();
        const onPhoneNavSelect = vi.fn();
        const onAddContact = vi.fn();

        const renderer = render(
            React.createElement(ContactsView, {
                contacts: null,
                onBack,
            }),
        );
        expect(renderer.container.textContent).toContain('No contacts.');

        renderer.rerender(
            React.createElement(ContactsView, {
                contacts: [
                    { id: 'c1', displayName: 'Ada Lovelace', number: '+15550100' },
                    { id: 'c2', displayName: 'Phish Sender', email: 'sender@example.test' },
                ],
                onBack,
                onOpenContact,
                onSearchSubmit,
                phoneLocalNavItems: [
                    { id: 'history', label: 'History' },
                    { id: 'contacts', label: 'Contacts' },
                ],
                phoneActiveId: 'contacts',
                onPhoneNavSelect,
            }),
        );
        expect(renderer.container.textContent).toContain('sender@example.test');

        fireEvent.click(renderer.getByLabelText('History'));
        fireEvent.click(renderer.getByText('Ada Lovelace'));
        expect(onPhoneNavSelect).toHaveBeenCalledWith('history');
        expect(onOpenContact).toHaveBeenCalledWith('c1');
        expect(renderer.container.textContent).toContain('Ada Lovelace');
        expect(renderer.container.textContent).toContain('Phone numbers');

        renderer.rerender(
            React.createElement(ContactsView, {
                contacts: [{ id: 'c2', displayName: 'Phish Sender', email: 'sender@example.test' }],
                onBack,
                onOpenContact,
                searchQuery: 'zzz',
                onSearchChange,
                onSearchSubmit,
                verificationContext: { name: 'Unknown Sender', number: '+1999' },
                onAddContact,
                title: 'Verify contact',
            }),
        );
        const searchInput = renderer.getByLabelText('Search contacts');
        fireEvent.change(searchInput, { target: { value: 'Ada' } });
        fireEvent.keyDown(searchInput, { key: 'Enter' });
        fireEvent.click(renderer.getByLabelText('Add contact'));
        expect(onSearchChange).toHaveBeenCalledWith('Ada');
        expect(onSearchSubmit).toHaveBeenCalledWith('zzz');
        expect(onAddContact).toHaveBeenCalledTimes(1);
        expect(renderer.container.textContent).toContain(
            'No match in contacts for this number or name.',
        );
        expect(renderer.container.textContent).toContain('No results for "zzz".');

        renderer.rerender(
            React.createElement(ContactsView, {
                contacts: [{ id: 'c3', displayName: 'Saved Contact', email: 'saved@example.test' }],
                onBack,
                verificationContext: { name: 'Saved Contact' },
            }),
        );
        expect(renderer.container.textContent).toContain('Matches saved contact:');

        fireEvent.click(renderer.getByRole('button', { name: /Saved Contact/ }));
        expect(renderer.container.textContent).toContain('Email addresses');

        renderer.rerender(
            React.createElement(ContactsView, {
                contacts: [
                    { id: 'c4', displayName: 'Email Only', email: 'email-only@example.test' },
                    { id: 'c5', displayName: 'Numbered', number: '+15551230000' },
                ],
                onBack,
                verificationContext: { name: 'Numbered', number: '+15551230000' },
            }),
        );
        expect(renderer.container.textContent).toContain('Matches saved contact:');
        expect(renderer.container.textContent).toContain('(+15551230000)');

        fireEvent.click(renderer.getByRole('button', { name: /Numbered/ }));
        expect(renderer.container.textContent).toContain('Numbered');
        expect(renderer.container.textContent).toContain('Phone numbers');
    });

    it('covers browser page renderer layout variants and fallback actions', () => {
        const onAction = vi.fn();
        const onBack = vi.fn();

        const renderer = render(
            React.createElement(BrowserPageRenderer, {
                page: {
                    id: 'landing',
                    url: 'https://evil.example.test',
                    title: 'Landing',
                    layout: 'landing',
                    content: 'Enter your details',
                    logoUrl: 'https://example.test/logo.png',
                    formFields: [
                        { name: 'email', label: 'Email', type: 'email' },
                        // @ts-expect-error Exercise fallback for an unsupported field type received from untyped input.
                        { name: 'unknown', label: 'Unknown', type: 'weird' },
                    ],
                    buttons: [{ label: 'Continue', targetPageId: 'result' }],
                },
                onAction,
                onBack,
            }),
        );
        expect(renderer.container.querySelector('img')?.getAttribute('src')).toBe(
            'https://example.test/logo.png',
        );
        const highlighted = Array.from(renderer.container.querySelectorAll('span')).some(
            (span) => span.style.backgroundColor !== '',
        );
        expect(highlighted).toBe(true);
        fireEvent.click(renderer.getByRole('button', { name: 'Submit' }));
        fireEvent.click(renderer.getByRole('button', { name: 'Continue' }));
        expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ type: 'submit_form' }));
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'click_link',
                href: 'https://evil.example.test',
                pageId: 'result',
            }),
        );

        renderer.rerender(
            React.createElement(BrowserPageRenderer, {
                page: {
                    id: 'content',
                    url: 'https://example.test/content',
                    title: 'Content',
                    layout: 'content',
                    content: 'Content body',
                    warningBanner: 'Suspicious page',
                    showMediaPlaceholder: true,
                },
                onAction,
            }),
        );
        expect(renderer.container.textContent).toContain('Suspicious page');
        expect(renderer.container.textContent).toContain('Content body');

        renderer.rerender(
            React.createElement(BrowserPageRenderer, {
                page: {
                    id: 'download-label',
                    url: '',
                    title: '',
                    layout: 'download',
                    buttons: [{ label: 'Installer' }],
                },
                onAction,
            }),
        );
        expect(renderer.container.textContent).toContain('Internet');
        fireEvent.click(renderer.getByRole('button', { name: 'Installer' }));
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'download_click', downloadTarget: 'Installer' }),
        );

        renderer.rerender(
            React.createElement(BrowserPageRenderer, {
                page: {
                    id: 'null-layout',
                    url: 'https://example.test/plain',
                    title: 'Plain',
                    layout: null as never,
                    content: 'Plain content',
                },
                onAction,
            }),
        );
        expect(renderer.container.textContent).toContain('Plain content');

        renderer.rerender(
            React.createElement(BrowserPageRenderer, {
                page: {
                    id: 'login',
                    url: 'https://secure.example.test',
                    title: 'Secure',
                    layout: 'login',
                    content: 'Sign in',
                    formFields: [{ name: 'password', label: 'Password', type: 'password' }],
                },
                onAction,
            }),
        );
        fireEvent.click(renderer.getByRole('button', { name: 'Submit' }));
        expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ type: 'submit_form' }));
        expect(renderer.queryByRole('button', { name: 'Cancel' })).toBeNull();

        renderer.rerender(
            React.createElement(BrowserPageRenderer, {
                page: {
                    id: 'landing',
                    url: 'https://sso.corporate-portal.com/',
                    title: 'Sign in again',
                    layout: 'centered',
                    formFields: [
                        { name: 'email', label: 'Work email', type: 'email' },
                        { name: 'password', label: 'Password', type: 'password' },
                    ],
                },
                onAction,
            }),
        );
        expect(renderer.container.textContent).toContain('Work email');
        expect(renderer.container.textContent).toContain('Password');

        renderer.rerender(
            React.createElement(BrowserPageRenderer, {
                page: {
                    id: 'landing',
                    url: 'https://files.cloud-share.com/',
                    title: 'Shared file',
                    layout: 'split',
                    content: "You've been given access to a shared file. Sign in to view.",
                    formFields: [
                        { name: 'email', label: 'Email', type: 'email' },
                        { name: 'password', label: 'Password', type: 'password' },
                    ],
                },
                onAction,
            }),
        );
        expect(renderer.container.textContent).toContain('Email');
        expect(renderer.container.textContent).toContain('Password');

        renderer.rerender(
            React.createElement(BrowserPageRenderer, {
                page: {
                    id: 'download-page',
                    url: 'https://example.test/file',
                    title: 'Download',
                    layout: 'download',
                    content: 'File download',
                },
                onAction,
            }),
        );
        const download = renderer.getByRole('button', { name: 'Download' });
        expect(download.classList.contains('simulator-btn--neutral-outline')).toBe(true);
        fireEvent.click(download);
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'download_click', downloadTarget: 'download-page' }),
        );

        renderer.rerender(
            React.createElement(BrowserPageRenderer, {
                page: {
                    id: 'result',
                    url: 'https://example.test/result',
                    title: 'Result',
                    layout: 'result',
                    content: 'Custom result message',
                },
                onAction,
            }),
        );
        expect(renderer.container.textContent).toContain('Custom result message');

        renderer.rerender(
            React.createElement(BrowserPageRenderer, {
                page: {
                    id: 'fallback',
                    url: 'https://example.test/fallback',
                    title: 'Fallback',
                    layout: 'odd',
                    content: 'Fallback body',
                    warningBanner: 'Fallback warning',
                    buttons: [{ label: 'Open fallback' }],
                },
                onAction,
                onBack,
            }),
        );
        fireEvent.click(renderer.getByRole('button', { name: 'Open fallback' }));
        expect(renderer.container.textContent).toContain('Fallback warning');
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'click_link',
                href: 'https://example.test/fallback',
                pageId: undefined,
            }),
        );
    });

    it('covers reachability report empty, unreachable, cycle, and toggle states', () => {
        const renderer = render(
            React.createElement(SimulatorReachabilityReport, {
                report: {
                    entryApp: null,
                    reachableApps: [],
                    reachableScreens: {
                        email: [],
                        messages: [],
                        internet: [],
                        phone: [],
                        home: [],
                    },
                    reachableEntities: {
                        contacts: [],
                        inboxMessageIds: [],
                        browserPageIds: [],
                    },
                    unreachable: {
                        screens: [],
                        contacts: [],
                        inboxMessageIds: [],
                        browserPageIds: [],
                    },
                    browserHasCycle: false,
                },
            }),
        );
        fireEvent.click(renderer.getByRole('button'));
        expect(renderer.getByRole('button').getAttribute('aria-expanded')).toBe('true');
        expect(renderer.container.textContent).toContain('Entry app:');
        expect(renderer.container.textContent).toContain('Reachable apps:');

        renderer.rerender(
            React.createElement(SimulatorReachabilityReport, {
                defaultExpanded: true,
                report: {
                    entryApp: 'internet',
                    reachableApps: ['internet', 'email'],
                    reachableScreens: {
                        email: ['detail'],
                        messages: [],
                        internet: ['landing', 'pricing'],
                        phone: [],
                        home: [],
                    },
                    reachableEntities: {
                        contacts: ['c1'],
                        inboxMessageIds: ['m1'],
                        browserPageIds: ['landing'],
                    },
                    unreachable: {
                        // @ts-expect-error Exercise the diagnostic renderer with a malformed legacy screen entry.
                        screens: ['odd/screen', { app: 'email', screen: 'trash' } as never],
                        contacts: ['c2'],
                        inboxMessageIds: ['m2'],
                        browserPageIds: ['support'],
                    },
                    browserHasCycle: true,
                },
            }),
        );
        const text = renderer.container.textContent;
        expect(text).toContain('Reachability (5 unreachable)');
        expect(text).toContain('Reachable contacts');
        expect(text).toContain('Reachable inbox');
        expect(text).toContain('Reachable pages');
        expect(text).toContain('Screens: odd/screen, email/trash');
        expect(text).toContain('Contacts: c2');
        expect(text).toContain('Inbox: m2');
        expect(text).toContain('Pages: support');
        expect(text).toContain('Browser navigation has a cycle');
    });
});
