import { describe, expect, it } from 'vitest';
import { autoChoice, choiceOf, disclosureText, heldIn } from './affiliation.js';

describe('the affiliation of a writer', () => {
  it('reads a stored text as a choice: the sentences of the form, and the free text of before', () => {
    expect(choiceOf('')).toBe('');
    expect(choiceOf(null)).toBe('');
    for (const no of ['Tidak ada', 'Tidak ada.', 'Tidak ada afiliasi dengan saham yang dibahas.', 'Penulis tidak memegang saham yang disebut.', 'Tidak memiliki saham BNSA', 'None', 'No affiliation with the stocks discussed.', '-']) expect(choiceOf(no), no).toBe('no');
    for (const yes of ['Ya, penulis memegang DEMO-B.', 'Ya, penulis punya afiliasi dengan saham yang dibahas.', 'Yes, the writer holds DEMO-A.', 'Saya memegang 10 lot DEMO-A.', 'Dibayar oleh emiten.']) expect(choiceOf(yes), yes).toBe('yes');
  });

  it('finds the held stocks a draft is about: in its codes, or as a whole code in its text', () => {
    const held = ['DEMO-A', 'DEMO-B'];
    expect(heldIn(held, { symbols: [' demo-b', ''], texts: [] })).toEqual(['DEMO-B']);
    expect(heldIn(held, { texts: ['Limit DEMO-A saya.', null] })).toEqual(['DEMO-A']);
    expect(heldIn(held, { texts: ['demo-a dan (DEMO-B)'] })).toEqual(['DEMO-A', 'DEMO-B']);
    expect(heldIn(held, { texts: ['DEMO-AB dan XDEMO-B dan DEMO-B-2'] })).toEqual([]);
    expect(heldIn([], { symbols: ['DEMO-A'], texts: ['DEMO-A'] })).toEqual([]);
  });

  it('answers from the portfolio only when it is known, and sends a sentence in the language of the writer', () => {
    expect(autoChoice({ status: 'ready' }, ['DEMO-A'])).toBe('yes');
    expect(autoChoice({ status: 'ready' }, [])).toBe('no');
    expect(autoChoice({ status: 'loading' }, ['DEMO-A'])).toBeNull();
    expect(autoChoice({ status: 'unknown' }, [])).toBeNull();
    expect(disclosureText('yes', ['DEMO-A', 'DEMO-B'])).toBe('Ya, penulis memegang DEMO-A, DEMO-B.');
    expect(disclosureText('yes', [], 'en')).toBe('Yes, the writer is affiliated with the stocks discussed.');
    expect(disclosureText('no', ['DEMO-A'], 'en')).toBe('No affiliation with the stocks discussed.');
    expect(disclosureText('', [])).toBe('');
    for (const choice of ['yes', 'no']) for (const language of ['id', 'en']) expect(choiceOf(disclosureText(choice, ['DEMO-A'], language))).toBe(choice); // what is sent reads back as itself
  });
});
