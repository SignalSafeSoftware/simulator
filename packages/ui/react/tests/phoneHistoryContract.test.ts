// @vitest-environment jsdom
import { fireEvent, render, type RenderResult } from '@testing-library/react';
import { createElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import PhoneDialView from '../src/views/phone/PhoneDialView';
import PhoneHistoryList from '../src/views/phone/PhoneHistoryList.js';
import type { PhoneHistoryListProps } from '../src/views/phone/PhoneHistoryList.js';

const entries = [
    { id: 'alex', name: 'Alex', number: '555001', kind: 'outgoing' as const },
    { id: 'sam', name: 'Sam', number: '555002', kind: 'incoming' as const },
];

function renderHistory(extra: Partial<PhoneHistoryListProps> = {}) {
    return render(
        createElement(PhoneHistoryList, {
            entries,
            onSelectIncoming: vi.fn(),
            onSelectVoicemail: vi.fn(),
            ...extra,
        }),
    );
}

function rows({ container }: RenderResult) {
    return Array.from(container.querySelectorAll('.simulator-phone-history-row'));
}

describe('native history consumer contract', () => {
    it('exposes a dialer digit token with the unchanged default', () => {
        const renderer = render(createElement(PhoneDialView, { onDial: vi.fn() }));
        const digits = Array.from(renderer.container.querySelectorAll('span')).filter(
            (node) =>
                node.style.fontSize === 'var(--simulator-phone-dialer-digit-font-size, 1.1rem)',
        );
        expect(digits).toHaveLength(12);
    });

    it('retains uncontrolled search and passive native rows by default', () => {
        const root = renderHistory();
        expect(rows(root).map((row) => row.localName)).toEqual(['div', 'div']);
        expect(root.container.querySelectorAll('.simulator-phone-history-entry')).toHaveLength(0);
        fireEvent.change(root.getByLabelText('Search calls'), { target: { value: 'sam' } });
        expect(rows(root)).toHaveLength(1);
        expect(rows(root)[0]?.textContent).toContain('Sam');
    });

    it('reports controlled search without overwriting the host value', () => {
        const onSearchQueryChange = vi.fn();
        const root = renderHistory({
            searchQuery: 'alex',
            onSearchQueryChange,
            searchAriaLabel: 'Search saved calls',
        });
        const input = root.getByLabelText('Search saved calls');
        fireEvent.change(input, { target: { value: 'sam' } });
        expect(onSearchQueryChange).toHaveBeenCalledWith('sam');
        expect(input).toHaveProperty('value', 'alex');
        expect(rows(root)).toHaveLength(1);
    });

    it('selects native rows and keeps host actions outside their buttons', () => {
        const onSelectEntry = vi.fn();
        const action = vi.fn();
        const root = renderHistory({
            onSelectEntry,
            selectedEntryId: 'sam',
            renderEntryActions: (entry) =>
                createElement('button', { onClick: action }, `Delete ${entry.name}`),
        });
        const groups = Array.from(
            root.container.querySelectorAll('.simulator-phone-history-entry'),
        );
        expect(groups).toHaveLength(2);
        expect(groups.every((group) => group.querySelectorAll('button').length === 2)).toBe(true);
        expect(rows(root).map((row) => row.getAttribute('aria-current'))).toEqual([null, 'true']);
        expect(root.container.querySelector('button button')).toBeNull();
        fireEvent.click(root.getByText('Sam'));
        expect(onSelectEntry).toHaveBeenCalledWith('sam');
        expect(action).not.toHaveBeenCalled();
        fireEvent.click(root.getByRole('button', { name: 'Delete Sam' }));
        expect(action).toHaveBeenCalledOnce();
        expect(onSelectEntry).toHaveBeenCalledOnce();
    });

    it('renders call-detail entries as plain rows while retaining separate actions', () => {
        const onSelectEntry = vi.fn();
        const onSelectVoicemail = vi.fn();
        const action = vi.fn();
        const root = renderHistory({
            entries: [...entries, { id: 'voice', number: '555003', kind: 'voicemail' }],
            entriesSelectable: false,
            onSelectEntry,
            onSelectVoicemail,
            selectedEntryId: 'sam',
            renderEntryActions: (entry) =>
                createElement('button', { onClick: action }, `Delete ${entry.id}`),
        });
        expect(rows(root).map((row) => row.localName)).toEqual(['div', 'div', 'div']);
        for (const row of rows(root)) {
            expect(row.hasAttribute('aria-current')).toBe(false);
            fireEvent.click(row);
            expect(row.hasAttribute('tabindex')).toBe(false);
        }
        fireEvent.click(root.getByRole('button', { name: 'Delete sam' }));
        expect(action).toHaveBeenCalledOnce();
        expect(onSelectEntry).not.toHaveBeenCalled();
        expect(onSelectVoicemail).not.toHaveBeenCalled();
    });

    it('preserves incoming and voicemail actions and truthful empty searches', () => {
        const onSelectIncoming = vi.fn();
        const onSelectVoicemail = vi.fn();
        const root = renderHistory({
            entries: [],
            incomingCallContent: { caller_name: 'Alex', transcript: '', choices: [] },
            hasVoicemail: true,
            onSelectIncoming,
            onSelectVoicemail,
        });
        fireEvent.click(root.getByLabelText('Incoming call'));
        fireEvent.click(root.getByLabelText('Voicemail'));
        expect(onSelectIncoming).toHaveBeenCalledOnce();
        expect(onSelectVoicemail).toHaveBeenCalledOnce();
        fireEvent.change(root.getByLabelText('Search calls'), { target: { value: 'absent' } });
        expect(root.container.textContent).toContain('No results for "absent".');
    });
});
