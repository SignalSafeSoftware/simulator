// @vitest-environment jsdom
import { fireEvent, render, within } from '@testing-library/react';
import { createElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ContactValuesEditor } from '../src/ui/contacts/ContactValuesEditor.js';
import { ContactPhotoControls } from '../src/ui/contacts/ContactPhotoControls.js';
import { CapabilityButton } from '../src/ui/controls/CapabilityButton.js';
import { SIM_ACTION_REASON } from '../src/ui/styles/semanticSimulatorClasses.js';
import { SIM_VISUALLY_HIDDEN } from '../src/ui/styles/simulatorClasses.js';
describe('controlled contact groups', () => {
    it('preserves stable IDs and metadata while editing and clears a removed preference', () => {
        const onChange = vi.fn();
        const view = render(
            createElement(ContactValuesEditor, {
                kind: 'phone',
                values: [
                    { id: 'one', label: 'Mobile', value: '+12025550123', number: '+12025550123' },
                ],
                preferredId: 'one',
                createId: () => 'two',
                onChange,
            }),
        );
        const field = view.getByRole('textbox', { name: 'Phone 1' });
        fireEvent.focus(field);
        expect(field).toHaveProperty('value', '+12025550123');
        fireEvent.change(field, {
            target: { value: '+12025550124' },
        });
        expect(onChange).toHaveBeenLastCalledWith(
            [{ id: 'one', label: 'Mobile', value: '+12025550124', number: null }],
            'one',
        );
        fireEvent.click(view.getByRole('button', { name: 'Remove phone 1' }));
        expect(onChange).toHaveBeenLastCalledWith([], null);
    });
    it('shows selected image and delegates photo actions without persistence', () => {
        const remove = vi.fn();
        const view = render(
            createElement(ContactPhotoControls, {
                selectedImageUrl: 'blob:preview',
                onSelect: vi.fn(),
                onRemove: remove,
                onRestore: vi.fn(),
                capability: { state: 'enabled' },
            }),
        );
        expect(view.getByRole('img').getAttribute('src')).toBe('blob:preview');
        const group = view.getByRole('group', { name: 'Contact image' });
        expect(
            within(group)
                .getAllByRole('button')
                .map((button) => button.getAttribute('aria-label')),
        ).toEqual(['Change image', 'Remove image', 'Restore original image']);
        fireEvent.click(view.getByRole('button', { name: 'Remove image' }));
        expect(remove).toHaveBeenCalledOnce();
    });
    it.each(['unsupported', 'unavailable'] as const)(
        'exposes a visible %s reason associated with its control',
        (state) => {
            const view = render(
                createElement(CapabilityButton, {
                    capability: { state, reason: 'Waiting for permission' },
                    children: 'Save',
                }),
            );
            const button = view.getByRole('button', {
                name: 'Save',
                description: 'Waiting for permission',
            });
            const reason = view.getByText('Waiting for permission');
            expect(button.hasAttribute('disabled')).toBe(true);
            expect(button.getAttribute('aria-describedby')).toBe(reason.id);
            expect(reason.className).toBe(SIM_ACTION_REASON);
        },
    );
    it.each(['unsupported', 'unavailable'] as const)(
        'keeps a hidden %s reason accessible without exposing presentation props on the button',
        (state) => {
            const view = render(
                createElement(CapabilityButton, {
                    capability: { state, reason: 'A country code is required.' },
                    showReason: false,
                    'aria-describedby': 'contact-help',
                    children: 'Call',
                }),
            );
            const button = view.getByRole('button', {
                name: 'Call',
                description: 'A country code is required.',
            });
            const reason = view.getByText('A country code is required.');
            expect(button.hasAttribute('disabled')).toBe(true);
            expect(reason.className).toBe(SIM_VISUALLY_HIDDEN);
            expect(button.getAttribute('aria-describedby')).toBe(`contact-help ${reason.id}`);
            expect(button.hasAttribute('showReason')).toBe(false);
            view.rerender(
                createElement(CapabilityButton, {
                    capability: { state: 'enabled' },
                    disabled: true,
                    showReason: false,
                    'aria-describedby': 'contact-help',
                    children: 'Call',
                }),
            );
            expect(view.container.querySelectorAll('small')).toHaveLength(0);
            expect(button.hasAttribute('disabled')).toBe(true);
            expect(button.getAttribute('aria-describedby')).toBe('contact-help');
            expect(button.hasAttribute('showReason')).toBe(false);
        },
    );
});
it('keeps the underlying photo picker unavailable and rejects a late selection after disabling', () => {
    const onSelect = vi.fn();
    const view = render(
        createElement(ContactPhotoControls, {
            onSelect,
            onRemove: vi.fn(),
            onRestore: vi.fn(),
            capability: { state: 'unavailable', reason: 'A save is pending.' },
        }),
    );
    const picker = view.getByLabelText('Change image', { selector: 'input' });
    expect(picker.hidden).toBe(true);
    expect(picker.hasAttribute('disabled')).toBe(true);
    fireEvent.change(picker, {
        target: { files: [new File(['photo'], 'late-selection.png', { type: 'image/png' })] },
    });
    expect(onSelect).not.toHaveBeenCalled();
});
