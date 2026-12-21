import { useState } from 'react';
import { Button, FormField, TextInput } from '../../components/index.js';
import { isResearchSymbol } from '../../utils/researchFilters.js';
import { useT } from '../../i18n/index.js';
import { RESEARCH_MESSAGES } from './messages.js';
import { RESEARCH_TYPES } from './researchModel.js';

const SELECT = 'mo-tint h-12 w-full rounded-md border border-ink-3 bg-panel px-4 text-body text-ink focus-box';

/**
 * The filters of the list: the contract's `documentType` and `symbol`, and nothing else (there is no search or sort). The values live in the ADDRESS (the route applies them); this form only edits a draft of them and calls `onApply` or `onReset`.
 * The draft starts from the filters of the address; the parent gives the form a `key` made of them, so a new address (back button, reset) starts a fresh draft. A stock code that is not valid is refused with words and NOT changed for the customer (no silent upper-casing); sending is a button ("Terapkan"), not every keystroke.
 *
 * It is one slim row above the list from 1024px (the design draws no filter, so it stays out of the way); `extra` is drawn at the end of the row (the route's "Muat ulang daftar").
 *
 * @param {{ documentType: string | null, symbol: string | null, invalid: string[], onApply: (filters: { documentType: string | null, symbol: string | null }) => void, onReset: () => void, extra?: React.ReactNode }} props
 */
export function ResearchFilters({ documentType, symbol, invalid, onApply, onReset, extra = null }) {
  const [type, setType] = useState(documentType ?? '');
  const [code, setCode] = useState(symbol ?? '');
  const [error, setError] = useState(null);
  const t = useT(RESEARCH_MESSAGES);

  const submit = (event) => {
    event.preventDefault();
    if (code !== '' && !isResearchSymbol(code)) {
      setError(t('filter.symbolError'));
      return;
    }
    setError(null);
    onApply({ documentType: type === '' ? null : type, symbol: code === '' ? null : code });
  };
  const active = documentType !== null || symbol !== null;

  return (
    <form aria-label={t('filter.form')} noValidate onSubmit={submit} className="flex flex-col gap-4">
      {invalid.length > 0 ? <p role="status" className="rounded-md bg-warning-soft px-4 py-3 text-label text-warning">{t('filter.invalid')}</p> : null}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
      <div className="grid flex-1 gap-4 sm:grid-cols-2">
        <FormField label={t('filter.type')}>
          {({ invalid, ...control }) => (
            <select {...control} aria-invalid={invalid ? 'true' : undefined} value={type} onChange={(event) => setType(event.target.value)} className={SELECT}>
              <option value="">{t('filter.allTypes')}</option>
              {RESEARCH_TYPES.map((value) => <option key={value} value={value}>{t(`type.${value}`)}</option>)}
            </select>
          )}
        </FormField>
        <FormField label={t('filter.symbol')} error={error ?? undefined} hint={t('filter.symbolHint')}>
          {(control) => <TextInput {...control} value={code} onChange={(event) => setCode(event.target.value)} autoComplete="off" />}
        </FormField>
      </div>
      <div className="flex flex-wrap gap-3 lg:pt-7">
        <Button type="submit">{t('filter.apply')}</Button>
        {active ? <Button variant="secondary" onClick={onReset}>{t('filter.reset')}</Button> : null}
        {extra}
      </div>
      </div>
    </form>
  );
}
