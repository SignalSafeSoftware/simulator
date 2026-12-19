import React from 'react';
import { beforeEach, vi } from 'vitest';
import type { PhoneSimulatorShellProps } from '../../src/shell/PhoneSimulatorShell.js';
import type { ContactsViewProps } from '../../src/views/contacts/ContactsView.js';
import type { SimulatorRenderContext } from '../../src/screenRegistry/types.js';
import type { SimulatorDeveloperToolsPanelProps } from '../../src/developer-tools/SimulatorDeveloperToolsPanel.js';

const emptyCapture: {
    latestShellProps: PhoneSimulatorShellProps | null;
    latestDeveloperPanelProps: SimulatorDeveloperToolsPanelProps | null;
    latestContactsProps: ContactsViewProps | null;
    lastRenderApp: string | null;
    lastRenderContext: SimulatorRenderContext | null;
} = {
    latestShellProps: null,
    latestDeveloperPanelProps: null,
    latestContactsProps: null,
    lastRenderApp: null,
    lastRenderContext: null,
};

export const mockState = {
    ...emptyCapture,
    writeText: vi.fn(() => Promise.resolve()),
    buildSimulatorNavGraph: vi.fn(() => ({
        entry: { app: 'email', screen: 'list' },
        nodes: [{ id: 'email:list', app: 'email', screen: 'list' }],
        edges: [{ from: 'email:list', to: 'internet:landing', action: 'click_link' }],
        browserHasCycle: true,
    })),
    simulatorNavGraphToJson: vi.fn(() => '{"graph":true}'),
    captureSimulatorSnapshot: vi.fn(() => ({ snapshot: true })),
    snapshotToJson: vi.fn(() => '{"snapshot":true}'),
    focusSimulatorSearch: vi.fn(),
    handleSimulatorKeyboard: vi.fn(
        (
            event: KeyboardEvent,
            handlers: {
                onBack: () => void;
                onSwitchApp: (app: 'email' | 'messages' | 'internet' | 'phone' | 'home') => void;
                onFocusSearch: () => void;
            },
        ) => {
            if (event.key === 'b') {
                handlers.onBack();
                return { handled: true, showHelp: false };
            }
            if (event.key === 'm') {
                handlers.onSwitchApp('messages');
                return { handled: true, showHelp: false };
            }
            if (event.key === 'f') {
                handlers.onFocusSearch();
                return { handled: true, showHelp: false };
            }
            if (event.key === '?') {
                return { handled: true, showHelp: true };
            }
            return { handled: false, showHelp: false };
        },
    ),
};

vi.mock('../../src/shell/PhoneSimulatorShell.js', () => ({
    default: (props: PhoneSimulatorShellProps) => {
        mockState.latestShellProps = props;
        return props.children ?? null;
    },
}));

vi.mock('../../src/developer-tools/SimulatorDeveloperToolsPanel.js', () => ({
    default: (props: SimulatorDeveloperToolsPanelProps) => {
        mockState.latestDeveloperPanelProps = props;
        return null;
    },
}));

vi.mock('../../src/views/contacts/ContactsView.js', () => ({
    default: (props: ContactsViewProps) => {
        mockState.latestContactsProps = props;
        return null;
    },
}));

vi.mock('../../src/screenRegistry/registry.js', () => ({
    renderActiveScreen: (app: string, ctx: SimulatorRenderContext) => {
        mockState.lastRenderApp = app;
        mockState.lastRenderContext = ctx;
        return null;
    },
}));

vi.mock('../../src/SimulatorErrorBoundary.js', () => ({
    default: ({ children }: { children: React.ReactNode }) => children,
}));

vi.mock('../../src/UnsupportedScreenFallback.js', () => ({
    default: ({ app, screen }: { app: string; screen: string }) =>
        React.createElement('div', { 'data-testid': 'unsupported-screen' }, `${app}:${screen}`),
}));

vi.mock('../../src/utils/navigation/screenMetadata.js', () => ({
    getScreenMetadata: () => ({ app: 'email', screen: 'list', label: 'Inbox' }),
}));

