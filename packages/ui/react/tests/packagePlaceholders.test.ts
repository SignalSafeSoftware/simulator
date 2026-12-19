// @vitest-environment jsdom
import { render, fireEvent, act } from '@testing-library/react';
import { createElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import EmailComposeView from '../src/views/email/EmailComposeView.js';
import MessagesNewThreadView from '../src/views/messages/MessagesNewThreadView.js';
import HomeSimulatorView from '../src/views/home/HomeSimulatorView.js';
import PhoneSimulatorView from '../src/views/phone/PhoneSimulatorView.js';
import { demoHomeFixture } from '../docs/examples/demo-home-fixture.js';

describe('reusable screen placeholders', () => {
    it('disables unconfigured compose controls without silently navigating away', () => {
        const onBack = vi.fn();
        for (const view of [
            createElement(EmailComposeView, { onCancel: onBack }),
            createElement(MessagesNewThreadView, { onBack }),
        ]) {
            const renderer = render(view);
            expect(renderer.container.querySelector('output')?.textContent).toContain(
                'not configured',
            );
            for (const field of [
                ...renderer.container.querySelectorAll('input'),
                ...renderer.container.querySelectorAll('textarea'),
            ]) {
                expect(field.disabled).toBe(true);
            }
            const send = renderer.getByLabelText('Send');
            expect(send.hasAttribute('disabled')).toBe(true);
            const form = renderer.container.querySelector('form');
            if (form) fireEvent.submit(form);
            else fireEvent.click(send);
            expect(onBack).not.toHaveBeenCalled();
            renderer.unmount();
        }
    });

    it('delivers configured new-message data through its callback before returning', async () => {
        const onSend = vi.fn();
        const onBack = vi.fn();
        const renderer = render(createElement(MessagesNewThreadView, { onSend, onBack }));
        fireEvent.change(renderer.getByLabelText('Phone number'), {
            target: { value: ' 5550100 ' },
        });
        fireEvent.change(renderer.getByLabelText('Message body'), {
            target: { value: ' Synthetic message ' },
        });
        await act(async () => {
            fireEvent.click(renderer.getByLabelText('Send'));
        });
        expect(onSend).toHaveBeenCalledWith({
            phoneNumber: '5550100',
            messageBody: ' Synthetic message ',
        });
        expect(onBack).toHaveBeenCalledOnce();
        renderer.unmount();
    });

    it('keeps the former demo fixture available only through an explicit example', () => {
        expect(demoHomeFixture.featuredApps[0]?.name).toBe('Q Test');
    });

    it('renders only functional searches and no package-owned configuration input', () => {
        const renderer = render(
            createElement(HomeSimulatorView, {
                payload: {
                    widgets: [{ id: 'demo', label: 'Q Test queue' }],
                    featuredApps: [{ id: 'quality', name: 'Q Test' }],
                    settingsSections: [{ id: 'general', title: 'General' }],
                },
                homeCapabilities: { store: true, settings: true },
                screen: 'home',
                onNavigate: vi.fn(),
                onAction: vi.fn(),
                onBack: vi.fn(),
            }),
        );
        expect(renderer.container.querySelectorAll('input')).toHaveLength(0);

        renderer.rerender(
            createElement(HomeSimulatorView, {
                payload: {
                    widgets: [],
                    featuredApps: [],
                    settingsSections: [{ id: 'general', title: 'General' }],
                },
                homeCapabilities: { store: true, settings: true },
                screen: 'settings',
                onNavigate: vi.fn(),
                onAction: vi.fn(),
                onBack: vi.fn(),
            }),
        );
        expect(renderer.container.querySelectorAll('input')).toHaveLength(1);
        expect(renderer.queryAllByLabelText('General')).toHaveLength(0);
    });

    it('renders an honest empty state instead of a disconnected contact form', () => {
        const renderer = render(
            createElement(PhoneSimulatorView, {
                payload: { content: { transcript: '', choices: [] }, chosenIndex: null },
                contacts: [],
                phoneCapabilities: { dial: true, voicemail: false, directory: false },
                screen: 'add_contact',
                onNavigate: vi.fn(),
                onAction: vi.fn(),
            }),
        );
        expect(renderer.container.querySelectorAll('input')).toHaveLength(0);
        expect(
            renderer.getByText('Contact creation is not configured for this scenario.'),
        ).toBeInstanceOf(HTMLElement);
    });
});
