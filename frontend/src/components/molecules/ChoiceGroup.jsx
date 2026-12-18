import { useId } from 'react';
import { cx } from '../../utils/cx.js';

/**
 * Pick one of a few choices, shown side by side like the mode switch (FigCraft "Mode switch"): native radio buttons in a
 * fieldset, so the arrow keys move between them and a screen reader says the group's name and "1 of 3".
 * The chosen one is the raised segment. Used for the theme and the language; fit for any short choice of a settings page.
 *
 * @param {object} props
 * @param {string} props.legend the name of the group
 * @param {{ value: string, label: string, lang?: string }[]} props.options `lang` when the label is in another language than the page
 * @param {string} props.value
 * @param {(value: string) => void} props.onChange
 * @param {boolean} [props.hideLegend] the legend is read out but not shown (where the choices speak for themselves, as ID | EN in a header)
 * @param {string} [props.className]
 */
export function ChoiceGroup({ legend, options, value, onChange, hideLegend = false, className }) {
  const name = useId();
  return (
    <fieldset className={cx('min-w-0', className)}>
      <legend className={hideLegend ? 'sr-only' : 'mb-1 text-label text-ink-2'}>{legend}</legend>
      <div className="flex gap-1 rounded-md border border-line bg-bg p-1">
        {options.map((option) => (
          <label
            key={option.value}
            lang={option.lang}
            className={cx(
              'mo-tint focus-ring-within flex min-h-11 min-w-0 flex-1 cursor-pointer items-center justify-center rounded-sm px-2 text-center text-body',
              option.value === value ? 'bg-panel font-bold text-ink shadow-card' : 'text-ink-2 hover:text-ink',
            )}
          >
            <input type="radio" name={name} value={option.value} checked={option.value === value} onChange={() => onChange(option.value)} className="sr-only" />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
