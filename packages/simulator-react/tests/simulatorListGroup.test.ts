// @vitest-environment jsdom
import { render } from '@testing-library/react';
import { createElement } from 'react';
import { expect, it } from 'vitest';
import {
    SimulatorListGroup,
    SimulatorListLoadingContext,
} from '../src/ui/lists/SimulatorListGroup.js';

it('shows loading instead of an empty state, then publishes the empty message', () => {
    const view = render(
        createElement(
            SimulatorListLoadingContext.Provider,
            { value: true },
            createElement(SimulatorListGroup, {
                search: createElement('input'),
                empty: true,
                emptyMessage: 'No calls.',
            }),
        ),
    );
    expect(view.container.querySelectorAll('output')).toHaveLength(1);
    expect(view.container.querySelectorAll('.simulator-list-group__empty')).toHaveLength(0);
    view.rerender(
        createElement(SimulatorListGroup, {
            search: createElement('input'),
            empty: true,
            emptyMessage: 'No calls.',
        }),
    );
    expect(view.container.querySelector('.simulator-list-group__empty')?.textContent).toBe(
        'No calls.',
    );
});
