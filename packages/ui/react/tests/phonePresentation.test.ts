// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react';
import { contactMatchesSearch } from '../src/views/contacts/ContactsView.js';
import { createElement } from 'react';
import { expect, it, vi } from 'vitest';
import ContactsView from '../src/views/contacts/ContactsView.js';
import PhoneHistoryList from '../src/views/phone/PhoneHistoryList.js';
import { PhoneNumberFormatContext } from '../src/contract/phonePresentation.js';

it('formats contact labels without changing the contact passed to navigation', () => {
    const contact = { id: 'contact', displayName: 'Example', number: '+12025550123' };
    const open = vi.fn();
    const view = render(
        createElement(
            PhoneNumberFormatContext.Provider,
            { value: (value) => `Display ${value}` },
            createElement(ContactsView, {
                contacts: [contact],
                onBack: vi.fn(),
                phoneLocalNavItems: [{ id: 'contacts', label: 'Contacts' }],
                hostOwnsPhoneContactDetail: true,
                onPhoneContactOpen: open,
            }),
        ),
    );
    expect(view.container.textContent).toContain('Display +12025550123');
    fireEvent.click(view.getByText('Example'));
    expect(open).toHaveBeenCalledWith('contact', contact);
});

it('shows the name, matching label and formatted number together', () => {
    const view = render(
        createElement(
            PhoneNumberFormatContext.Provider,
            { value: () => '(202) 555-0123' },
            createElement(PhoneHistoryList, {
                entries: [
                    {
                        id: 'call',
                        name: 'Example',
                        number: '+12025550123',
                        numberLabel: 'Mobile',
                        kind: 'incoming',
                    },
                ],
                hasVoicemail: false,
                onSelectIncoming: vi.fn(),
                onSelectVoicemail: vi.fn(),
            }),
        ),
    );
    const output = view.container.textContent;
    expect(output).toContain('Example');
    expect(output).toContain('Mobile · (202) 555-0123');
});

it('searches secondary values and postal addresses without changing identity', () => {
    const contact = {
        id: 'searchable',
        displayName: 'Synthetic',
        phoneNumbers: [{ label: 'Work', value: '+442083661177' }],
        emailAddresses: [{ label: 'Alternate', value: 'secondary@example.test' }],
        postalAddresses: [{ label: 'Home', value: '10 Example Street\nLondon' }],
    };
    expect(contactMatchesSearch(contact, 'London')).toBe(true);
    expect(contactMatchesSearch(contact, 'secondary@example')).toBe(true);
    expect(contactMatchesSearch(contact, '83661177')).toBe(true);
    expect(contactMatchesSearch(contact, 'Elsewhere')).toBe(false);
});
