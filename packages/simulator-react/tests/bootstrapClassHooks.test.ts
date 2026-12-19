// @vitest-environment jsdom
import { render } from '@testing-library/react';
import React from 'react';
import { describe, expect, it } from 'vitest';

import PhoneSimulatorShell from '../src/shell/PhoneSimulatorShell';
import PhoneDialView from '../src/views/phone/PhoneDialView';
import EmailInboxList from '../src/views/email/EmailInboxList';
import { collectBootstrapViolations } from './bootstrapClassDenylist';

describe('simulator runtime class hooks', () => {
    it('PhoneSimulatorShell uses simulator-shell hooks not Bootstrap utilities', () => {
        const { container } = render(
            React.createElement(
                PhoneSimulatorShell,
                { activeChannel: 'phone', onChannelChange: () => {} },
                React.createElement('div', { className: 'simulator-test-child' }, 'child'),
            ),
        );

        expect(collectBootstrapViolations(container)).toEqual([]);
        expect(container.querySelector(`[class*='simulator-shell']`)).not.toBeNull();
    });

    it('PhoneDialView uses simulator-btn hooks not Bootstrap btn classes', () => {
        const { container } = render(
            React.createElement(PhoneDialView, {
                onDial: () => {},
            }),
        );

        expect(collectBootstrapViolations(container)).toEqual([]);
        expect(container.querySelector(`[class*='simulator-btn']`)).not.toBeNull();
    });

    it('EmailInboxList uses simulator-list hooks not Bootstrap list-group', () => {
        const { container } = render(
            React.createElement(EmailInboxList, {
                inbox: [
                    {
                        id: 'm1',
                        from: 'alice@example.com',
                        subject: 'Hello',
                        snippet: 'Hi there',
                        unread: true,
                    },
                ],
                selectedMessageId: null,
                onSelectMessage: () => {},
            }),
        );

        expect(collectBootstrapViolations(container)).toEqual([]);
        expect(container.querySelector(`[class*='simulator-list']`)).not.toBeNull();
    });
});