vi.mock('../../src/utils/payload/simulatorCapabilities.js', () => ({
    getSimulatorCapabilities: () => ({
        phone: { dial: true, voicemail: true, directory: true },
        home: { store: true, settings: true },
    }),
}));

vi.mock('../../src/utils/navigation/phoneLocalNavItems.js', () => ({
    getPhoneLocalNavItems: () => [
        { id: 'history', label: 'History', icon: 'H' },
        { id: 'contacts', label: 'Contacts', icon: 'C' },
        { id: 'dial', label: 'Dial', icon: 'D' },
        { id: 'back', label: 'Back', icon: 'B' },
    ],
}));

vi.mock('../../src/utils/telemetry/simulatorSnapshot.js', () => ({
    captureSimulatorSnapshot: mockState.captureSimulatorSnapshot,
    snapshotToJson: mockState.snapshotToJson,
}));

vi.mock('../../src/utils/navigation/simulatorNavGraph.js', () => ({
    buildSimulatorNavGraph: mockState.buildSimulatorNavGraph,
    simulatorNavGraphToJson: mockState.simulatorNavGraphToJson,
}));

vi.mock('../../src/utils/navigation/simulatorKeyboardCommands.js', () => ({
    handleSimulatorKeyboard: mockState.handleSimulatorKeyboard,
    focusSimulatorSearch: () => mockState.focusSimulatorSearch(),
    SIMULATOR_KEYBOARD_COMMANDS: [{ keys: '?', description: 'Show shortcuts' }],
}));

beforeEach(() => {
    Object.assign(mockState, emptyCapture);
    vi.clearAllMocks();
});

export function createState(overrides: Record<string, unknown> = {}) {
    return {
        payload: {
            templateId: 1,
            templateKey: 'sim-template',
            name: 'Simulator Template',
            channel: 'email',
            topicTags: [],
            runId: 2,
            attemptId: 3,
            entryPoint: { app: 'email', screen: 'list' },
            contacts: [{ id: 'c1', displayName: 'Helpdesk', number: '+15550000001' }],
            browser: {
                defaultPageId: 'landing',
                pages: [
                    {
                        id: 'landing',
                        url: 'https://example.test',
                        title: 'Landing',
                        layout: 'content',
                        submitTargetPageId: 'result',
                    },
                    {
                        id: 'result',
                        url: 'https://example.test/result',
                        title: 'Result',
                        layout: 'result',
                    },
                ],
            },
            email: {
                inbox: [{ id: 'm1', subject: 'Alert', from: 'alerts@example.test' }],
                selectedMessageId: 'm1',
                selectedMessage: { subject: 'Alert', from: 'alerts@example.test', body: 'Body' },
            },
            sms: {
                thread: {
                    messages: [{ from: 'them', text: 'Hello' }],
                    sender_display_name: 'Security Team',
                    sender_number: '+15550000002',
                },
                visibleMessageCount: 0,
            },
            phone: {
                content: {
                    transcript: 'Incoming call',
                    choices: [],
                    caller_name: 'Caller',
                    phone_number: '+15550000003',
                },
                chosenIndex: null,
            },
            directory: [{ id: 'd1', label: 'Directory', number: '+15550000004' }],
            home: { widgets: [], featuredApps: [], settingsSections: [] },
            ...((overrides.payload as Record<string, unknown> | undefined) ?? {}),
        },
        view: {
            activeApp: 'phone',
            showPrimaryMenu: false,
            phone: { screen: 'history', stack: [], chosenIndex: null },
            email: { screen: 'list', stack: [], selectedMessageId: 'm1' },
            messages: { screen: 'threads', stack: [], visibleCount: 0 },
            internet: { screen: 'landing', stack: [] },
            home: { screen: 'home' },
            contactsPanelOpen: false,
            contactsSearchQuery: '',
            actionHistory: [],
            ...((overrides.view as Record<string, unknown> | undefined) ?? {}),
        },
    } as never;
}
