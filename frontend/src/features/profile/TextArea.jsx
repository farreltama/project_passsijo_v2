import { cx } from '../../utils/cx.js';

/**
 * Text of several lines, in the look of TextInput. Controlled by the caller; the label and the message live in FormField.
 * `shape="pill"`: the closed post box of the feed, one rounded grey line that opens into the form when it is used.
 */
export function TextArea({ invalid = false, rows = 4, shape = 'box', className, placeholder, ...rest }) {
  const pill = shape === 'pill';
  // A placeholder of a textarea can not end in "…": the closed box draws its own, cut short on a narrow screen.
  const prompt = pill && placeholder && !rest.value ? <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-5 right-5 flex items-center"><span className="min-w-0 truncate text-body text-ink-2">{placeholder}</span></span> : null;
  return (
    <div className={cx('mo-tint flex w-full border', pill ? 'relative rounded-pill bg-bg hover:bg-line' : 'rounded-md bg-panel', invalid ? 'border-loss outline-2 -outline-offset-2 outline-loss focus-ring-within' : pill ? 'border-transparent focus-box' : 'border-ink-3 focus-box', className)}>
      <textarea rows={rows} aria-invalid={invalid ? 'true' : undefined} className={pill ? 'min-h-11 min-w-0 flex-1 resize-none overflow-hidden whitespace-nowrap rounded-pill bg-transparent px-5 py-2.5 text-body text-ink outline-none' : 'min-w-0 flex-1 resize-y rounded-md bg-transparent px-4 py-3 text-body text-ink outline-none placeholder:text-ink-3'} placeholder={pill ? undefined : placeholder} aria-placeholder={pill ? placeholder : undefined} {...rest} />
      {prompt}
    </div>
  );
}
