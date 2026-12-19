// @vitest-environment jsdom
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { validateDeviceJson } from '@signalsafe/simulator-core/validateDeviceJson';
import { createTranslator } from '../src/i18n/catalog';
import { ContactValuesEditor } from '../src/ui/contacts/ContactValuesEditor.js';
import { ContactPhotoControls } from '../src/ui/contacts/ContactPhotoControls.js';
import PhoneContactEditor from '../src/views/contacts/PhoneContactEditor';
import SimulatorScreenTile from '../src/views/shared/SimulatorScreenTile';
import PhoneHistoryDetail from '../src/views/phone/PhoneHistoryDetail.js';
import { PhoneHistoryPagination } from '../src/views/phone/PhoneHistoryDetail.js';
import { SimulatorDialog } from '../src/ui/primitives';
import { SimulatorListGroup } from '../src/ui/lists/SimulatorListGroup.js';
import { SimulatorSearchInput } from '../src/ui/lists/SimulatorSearchInput.js';
import { applyBack } from '../src/state/simulatorNavigationHandlers';
import { initialViewState } from '../src/state/simulatorViewStateHelpers.js';
import { contactMatchesSearch, contextMatchesContact } from '../src/views/contacts/ContactsView';

const entry_point = { app: 'phone', screen: 'history' };

describe('device JSON validation boundaries', () => {
    it.each([
        null,
        [],
        {},
        { entry_point: null },
        { entry_point: { app: 'phone' } },
        { entry_point: { app: 1, screen: 'history' } },
        { entry_point: { app: 'invalid', screen: 'history' } },
        { entry_point, contacts: [{ id: 'one', display_name: 1 }] },
        { entry_point, messages: { threads: [{ id: 'one', unread: 'yes' }] } },
        {
            entry_point,
            messages: {
                thread_detail: { messages: [{ from: 'them', text: 'Hi', delay_seconds: '1' }] },
            },
        },
        {
            entry_point,
            messages: {
                thread_detail: {
                    messages: [{ from: 'them', text: 'Hi', delay_seconds: Infinity }],
                },
            },
        },
        { entry_point, schema_version: 2 },
    ])('rejects malformed values with a path-specific diagnostic: %j', (value) => {
        expect(() => validateDeviceJson(value)).toThrow(/Invalid simulator JSON at \$/);
    });
    it('accepts finite delays, boolean flags, optional fields and explicit nulls', () => {
        expect(() =>
            validateDeviceJson({
                entry_point,
                schema_version: 1,
                directory: [
                    {
                        id: 'one',
                        label: 'Directory',
                        contact_id: null,
                        number: null,
                        url: null,
                        description: null,
                    },
                ],
                phone: { incoming_call: null },
                email: { detail: null },
                messages: {
                    threads: [{ id: 'one', unread: false }],
                    thread_detail: { messages: [{ from: 'me', text: 'Hi', delay_seconds: 0 }] },
                },
            }),
        ).not.toThrow();
    });
});

it('falls back to the other plural and retains unresolved interpolation placeholders', () => {
    const t = createTranslator({ count: { other: '{count} things for {name}' } });
    expect(t.t('count', { count: 1 })).toBe('1 things for {name}');
    expect(t.t('count')).toBe('{count} things for {name}');
    expect(t.t('count', { count: 'unknown', name: 'Ada' })).toBe('unknown things for Ada');
});

it.each(['phone', 'email', 'address'] as const)(
    'edits %s values, focus, labels, preferences and additions',
    (kind) => {
        const onChange = vi.fn();
        const values = [
            { id: 'one', label: 'Home', value: '123' },
            { id: 'two', label: 'Work', value: '456' },
        ];
        const view = render(
            React.createElement(ContactValuesEditor, {
                kind,
                values,
                preferredId: 'one',
                createId: () => 'new',
                onChange,
            }),
        );
        const field = view.getByDisplayValue('123');
        if (!(field instanceof HTMLTextAreaElement))
            throw new Error('Expected contact value field');
        fireEvent.focus(field);
        expect(field.value).toBe('123');
        fireEvent.change(field, { target: { value: 'changed' } });
        expect(onChange.mock.lastCall?.[0][0].value).toBe('changed');
        expect(onChange.mock.lastCall?.[0][1]).toEqual(values[1]);
        fireEvent.blur(field);
        fireEvent.change(view.getByDisplayValue('Home'), { target: { value: 'Other' } });
        expect(onChange.mock.lastCall?.[0][0].label).toBe('Other');
        fireEvent.click(view.getByRole('checkbox', { checked: true }));
        expect(onChange.mock.lastCall?.[1]).toBeNull();
        fireEvent.click(view.getByRole('checkbox', { checked: false }));
        expect(onChange.mock.lastCall?.[1]).toBe('two');
        fireEvent.click(view.getByRole('button', { name: `Add ${kind}` }));
        expect(onChange.mock.lastCall?.[0]).toHaveLength(3);
        fireEvent.click(view.getByRole('button', { name: `Remove ${kind} 2` }));
        expect(onChange.mock.lastCall).toEqual([[values[0]], 'one']);
        view.unmount();
    },
);

