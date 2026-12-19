// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

import ContactsView from '../src/views/contacts/ContactsView';
import { SIM_PHONE_CONTACT_DETAIL } from '../src/ui/styles/semanticSimulatorClasses';

const CONTACTS = [
    { id: 'c1', displayName: 'Alex Chen', number: '+1-555-100-2000', email: 'alex@example.com' },
    { id: 'c2', displayName: 'Bob', number: '+1-555-200-3000' },
];

const PHONE_NAV = {
    phoneLocalNavItems: [{ id: 'contacts', label: 'Contacts' }],
    onPhoneNavSelect: vi.fn(),
};

describe('ContactsView host-owned phone contact detail', () => {
    it('default: clicking a row renders internal contact detail', () => {
        const onOpenContact = vi.fn();
        const renderer = render(
            React.createElement(ContactsView, {
                contacts: CONTACTS,
                onBack: vi.fn(),
                onOpenContact,
                ...PHONE_NAV,
            }),
        );

        expect(renderer.container.querySelector('.' + SIM_PHONE_CONTACT_DETAIL)).toBeNull();

        fireEvent.click(renderer.getByText('Alex Chen'));

        expect(onOpenContact).toHaveBeenCalledWith('c1');
        expect(renderer.container.querySelector('.' + SIM_PHONE_CONTACT_DETAIL)).not.toBeNull();
    });

    it('host-owned: clicking a row calls onPhoneContactOpen and does not render contact detail', () => {
        const onOpenContact = vi.fn();
        const onPhoneContactOpen = vi.fn();
        const renderer = render(
            React.createElement(ContactsView, {
                contacts: CONTACTS,
                onBack: vi.fn(),
                onOpenContact,
                hostOwnsPhoneContactDetail: true,
                onPhoneContactOpen,
                ...PHONE_NAV,
            }),
        );

        fireEvent.click(renderer.getByText('Bob'));

        expect(onOpenContact).toHaveBeenCalledWith('c2');
        expect(onPhoneContactOpen).toHaveBeenCalledWith('c2', CONTACTS[1]);
        expect(renderer.container.querySelector('.' + SIM_PHONE_CONTACT_DETAIL)).toBeNull();
    });

    it('host-owned: onOpenContact still fires when host owns detail', () => {
        const onOpenContact = vi.fn();
        const renderer = render(
            React.createElement(ContactsView, {
                contacts: CONTACTS,
                onBack: vi.fn(),
                onOpenContact,
                hostOwnsPhoneContactDetail: true,
                onPhoneContactOpen: vi.fn(),
                ...PHONE_NAV,
            }),
        );

        fireEvent.click(renderer.getByText('Alex Chen'));

        expect(onOpenContact).toHaveBeenCalledTimes(1);
        expect(onOpenContact).toHaveBeenCalledWith('c1');
    });
});
