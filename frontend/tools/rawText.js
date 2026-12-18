import { parse } from 'espree';

/**
 * Finds the words a screen writes itself instead of asking src/i18n for them: JSX text, and the text of the props a person
 * reads or hears (aria-label, title, placeholder, alt, label, description, message, hint, data-tip and the *Label, *Title, *Text, *Message props).
 * Used by src/i18n/rawText.test.js. Text in plain JavaScript (a constant, a model) is not seen; the rule is for what a page draws.
 */

const READ_PROPS = /^(aria-label|aria-description|aria-roledescription|aria-valuetext|title|placeholder|alt|label|legend|description|message|hint|caption|heading|data-tip|[a-z]\w*(Label|Title|Text|Message|Description))$/;
/** Names that are the same in every language. */
const SAME_IN_EVERY_LANGUAGE = /\bBIONS\b|\bBNI Sekuritas\b|\b(LEARN|CONNECT|INVEST)\b|^\s*\.[\w.-]+\s*$/g; // names, the pillar names of the brand, and file names such as .env.local

const hasWords = (text) => /\p{L}{2,}/u.test(text.replace(SAME_IN_EVERY_LANGUAGE, ''));

function walk(node, visit) {
  if (!node || typeof node.type !== 'string') return;
  visit(node);
  for (const [key, value] of Object.entries(node)) {
    if (key === 'parent' || key === 'loc' || key === 'range') continue;
    if (Array.isArray(value)) for (const child of value) walk(child, visit);
    else if (value && typeof value === 'object') walk(value, visit);
  }
}

const literalText = (value) => {
  if (!value) return null;
  if (value.type === 'Literal' && typeof value.value === 'string') return value.value;
  if (value.type === 'JSXExpressionContainer') return literalText(value.expression);
  if (value.type === 'TemplateLiteral') return value.quasis.map((part) => part.value.cooked).join('…');
  return null;
};

/**
 * @param {string} source the text of a .jsx file
 * @returns {{ line: number, text: string }[]}
 */
export function rawTextIn(source) {
  const tree = parse(source, { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true }, loc: true });
  const found = [];
  walk(tree, (node) => {
    if (node.type === 'JSXText' && hasWords(node.value)) found.push({ line: node.loc.start.line, text: node.value.trim() });
    if (node.type === 'JSXAttribute' && node.name.type === 'JSXIdentifier' && READ_PROPS.test(node.name.name)) {
      const text = literalText(node.value);
      if (text !== null && hasWords(text)) found.push({ line: node.loc.start.line, text: `${node.name.name}="${text}"` });
    }
  });
  return found;
}
