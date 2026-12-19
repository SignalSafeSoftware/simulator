// @vitest-environment jsdom
import { render, fireEvent } from '@testing-library/react';
import React from 'react';
import { expect, it, vi } from 'vitest';
import PhoneHistoryDetail from '../src/views/phone/PhoneHistoryDetail.js';
import {
    SimulatorAppsProvider,
    useSimulatorAppsHost,
} from '../src/apps/shared/SimulatorAppsHost.js';
import SimulatorPhotoLocation from '../src/apps/photos/PhotoLocation.js';

it('renders call media and labeled numbers inside the body without optional metadata', () => {
    const view = render(
        React.createElement(PhoneHistoryDetail, {
            caller: 'Synthetic contact',
            number: '+12025550100',
            numberLabel: 'Mobile',
            timestamp: 'Today',
            photo: React.createElement('img', {
                alt: 'Contact',
                src: 'data:image/png;base64,AA==',
            }),
        }),
    );
    const body = view.container.querySelector('.simulator-history-detail__body');
    expect(body?.querySelector('img')?.alt).toBe('Contact');
    expect(body?.querySelector('.simulator-history-detail__number span')?.textContent).toBe(
        'Mobile · ',
    );
    expect(view.container.querySelectorAll('.simulator-history-detail__metadata')).toHaveLength(0);
    view.unmount();
});
it('inherits host adapters through nested providers and supplies an editable default notes field', () => {
    const changed = vi.fn();
    function Probe() {
        const { Shell, NotesEditor, formatDate, formatCaptureDate } = useSimulatorAppsHost();
        return React.createElement(Shell, {
            nav: 'Navigation',
            children: React.createElement(
                'section',
                null,
                formatDate(new Date(0)),
                formatCaptureDate({
                    capturedAt: '',
                    timeZone: '',
                    latitude: null,
                    longitude: null,
                }),
                React.createElement(NotesEditor, {
                    label: 'Notes',
                    placeholder: 'Write notes',
                    markdown: 'Draft',
                    readOnly: false,
                    onChange: changed,
                }),
            ),
        });
    }
    const view = render(
        React.createElement(SimulatorAppsProvider, {
            value: { formatDate: () => 'Host date' },
            children: React.createElement(SimulatorAppsProvider, {
                value: {},
                children: React.createElement(Probe),
            }),
        }),
    );
    expect(view.container.textContent).toContain('Host date');
    expect(view.container.textContent).toContain('Unknown capture date');
    fireEvent.change(view.getByRole('textbox'), { target: { value: 'Edited' } });
    expect(changed).toHaveBeenCalledWith('Edited');
    view.unmount();
});
it('renders zero coordinates and delegates maps only when a host supplies one', () => {
    const map = vi.fn((latitude: number, longitude: number) =>
        React.createElement('p', null, `${latitude},${longitude}`),
    );
    const view = render(
        React.createElement(SimulatorAppsProvider, {
            value: { renderPhotoMap: map },
            children: React.createElement(SimulatorPhotoLocation, { latitude: 0, longitude: 0 }),
        }),
    );
    expect(map).toHaveBeenCalledWith(0, 0);
    view.rerender(React.createElement(SimulatorPhotoLocation, { latitude: null, longitude: null }));
    expect(view.container.textContent).toContain('No location recorded');
    view.unmount();
});
