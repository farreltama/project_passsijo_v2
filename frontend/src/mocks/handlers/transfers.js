import { http } from 'msw';
import { apiPath, clone, jsonResponse, parseId, readPagination, validationError } from '../http.js';
import { transfersOf } from '../transferLedger.js';
import { transferAnswer } from '../transferWrites.js';
import { resolveScope } from './scope.js';
import { tradingScopeOf } from './tradingScope.js';

/**
 * GET  /api/v1/accounts/{accountId}/transfers[?paperRunId&page&pageSize]   the transfers of a run, newest first
 * POST /api/v1/accounts/{accountId}/transfers                              a virtual top-up or withdrawal (mocks/transferWrites.js)
 * Both on an account the caller owns (handlers/tradingScope.js).
 */
export const transferHandlers = [
  http.get(apiPath('/accounts/:accountId/transfers'), ({ params, request }) => {
    const search = new URL(request.url).searchParams;
    const scope = resolveScope(params.accountId, 'params', search, tradingScopeOf(request));
    if (scope.response) return scope.response;
    const pagination = readPagination(search);
    if (pagination.details) return validationError(pagination.details);
    const rows = transfersOf(scope.run.paperRunId);
    const start = (pagination.page - 1) * pagination.pageSize;
    return jsonResponse({ data: clone(rows.slice(start, start + pagination.pageSize)), page: pagination.page, pageSize: pagination.pageSize, total: rows.length, paperRunId: scope.run.paperRunId });
  }),
  http.post(apiPath('/accounts/:accountId/transfers'), async ({ params, request }) => {
    const body = await request.json().catch(() => null);
    return transferAnswer(request.headers.get('Idempotency-Key'), parseId(params.accountId), body, tradingScopeOf(request));
  }),
];
