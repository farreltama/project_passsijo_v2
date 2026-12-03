/**
 * `npm run check:openapi` — checks that docs/openapi.yaml is valid enough to trust and that it
 * describes exactly the routes the Express app really has. Needs no database and no .env file.
 *
 * What it checks:
 * 1. The file is OpenAPI 3.1 and `info.version` equals the version in package.json.
 * 2. Every `$ref` points at something that exists.
 * 3. Every operation has at least one response, operationIds are unique, and every `{param}`
 *    in a path is declared as a path parameter.
 * 4. Routes: every `METHOD /path` in the app is in the document, and every operation in the
 *    document is a real route. (Health routes are included; the /docs routes themselves are not.)
 *
 * The app is built with the in-memory fakes used by the API tests, so nothing outside this
 * process is touched. Exit code 0 = no problems, 1 = problems found.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { buildTestApp } from '../test/helpers/buildTestApp.js';

const SPEC_PATH = fileURLToPath(new URL('../docs/openapi.yaml', import.meta.url));
const PACKAGE_PATH = fileURLToPath(new URL('../package.json', import.meta.url));
const HTTP_METHODS = ['get', 'put', 'post', 'delete', 'patch', 'head', 'options'];

/** Follows a local reference like "#/components/parameters/AccountId". Returns undefined when missing. */
function resolveRef(spec, ref) {
  if (!ref.startsWith('#/')) return undefined;
  return ref
    .slice(2)
    .split('/')
    .map((part) => part.replaceAll('~1', '/').replaceAll('~0', '~'))
    .reduce((node, key) => (node && typeof node === 'object' ? node[key] : undefined), spec);
}

/** Every `$ref` string anywhere in the document, with where it was found. */
function collectRefs(node, where = '#', found = []) {
  if (Array.isArray(node)) node.forEach((item, i) => collectRefs(item, `${where}/${i}`, found));
  else if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) {
      if (key === '$ref' && typeof value === 'string') found.push({ ref: value, where });
      else collectRefs(value, `${where}/${key}`, found);
    }
  }
  return found;
}

/**
 * Lists "METHOD /path" for every route of an Express 5 app by walking its router stack.
 * Nested routers are followed; `:name` becomes `{name}` so it matches OpenAPI paths.
 */
function listAppRoutes(app) {
  const routes = new Set();
  const walk = (stack, prefix) => {
    for (const layer of stack) {
      const path = typeof layer.rawPath === 'string' ? layer.rawPath : '';
      if (layer.route) {
        const full = `${prefix}${layer.route.path}`.replace(/:(\w+)/g, '{$1}');
        for (const method of Object.keys(layer.route.methods)) routes.add(`${method.toUpperCase()} ${full}`);
      } else if (layer.handle?.stack) {
        walk(layer.handle.stack, path === '/' ? prefix : `${prefix}${path}`);
      }
    }
  };
  walk(app.router.stack, '');
  return [...routes].filter((route) => !route.split(' ')[1].startsWith('/docs')).sort();
}

function checkSpec(spec, packageVersion) {
  const problems = [];
  if (!String(spec.openapi ?? '').startsWith('3.1')) problems.push(`openapi is "${spec.openapi}", expected 3.1.x`);
  if (spec.info?.version !== packageVersion) problems.push(`info.version is "${spec.info?.version}" but package.json says "${packageVersion}"`);

  for (const { ref, where } of collectRefs(spec)) {
    if (resolveRef(spec, ref) === undefined) problems.push(`broken $ref ${ref} at ${where}`);
  }

  const operationIds = new Map();
  const operations = [];
  for (const [path, item] of Object.entries(spec.paths ?? {})) {
    const pathParams = (item.parameters ?? []).map((p) => (p.$ref ? resolveRef(spec, p.$ref) : p));
    for (const method of HTTP_METHODS) {
      const op = item[method];
      if (!op) continue;
      const name = `${method.toUpperCase()} ${path}`;
      operations.push(name);
      if (!op.responses || Object.keys(op.responses).length === 0) problems.push(`${name} has no responses`);
      if (op.operationId) {
        if (operationIds.has(op.operationId)) problems.push(`operationId "${op.operationId}" is used by ${operationIds.get(op.operationId)} and ${name}`);
        operationIds.set(op.operationId, name);
      }
      const declared = [...pathParams, ...(op.parameters ?? []).map((p) => (p.$ref ? resolveRef(spec, p.$ref) : p))]
        .filter((p) => p?.in === 'path')
        .map((p) => p.name);
      for (const [, param] of path.matchAll(/\{(\w+)\}/g)) {
        if (!declared.includes(param)) problems.push(`${name}: path parameter {${param}} is not declared`);
      }
    }
  }
  return { problems, operations };
}

async function main() {
  const spec = YAML.parse(readFileSync(SPEC_PATH, 'utf8'));
  const { version } = JSON.parse(readFileSync(PACKAGE_PATH, 'utf8'));
  const { problems, operations } = checkSpec(spec, version);

  const { app } = await buildTestApp();
  const appRoutes = listAppRoutes(app);
  const documented = new Set(operations);
  for (const route of appRoutes) if (!documented.has(route)) problems.push(`route ${route} is missing from openapi.yaml`);
  for (const op of operations) if (!appRoutes.includes(op)) problems.push(`openapi.yaml documents ${op}, but the app has no such route`);

  console.log(`openapi.yaml: ${operations.length} operations; app: ${appRoutes.length} routes.`);
  if (problems.length === 0) {
    console.log('OpenAPI check passed.');
    return;
  }
  for (const problem of problems) console.log(`FAIL ${problem}`);
  console.log(`OpenAPI check FAILED: ${problems.length} problem(s).`);
  process.exitCode = 1;
}

main().catch((error) => {
  console.error(`OpenAPI check failed: ${error.message}`);
  process.exitCode = 1;
});
