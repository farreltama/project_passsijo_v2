import { describe, expect, it } from 'vitest';

// Every word list of the app: a messages.js next to the files that use it, or a <name>Messages.js where one folder has more than one list.
const files = import.meta.glob(['/src/**/messages.js', '/src/**/*Messages.js'], { eager: true });
const lists = Object.entries(files).flatMap(([file, module]) =>
  Object.entries(module)
    .filter(([, value]) => value && typeof value === 'object' && 'id' in value && 'en' in value)
    .map(([name, value]) => [`${file} ${name}`, value]),
);
const gaps = (text) => (typeof text === 'string' ? [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort() : null);

describe('the word lists', () => {
  it('exist', () => {
    expect(lists.length).toBeGreaterThanOrEqual(2);
  });

  it.each(lists)('%s: English has the same keys as Indonesian, every sentence has words, and both have the same {gaps}', (_, messages) => {
    expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.id).sort());
    for (const key of Object.keys(messages.id)) {
      for (const language of ['id', 'en']) {
        const text = messages[language][key];
        expect(typeof text === 'function' || (typeof text === 'string' && text.trim() !== ''), `${language} ${key}`).toBe(true);
      }
      if (typeof messages.id[key] === 'string' && typeof messages.en[key] === 'string') expect(gaps(messages.en[key]), key).toEqual(gaps(messages.id[key])); // a function (a plural) takes the same values
    }
  });
});
