// @vitest-environment jsdom
import { act, fireEvent, render } from '@testing-library/react';
import { createElement, type SyntheticEvent } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import PhoneCallView from '../src/views/phone/PhoneCallView.js';
import { formatPhoneCallDuration } from '../src/views/phone/PhoneCallView.js';
import PhoneContactEditor from '../src/views/contacts/PhoneContactEditor.js';
import PhoneHistoryDetail from '../src/views/phone/PhoneHistoryDetail.js';
import { PhoneHistoryPagination } from '../src/views/phone/PhoneHistoryDetail.js';
import PhoneKeypad from '../src/views/phone/PhoneKeypad.js';
afterEach(() => vi.useRealTimers());
it('delegates all call controls and cleans up its display clock', () => {
    vi.useFakeTimers();
    vi.setSystemTime(100000);
    const onAnswer = vi.fn(),
        onHangup = vi.fn(),
        onMute = vi.fn(),
        onDigit = vi.fn();
    const props = {
        callerName: 'Private caller',
        phase: 'ringing' as const,
        incoming: true,
        connectedAt: null,
        muted: false,
        digits: '',
        onAnswer,
        onHangup,
        onMute,
        onDigit,
    };
    const root = render(createElement(PhoneCallView, props));
    fireEvent.click(root.getByLabelText('Answer call'));
    expect(onAnswer).toHaveBeenCalledOnce();
    root.rerender(
        createElement(PhoneCallView, {
            ...props,
            phase: 'connected',
            connectedAt: 98000,
        }),
    );
    expect(root.container.querySelector('output')?.textContent).toBe('00:02');
    act(() => {
        vi.advanceTimersByTime(1000);
    });
    expect(root.container.querySelector('output')?.textContent).toBe('00:03');
    fireEvent.click(root.getByLabelText('Dial 5'));
    expect(onDigit).toHaveBeenCalledWith('5');
    fireEvent.click(root.getByLabelText('Mute microphone'));
    fireEvent.click(root.getByLabelText('End call'));
    expect(onMute).toHaveBeenCalledOnce();
    expect(onHangup).toHaveBeenCalledOnce();
    root.unmount();
    expect(vi.getTimerCount()).toBe(0);
    expect(formatPhoneCallDuration(-2)).toBe('00:00');
    expect(formatPhoneCallDuration(3661)).toBe('61:01');
});
it('renders the same twelve keypad digits and explicit disabled state', () => {
    const root = render(createElement(PhoneKeypad, { onDigit: vi.fn(), disabled: true }));
    const buttons = root.getAllByRole('button');
    expect(buttons).toHaveLength(12);
    expect(buttons.every((button) => button.hasAttribute('disabled'))).toBe(true);
    root.unmount();
});
it('keeps contact writes and history actions optional and host-owned', () => {
    const onSubmit = vi.fn(),
        onCancel = vi.fn();
    const root = render(
        createElement(PhoneContactEditor, {
            number: '',
            onNumberChange: vi.fn(),
            onSubmit,
            onCancel,
            saveDisabled: true,
        }),
    );
    expect(root.getByLabelText('Save contact').hasAttribute('disabled')).toBe(true);
    fireEvent.click(root.getByLabelText('Back'));
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
    root.unmount();
    const detail = render(
        createElement(PhoneHistoryDetail, {
            caller: 'Unknown',
            timestamp: 'Unknown date',
            description: 'Missed',
        }),
    );
    expect(detail.queryAllByRole('button')).toHaveLength(0);
    detail.unmount();
    const onLoadMore = vi.fn();
    const pagination = render(
        createElement(PhoneHistoryPagination, {
            hasMore: false,
            loading: false,
            onLoadMore,
        }),
    );
    expect(pagination.container.firstChild).toBeNull();
    pagination.unmount();
});
it('supports host identity fields without duplicating the shared form or save controls', () => {
    const onSubmit = vi.fn((event: SyntheticEvent<HTMLFormElement>) => event.preventDefault());
    const onCancel = vi.fn();
    const props = {
        onSubmit,
        onCancel,
        identityContent: createElement(
            'label',
            {},
            'Company',
            createElement('input', { name: 'company' }),
        ),
        valueFields: createElement('input', { name: 'phoneNumbers' }),
        notice: createElement('output', {}, 'Review the current revision'),
    };
    const root = render(createElement(PhoneContactEditor, props));
    expect(root.container.querySelectorAll('form')).toHaveLength(1);
    expect(root.container.querySelectorAll('[name="name"]')).toHaveLength(0);
    expect(root.getByLabelText('Company').getAttribute('name')).toBe('company');
    expect(root.container.querySelector('[name="phoneNumbers"]')).not.toBeNull();
    expect(root.container.querySelector('output')?.textContent).toBe('Review the current revision');
    expect(root.getAllByLabelText('Save contact')).toHaveLength(1);
    fireEvent.click(root.getByRole('button', { name: 'Save contact' }));
    expect(onSubmit).toHaveBeenCalledOnce();
    root.rerender(createElement(PhoneContactEditor, { ...props, saveDisabled: true }));
    expect(root.getByLabelText('Save contact').hasAttribute('disabled')).toBe(true);
    expect(root.getByLabelText('Back').hasAttribute('disabled')).toBe(false);
    fireEvent.click(root.getByLabelText('Back'));
    expect(onCancel).toHaveBeenCalledOnce();
    root.rerender(createElement(PhoneContactEditor, { ...props, saving: true }));
    expect(root.getAllByRole('button').every((button) => button.hasAttribute('disabled'))).toBe(
        true,
    );
    root.unmount();
});
