// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import DirectoryView from '../src/views/contacts/DirectoryView';
import HomeSimulatorView from '../src/views/home/HomeSimulatorView';

describe('directory and home views', () => {
    it('covers directory and home screens across empty and populated states', () => {
        const onAction = vi.fn();
        const onViewEntry = vi.fn();
        const onPhoneNavSelect = vi.fn();

        const directory = render(
            React.createElement(DirectoryView, {
                directory: null,
                contacts: null,
                onBack: vi.fn(),
                onAction,
                phoneLocalNavItems: [{ id: 'directory', label: 'Directory' }],
                onPhoneNavSelect,
            }),
        );
        expect(directory.container.textContent).toContain('No directory for this scenario.');

        directory.rerender(
            React.createElement(DirectoryView, {
                directory: [
                    {
                        id: 'helpdesk',
                        label: 'Helpdesk',
                        contact_id: 'contact-1',
                        description: 'Trusted number',
                    },
                    {
                        id: 'bank',
                        label: 'Bank',
                        number: '+1555010101',
                        url: 'https://bank.example.test',
                    },
                ],
                contacts: [{ id: 'contact-1', displayName: 'Helpdesk', number: '+15550001111' }],
                onBack: vi.fn(),
                onAction,
                onViewEntry,
            }),
        );
        fireEvent.click(directory.getByRole('button', { name: 'Helpdesk' }));
        expect(onViewEntry).toHaveBeenCalledWith('helpdesk');
        fireEvent.click(directory.getByRole('button', { name: 'Call' }));
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'open_contact', contactId: 'contact-1' }),
        );

        directory.rerender(
            React.createElement(DirectoryView, {
                directory: [
                    {
                        id: 'bank',
                        label: 'Bank',
                        number: '+1555010101',
                        url: 'https://bank.example.test',
                    },
                ],
                contacts: [{ id: 'contact-1', displayName: 'Helpdesk', number: '+15550001111' }],
                onBack: vi.fn(),
                onAction,
                onViewEntry,
            }),
        );
        fireEvent.click(directory.getByRole('button', { name: 'Bank' }));
        fireEvent.click(directory.getByRole('button', { name: 'Call' }));
        expect(onAction).toHaveBeenCalledWith(
            expect.objectContaining({ type: 'dial_phone', dialedNumber: '+1555010101' }),
        );
        expect(directory.container.textContent).toContain('https://bank.example.test');
        directory.unmount();

        const onNavigate = vi.fn();
        const onBack = vi.fn();
        const home = render(
            React.createElement(HomeSimulatorView, {
                payload: {
                    widgets: [{ id: 'widget-1', label: 'News' }],
                    featuredApps: [],
                    settingsSections: [],
                },
                homeCapabilities: { store: true, settings: true },
                screen: 'home',
                onNavigate,
                onAction,
                onBack,
            }),
        );
        expect(home.container.textContent).toContain('News');
        fireEvent.click(home.getByLabelText('Store'));
        fireEvent.click(home.getByLabelText('Settings'));
        expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ type: 'open_store' }));
        expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ type: 'open_settings' }));
        expect(onNavigate).toHaveBeenCalledWith('store');
        expect(onNavigate).toHaveBeenCalledWith('settings');

        home.rerender(
            React.createElement(HomeSimulatorView, {
                key: 'store-reset',
                payload: {
                    widgets: [],
                    featuredApps: [{ id: 'app-1', name: 'Security App' }],
                    settingsSections: [],
                },
                homeCapabilities: { store: true, settings: true },
                screen: 'store',
                onNavigate,
                onAction,
                onBack,
            }),
        );
        fireEvent.change(home.getByLabelText('Search store'), { target: { value: 'zzz' } });
        fireEvent.keyDown(home.getByLabelText('Search store'), { key: 'Enter' });
        expect(home.container.textContent).toContain('No results.');
        home.rerender(
            React.createElement(HomeSimulatorView, {
                payload: {
                    widgets: [],
                    featuredApps: [{ id: 'app-1', name: 'Security App' }],
                    settingsSections: [],
                },
                homeCapabilities: { store: true, settings: true },
                screen: 'store',
                onNavigate,
                onAction,
                onBack,
            }),
        );
        fireEvent.click(home.getByLabelText('Download Security App'));
        expect(onAction).toHaveBeenCalledWith(expect.objectContaining({ type: 'open_store' }));

        home.rerender(
            React.createElement(HomeSimulatorView, {
                payload: {
                    widgets: [],
                    featuredApps: [],
                    settingsSections: [],
                },
                homeCapabilities: { store: true, settings: true },
                screen: 'store',
                onNavigate,
                onAction,
                onBack,
            }),
        );
        expect(home.container.textContent).toContain('No apps.');

        home.rerender(
            React.createElement(HomeSimulatorView, {
                payload: {
                    widgets: [],
                    featuredApps: [],
                    settingsSections: [{ id: 'general', title: 'General' }],
                },
                homeCapabilities: { store: true, settings: true },
                screen: 'settings',
                onNavigate,
                onAction,
                onBack,
            }),
        );
        expect(home.container.textContent).toContain('General');
        fireEvent.change(home.getByLabelText('Search settings'), { target: { value: 'missing' } });
        expect(home.container.textContent).toContain('No matching settings.');
        fireEvent.click(home.getByLabelText('Back to Home'));
        expect(onBack).toHaveBeenCalled();

        home.rerender(
            React.createElement(HomeSimulatorView, {
                payload: {
                    widgets: [],
                    featuredApps: [],
                    settingsSections: [],
                },
                homeCapabilities: { store: false, settings: false },
                screen: 'home',
                onNavigate,
                onAction,
                onBack,
            }),
        );
        expect(home.container.textContent).toContain('Vault');
        expect(home.container.querySelector('time')).not.toBeNull();
        expect(home.getByLabelText('Settings').hasAttribute('disabled')).toBe(true);

        home.rerender(
            React.createElement(HomeSimulatorView, {
                payload: {
                    widgets: [],
                    featuredApps: [],
                    settingsSections: [],
                },
                homeCapabilities: { store: true, settings: true },
                screen: 'settings',
                onNavigate,
                onAction,
                onBack,
            }),
        );
        expect(home.container.textContent).toContain(
            'No settings are configured for this scenario.',
        );
    });

    it('covers populated directory local-nav rendering and missing-contact detail fallback', () => {
        const onAction = vi.fn();
        const onViewEntry = vi.fn();
        const onPhoneNavSelect = vi.fn();

        const renderer = render(
            React.createElement(DirectoryView, {
                directory: [
                    {
                        id: 'fraud',
                        label: 'Fraud line',
                        contact_id: 'missing-contact',
                        description: 'Trusted but not saved',
                    },
                ],
                contacts: [{ id: 'contact-1', displayName: 'Helpdesk', number: '+15550001111' }],
                onBack: vi.fn(),
                onAction,
                onViewEntry,
                phoneLocalNavItems: [
                    { id: 'history', label: 'History' },
                    { id: 'directory', label: 'Directory' },
                ],
                phoneActiveId: 'directory',
                onPhoneNavSelect,
            }),
        );

        fireEvent.click(renderer.getByLabelText('History'));
        fireEvent.click(renderer.getByRole('button', { name: 'Fraud line' }));

        expect(onPhoneNavSelect).toHaveBeenCalledWith('history');
        expect(onViewEntry).toHaveBeenCalledWith('fraud');
        const text = renderer.container.textContent;
        expect(text).toContain('Trusted but not saved');
        expect(text).not.toContain('Call');

        fireEvent.click(renderer.getByRole('button', { name: 'Change' }));
        expect(renderer.container.textContent).toContain('Fraud line');
        expect(onAction).not.toHaveBeenCalled();
    });
});
