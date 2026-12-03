/**
 * Test suite for CalcAutocomplete's hover tooltip lifecycle.
 * .test.ts (not .tsx) per vitest.config.ts's include glob, so
 * createElement stands in for JSX - same as TagChipInput.test.ts.
 */

import { createElement } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import CalcAutocomplete from './CalcAutocomplete';

const renderTooltip = (option: string) => createElement('span', null, `tip:${option}`);

function renderPicker() {
  render(
    createElement(CalcAutocomplete, {
      label: 'Item',
      value: 'Leftovers',
      options: ['Leftovers', 'Sitrus Berry', 'Choice Scarf'],
      onChange: vi.fn(),
      renderTooltip,
    }),
  );
  return screen.getByRole('textbox');
}

describe('CalcAutocomplete tooltip', () => {
  it('shows the hovered option tooltip while the list is open', () => {
    fireEvent.focus(renderPicker());
    fireEvent.mouseEnter(screen.getByRole('button', { name: 'Sitrus Berry' }));
    expect(screen.getByText('tip:Sitrus Berry')).toBeTruthy();
  });

  // Picking unmounts the hovered row, so its mouseLeave never fires; the
  // tooltip must close on the pick itself, not on the next hover.
  it('closes the tooltip as soon as an option is picked', () => {
    fireEvent.focus(renderPicker());
    const option = screen.getByRole('button', { name: 'Sitrus Berry' });
    fireEvent.mouseEnter(option);
    fireEvent.click(option);
    expect(screen.queryByText(/^tip:/)).toBeNull();
  });
});
