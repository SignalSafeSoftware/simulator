// @vitest-environment jsdom
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { expect, it, vi } from 'vitest';
import EmailMessageDetail from '../src/views/email/EmailMessageDetail.js';

it('dispatches supported email effects once without navigating', () => {
    const onForward = vi.fn();
    const onDispose = vi.fn();
    const onBack = vi.fn();
    const onAction = vi.fn();
    const renderer = render(
        React.createElement(EmailMessageDetail, {
            message: {
                from: 'sender@example.test',
                to: 'reader@example.test',
                subject: 'Message',
                body: 'Text',
            },
            onAction,
            onBack,
            onForward,
            onDispose,
        }),
    );
    fireEvent.click(renderer.getByLabelText('Forward'));
    fireEvent.click(renderer.getByLabelText('Dispose'));
    expect(onForward).toHaveBeenCalledTimes(1);
    expect(onDispose).toHaveBeenCalledTimes(1);
    expect(onBack).not.toHaveBeenCalled();
    expect(onAction).not.toHaveBeenCalled();
    renderer.unmount();
});
