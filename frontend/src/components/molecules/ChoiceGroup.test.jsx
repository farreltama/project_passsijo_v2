// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { ChoiceGroup } from './ChoiceGroup.jsx';

const OPTIONS = [{ value: 'light', label: 'Terang' }, { value: 'dark', label: 'Gelap' }, { value: 'system', label: 'Sistem' }];

function Host({ start = 'light' }) {
  const [value, setValue] = useState(start);
  return <ChoiceGroup legend="Tema" options={OPTIONS} value={value} onChange={setValue} />;
}

const thumb = (container) => container.querySelector('.mo-thumb');

describe('ChoiceGroup', () => {
  it('is a named group of radios; the chosen one is checked and bold at once', async () => {
    render(<Host />);
    expect(screen.getByRole('group', { name: 'Tema' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Terang' })).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: 'Gelap' }));
    expect(screen.getByRole('radio', { name: 'Gelap' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Gelap' }).closest('label')).toHaveClass('font-bold');
    expect(screen.getByRole('radio', { name: 'Terang' }).closest('label')).not.toHaveClass('font-bold');
  });

  it('one decorative thumb, a third wide, slides under the chosen choice (motion guide A10, M07)', async () => {
    const { container } = render(<Host />);
    expect(container.querySelectorAll('.mo-thumb')).toHaveLength(1);
    expect(thumb(container)).toHaveAttribute('aria-hidden', 'true');
    expect(parseFloat(thumb(container).style.width)).toBeCloseTo(100 / 3, 3);
    expect(thumb(container).style.transform).toBe('translateX(0%)');
    await userEvent.click(screen.getByRole('radio', { name: 'Sistem' }));
    expect(thumb(container).style.transform).toBe('translateX(200%)');
  });

  it('draws no thumb when the value is none of the choices', () => {
    const { container } = render(<ChoiceGroup legend="Tema" options={OPTIONS} value="other" onChange={() => {}} />);
    expect(thumb(container)).toBeNull();
    for (const radio of screen.getAllByRole('radio')) expect(radio).not.toBeChecked();
  });
});
