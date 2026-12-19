// @vitest-environment jsdom
import { render, fireEvent } from '@testing-library/react';
import { createElement, useState } from 'react';
import { expect, it } from 'vitest';
import { SimulatorPage } from '../src/ui/layout/SimulatorPage.js';
import { SimulatorLocaleProvider } from '../src/i18n/SimulatorLocale';

it('keeps page slots ordered and preserves content state when headers change', () => {
    function Counter() {
        const [count, setCount] = useState(0);
        return createElement(
            'button',
            { onClick: () => setCount((value) => value + 1) },
            String(count),
        );
    }
    const page = (title: string) =>
        createElement(SimulatorLocaleProvider, {
            locale: 'en-GB',
            children: createElement(SimulatorPage, {
                as: 'section',
                header: createElement('header', null, title),
                footer: createElement('nav', null, 'Back'),
                children: createElement(Counter),
            }),
        });
    const view = render(page('First'));
    fireEvent.click(view.getByRole('button'));
    view.rerender(page('A much longer replacement heading'));
    expect(view.getByRole('button').textContent).toBe('1');
    const root = view.container.querySelector('section');
    expect(root?.lang).toBe('en-GB');
    expect(root?.querySelectorAll('div')).toHaveLength(0);
    expect(root?.querySelectorAll('header')).toHaveLength(1);
    expect(root?.querySelectorAll('nav')).toHaveLength(1);
    view.unmount();
});
