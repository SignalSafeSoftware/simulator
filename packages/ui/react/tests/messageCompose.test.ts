// @vitest-environment jsdom
import { render, fireEvent, act } from '@testing-library/react';
import { createElement } from 'react';
import { expect, it, vi } from 'vitest';
import MessagesNewThreadView from '../src/views/messages/MessagesNewThreadView.js';
it('retains a rejected message and only navigates after the host accepts it', async () => {
    const onSend = vi
        .fn()
        .mockRejectedValueOnce(new Error('Try again'))
        .mockResolvedValueOnce(undefined);
    const onBack = vi.fn();
    const view = render(createElement(MessagesNewThreadView, { onSend, onBack }));
    fireEvent.change(view.getByLabelText('Phone number'), { target: { value: '+12025550123' } });
    fireEvent.change(view.getByLabelText('Message body'), {
        target: { value: ' Body stays exact ' },
    });
    await act(async () => {
        fireEvent.click(view.getByLabelText('Send'));
    });
    expect(view.getByRole('alert').textContent).toBe('Try again');
    expect(view.container.querySelector('textarea')?.value).toBe(' Body stays exact ');
    expect(onBack).not.toHaveBeenCalled();
    await act(async () => {
        fireEvent.click(view.getByLabelText('Send'));
    });
    expect(onSend).toHaveBeenLastCalledWith({
        phoneNumber: '+12025550123',
        messageBody: ' Body stays exact ',
    });
    expect(onBack).toHaveBeenCalledOnce();
});