it('opens the photo chooser and reports selection, status and validation errors', () => {
    const onSelect = vi.fn();
    const view = render(
        React.createElement(ContactPhotoControls, {
            onSelect,
            onRemove: vi.fn(),
            onRestore: vi.fn(),
            capability: { state: 'enabled' },
            error: 'Wrong format',
            status: 'Uploaded',
        }),
    );
    const input = view.container.querySelector('input[type=file]');
    if (!(input instanceof HTMLInputElement)) throw new Error('Expected photo input');
    const click = vi.spyOn(input, 'click');
    fireEvent.click(view.getByRole('button', { name: 'Change image' }));
    expect(click).toHaveBeenCalledOnce();
    const file = new File(['image'], 'photo.png');
    fireEvent.change(input, { target: { files: [file] } });
    expect(onSelect).toHaveBeenCalledWith(file);
    fireEvent.change(input, { target: { files: [], value: '' } });
    expect(onSelect).toHaveBeenCalledOnce();
    expect(view.container.querySelector('output')?.textContent).toBe('Uploaded');
    expect(view.getByRole('alert').textContent).toBe('Wrong format');
    view.unmount();
});

it('delegates contact number editing and disables saving controls', () => {
    const onNumberChange = vi.fn();
    const view = render(
        React.createElement(PhoneContactEditor, {
            number: '',
            onNumberChange,
            onSubmit: vi.fn(),
            onCancel: vi.fn(),
            saving: true,
        }),
    );
    fireEvent.change(view.getByLabelText('Phone number'), { target: { value: '123' } });
    expect(onNumberChange).toHaveBeenCalledWith('123');
    expect(view.getByLabelText('Saving…').hasAttribute('disabled')).toBe(true);
    view.unmount();
});

it('renders actionable tiles, optional history content and pagination states', () => {
    const onClick = vi.fn();
    const tile = render(React.createElement(SimulatorScreenTile, { label: 'Open', onClick }));
    fireEvent.click(tile.getByRole('button'));
    expect(onClick).toHaveBeenCalledOnce();
    tile.unmount();
    const detail = render(
        React.createElement(PhoneHistoryDetail, {
            caller: 'Ada',
            timestamp: 'Now',
            description: 'Missed',
            number: '123',
            actions: 'Call',
            children: 'Summary',
        }),
    );
    expect(detail.container.querySelector('.simulator-history-actions')?.textContent).toBe('Call');
    detail.unmount();
    for (const props of [
        { hasMore: false },
        { hasMore: true },
        { hasMore: true, loading: true },
        { hasMore: true, disabled: true },
    ]) {
        const view = render(
            React.createElement(PhoneHistoryPagination, {
                loading: false,
                ...props,
                onLoadMore: vi.fn(),
            }),
        );
        expect(view.container.querySelectorAll('button')).toHaveLength(props.hasMore ? 1 : 0);
        view.unmount();
    }
});

it('renders a dialog and supplies default empty text without intercepting non-Enter keys', () => {
    const dialog = render(
        React.createElement(SimulatorDialog, { open: true, children: 'Content' }),
    );
    const cancel = new Event('cancel', { cancelable: true });
    fireEvent(dialog.getByRole('dialog'), cancel);
    expect(cancel.defaultPrevented).toBe(true);
    dialog.unmount();
    const list = render(React.createElement(SimulatorListGroup, { search: null, empty: true }));
    expect(list.container.querySelector('p')?.textContent.length).toBeGreaterThan(0);
    list.unmount();
    const submit = vi.fn();

    const search = render(
        React.createElement(SimulatorSearchInput, {
            value: '',
            onChange: vi.fn(),
            onSubmit: submit,
        }),
    );
    const escape = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true, bubbles: true });
    fireEvent(search.getByRole('searchbox'), escape);
    expect(submit).not.toHaveBeenCalled();
    expect(escape.defaultPrevented).toBe(false);
    search.unmount();
});

it.each(['add_contact', 'directory', 'incoming_call', 'voicemail', 'history'] as const)(
    'returns from phone %s to the correct parent',
    (screen) => {
        const next = applyBack({
            ...initialViewState,
            activeApp: 'phone',
            phone: { ...initialViewState.phone, screen },
        });
        if (screen === 'history') expect(next.activeApp).toBe('home');
        else
            expect(next.phone.screen).toBe(
                screen === 'add_contact' || screen === 'directory' ? 'contacts' : 'history',
            );
    },
);
it('leaves an empty default internet stack alone and exits the messages root', () => {
    const state = { ...initialViewState, activeApp: 'internet' as const };
    expect(applyBack(state).internet).toEqual(state.internet);
    expect(applyBack({ ...initialViewState, activeApp: 'messages' }).activeApp).toBe('home');
});
it('matches secondary phone and email endpoints without a primary number', () => {
    const contact = {
        id: 'one',
        displayName: 'Ada',
        phoneNumbers: [{ id: 'p', label: 'Desk', value: '123456' }],
        emailAddresses: [{ id: 'e', label: 'Work', value: 'ada@example.test' }],
    };
    expect(contactMatchesSearch(contact, '3456')).toBe(true);
    expect(contactMatchesSearch(contact, 'ada@example')).toBe(true);
    expect(contextMatchesContact(contact, { number: '123456' })).toBe(true);
    expect(contextMatchesContact(contact, { number: '999' })).toBe(false);
});

it('matches formatted secondary phone numbers after digit normalization', () => {
    const contact = {
        id: 'one',
        displayName: 'Ada',
        phoneNumbers: [{ id: 'p', label: 'Desk', number: '12025550123', value: '12025550123' }],
        emailAddresses: [],
    };
    expect(contactMatchesSearch(contact, '+1 (202) 555-0123')).toBe(true);
    expect(
        contactMatchesSearch(
            { ...contact, phoneNumbers: [{ label: 'Desk', value: '12025550123' }] },
            '+1 (202) 555-0123',
        ),
    ).toBe(true);
    expect(contactMatchesSearch({ id: 'one', displayName: 'Ada' }, 'Unmatched')).toBe(false);
});
