// @vitest-environment jsdom
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { SimulatorDetailBackBar, SimulatorDetailBlock } from '../src/ui/layout/SimulatorDetail.js';
import { SimulatorList, SimulatorListItem } from '../src/ui/lists/SimulatorList.js';
import { SimulatorLocalNav } from '../src/ui/navigation/SimulatorLocalNav.js';
import SimulatorReachabilityReport from '../src/developer-tools/SimulatorReachabilityReport.js';
import DirectoryView from '../src/views/contacts/DirectoryView';
import PhoneVoicemailView from '../src/views/phone/PhoneVoicemailView';
describe('simulator tiny component coverage', () => {
    it('covers detail helpers, list defaults, and empty local-nav state', () => {
        const onBack = vi.fn();
        const renderer = render(
            React.createElement(
                React.Fragment,
                null,
                React.createElement(SimulatorDetailBackBar, {
                    onBack,
                    title: 'Detail',
                    ariaLabel: 'Go back',
                }),
                React.createElement(SimulatorDetailBlock, {
                    variant: 'compact',
                    children: React.createElement(
                        SimulatorList,
                        null,
                        React.createElement(SimulatorListItem, {
                            active: false,
                            variant: 'default',
                            children: React.createElement('span', null, 'Row'),
                        }),
                    ),
                }),
                React.createElement(SimulatorLocalNav, {
                    items: [],
                    activeId: 'none',
                    onSelect: vi.fn(),
                    'aria-label': 'Empty nav',
                }),
            ),
        );
        expect(renderer.container.textContent).toContain('Detail');
        expect(renderer.container.textContent).toContain('Row');
        fireEvent.click(renderer.getByLabelText('Go back'));
        expect(onBack).toHaveBeenCalledTimes(1);
    });
    it('covers voicemail header variants, directory missing-contact guards, and reachability stringify fallback', () => {
        const onAction = vi.fn();
        const onViewEntry = vi.fn();
        const jsonUndefined = { toJSON: () => undefined };
        const renderer = render(
            React.createElement(
                React.Fragment,
                null,
                React.createElement(PhoneVoicemailView, {
                    transcript: 'Transcript body',
                    callerName: null,
                    timestamp: 'Today',
                    onBack: vi.fn(),
                }),
                React.createElement(DirectoryView, {
                    directory: [{ id: 'fraud', label: 'Fraud line', contact_id: '' }],
                    contacts: [{ id: 'c1', displayName: 'Helpdesk', number: '+1555' }],
                    onBack: vi.fn(),
                    onAction,
                    onViewEntry,
                }),
                React.createElement(SimulatorReachabilityReport, {
                    defaultExpanded: true,
                    report: {
                        entryApp: 'internet',
                        reachableApps: ['internet'],
                        reachableScreens: {
                            email: [],
                            messages: [],
                            internet: ['landing'],
                            phone: [],
                            home: [],
                        },
                        reachableEntities: {
                            contacts: [],
                            inboxMessageIds: [],
                            browserPageIds: [],
                        },
                        unreachable: {
                            screens: [jsonUndefined as never],
                            contacts: [],
                            inboxMessageIds: [],
                            browserPageIds: [],
                        },
                        browserHasCycle: false,
                    },
                }),
            ),
        );
        expect(renderer.container.textContent).toContain('Today');
        expect(renderer.container.textContent).not.toContain(' · ');
        fireEvent.click(renderer.getByText('Fraud line'));
        expect(onViewEntry).toHaveBeenCalledWith('fraud');
        expect(renderer.container.textContent).not.toContain('Call');
        expect(renderer.container.textContent).toContain('Screens: ');
        expect(renderer.container.textContent).not.toContain('[object Object]');
        expect(onAction).not.toHaveBeenCalled();
    });
    it('covers directory contact lookup when contacts are absent', () => {
        const onAction = vi.fn();
        const renderer = render(
            React.createElement(DirectoryView, {
                directory: [{ id: 'helpdesk', label: 'Helpdesk', contact_id: 'contact-1' }],
                contacts: null,
                onBack: vi.fn(),
                onAction,
            }),
        );
        fireEvent.click(renderer.getByText('Helpdesk'));
        expect(renderer.container.textContent).not.toContain('Call');
        expect(onAction).not.toHaveBeenCalled();
    });
});
