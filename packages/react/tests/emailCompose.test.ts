// @vitest-environment jsdom
import { render, fireEvent, act } from '@testing-library/react';
import { createElement } from 'react';
import { expect, it, vi } from 'vitest';
import EmailComposeView from '../src/views/email/EmailComposeView.js';

it('keeps controlled Bcc and body on failure and clears only after success', async () => {
    const draft = {
        to: 'to@example.test',
        bcc: 'private@example.test',
        subject: 'Test',
        body: ' original body ',
    };
    const onSend = vi
        .fn()
        .mockRejectedValueOnce(new Error('Delivery unavailable'))
        .mockResolvedValueOnce(undefined);
    const onDraftChange = vi.fn();
    const onCancel = vi.fn();
    const view = render(
        createElement(EmailComposeView, { draft, onSend, onDraftChange, onCancel }),
    );
    await act(async () => {
        fireEvent.click(view.getByLabelText('Send'));
    });
    expect(view.getByRole('alert').textContent).toBe('Delivery unavailable');
    expect(onDraftChange).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
    await act(async () => {
        fireEvent.click(view.getByLabelText('Send'));
    });
    expect(onSend).toHaveBeenLastCalledWith(draft);
    expect(onDraftChange).toHaveBeenCalledWith({ to: '', bcc: '', subject: '', body: '' });
    expect(onCancel).toHaveBeenCalledOnce();
    view.unmount();
});

it('ignores unsupported shared CC edits while retaining supported draft updates', () => {
    const draft = {
        to: 'to@example.test',
        cc: 'existing@example.test',
        bcc: '',
        subject: '',
        body: '',
    };
    const original = JSON.stringify(draft);
    const onDraftChange = vi.fn();
    const view = render(
        createElement(EmailComposeView, {
            draft,
            onDraftChange,
            onSend: vi.fn(),
            onCancel: vi.fn(),
        }),
    );
    fireEvent.change(view.getByLabelText('CC'), { target: { value: 'ignored@example.test' } });
    expect(onDraftChange).not.toHaveBeenCalled();
    fireEvent.change(view.getByLabelText('BCC'), { target: { value: 'private@example.test' } });
    expect(onDraftChange).toHaveBeenCalledExactlyOnceWith({
        ...draft,
        bcc: 'private@example.test',
    });
    expect(JSON.stringify(draft)).toBe(original);
    view.unmount();
});
