// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import PhoneSimulatorShell from '../src/shell/PhoneSimulatorShell';

describe('PhoneSimulatorShell', () => {
    it('renders the primary channel nav when no secondary menu is present', () => {
        const onChannelChange = vi.fn();

        const renderer = render(
            React.createElement(PhoneSimulatorShell, {
                activeChannel: 'email',
                onChannelChange,
                title: 'Device',
            }),
        );

        expect(renderer.getByRole('tablist', { name: 'Simulator channels' })).toBeDefined();

        expect(renderer.getByRole('tab', { name: 'Email', selected: true })).toBeDefined();

        fireEvent.click(renderer.getByLabelText('Home'));

        expect(onChannelChange).toHaveBeenCalledWith('home');
    });

    it('renders the secondary menu and routes the back action separately', () => {
        const onSelect = vi.fn();
        const onSecondaryBack = vi.fn();

        const renderer = render(
            React.createElement(PhoneSimulatorShell, {
                activeChannel: 'contacts',
                onChannelChange: vi.fn(),
                secondaryMenu: {
                    items: [
                        { id: 'contacts', label: 'Contacts', icon: 'C' },
                        { id: 'back', label: 'Back', icon: 'B' },
                    ],
                    activeId: 'contacts',
                    onSelect,
                    onSecondaryBack,
                },
            }),
        );

        expect(renderer.getByRole('tablist', { name: 'App secondary menu' })).toBeDefined();

        fireEvent.click(renderer.getByLabelText('Contacts'));
        expect(onSelect).toHaveBeenCalledWith('contacts');

        fireEvent.click(renderer.getByLabelText('Back'));
        expect(onSecondaryBack).toHaveBeenCalledTimes(1);
    });

    it('renders exit links, header-only layout, and compact shell mode', () => {
        const renderer = render(
            React.createElement(PhoneSimulatorShell, {
                activeChannel: 'contacts',
                onChannelChange: vi.fn(),
                exitTo: '/exit',
                exitLabel: 'Close',
                compact: true,
                hideBottomNav: true,
            }),
        );

        const exitLink = renderer.getByRole('link', { name: 'Close' });
        expect(exitLink.getAttribute('href')).toBe('/exit');
        expect(renderer.container.querySelector('.simulator-flex--end')).not.toBeNull();
        const shellBody = renderer.container.querySelector('.simulator-surface--body-tertiary');
        expect(shellBody).not.toBeNull();
        expect(shellBody?.className).not.toContain('min-vh-100');
        expect(renderer.queryByLabelText('Simulator channels')).toBeNull();
    });
});
