import { useMemo } from 'react';
import { readRequestContext, useRequestContext } from '../../hooks/requestContext.js';
import { useReadResource } from '../../hooks/useReadResource.js';
import { useLanguage } from '../../i18n/index.js';
import { getPortfolioApi, getTransferReadApi } from '../../services/readTransport.js';
import { buildHero, describeSectionError } from '../dashboard/dashboardModel.js';
import { useWorkspaceAccount } from '../market/useWorkspaceAccount.js';
import { describeTransfer } from './fundingModel.js';

/** Rows of one page of the history (the contract allows 1..100). */
export const TRANSFERS_PAGE_SIZE = 10;

/**
 * The data of "Dana virtual", all GET through the read transport:
 *
 *   GET /accounts                                           the account and its active run (the workspace store)
 *   GET /accounts/{id}/cash?paperRunId                      available cash, buying power, withdrawable cash
 *   GET /accounts/{id}/transfers?paperRunId&page&pageSize   ONE page of the run's top-ups and withdrawals, newest first
 *
 * Both reads are keyed by the request context (session, workspace, account, run), so a balance or a history of another account or run is never shown. No account or run: no request.
 * `reload` asks both again (after a transfer, and to check an uncertain one).
 *
 * @param {{ page: number }} options
 */
export function useFundingPage({ page }) {
  const language = useLanguage();
  const requestContext = useRequestContext();
  const workspace = useWorkspaceAccount();
  const { accountId, runId } = workspace;
  const enabled = accountId !== null && runId !== null;

  const cash = useReadResource(({ signal }) => getPortfolioApi().getCash({ accountId, paperRunId: runId, signal }), { key: `funding:cash:${accountId}:${runId}`, enabled, context: requestContext, getContext: readRequestContext });
  const history = useReadResource(
    ({ signal }) => getTransferReadApi().listTransfers({ accountId, paperRunId: runId, page, pageSize: TRANSFERS_PAGE_SIZE, signal }),
    { key: `funding:transfers:${accountId}:${runId}:${page}`, enabled, context: requestContext, getContext: readRequestContext },
  );

  return useMemo(() => {
    const hero = workspace.account ? buildHero(workspace.account, workspace.run, language) : null;
    const noRun = workspace.accountsStatus === 'ready' && workspace.account !== null && workspace.account.activeRun === null;
    const shell = (read, retry) => {
      if (!enabled) {
        if (workspace.accountsStatus === 'error') return { status: 'error', data: null, error: new Error('accounts'), retry: workspace.retryAccounts };
        if (noRun || (workspace.accountsStatus === 'ready' && accountId === null)) return { status: 'empty', data: null };
        return { status: 'loading', data: null };
      }
      if (read.error && !read.hasLoaded) return { status: 'error', data: null, error: read.error, retry, retrying: read.isLoading };
      if (!read.hasLoaded) return { status: 'loading', data: null };
      return { status: 'ready', data: read.data, stale: read.isStale, error: read.error, retry };
    };

    const balance = shell(cash, cash.refresh);
    let list = shell(history, history.refresh);
    if (list.status === 'ready') {
      const { transfers, pageSize, total } = list.data;
      const rows = transfers.map((row) => describeTransfer(row, language));
      list = { ...list, status: total === 0 ? 'empty' : 'ready', data: { rows, page, pageCount: Math.max(1, Math.ceil(total / pageSize)), total } };
    }
    for (const section of [balance, list]) if (section.error) section.errorMessage = describeSectionError(section.error, language);

    const reload = () => Promise.all([cash.refresh(), history.refresh()]);
    // A transfer goes to the ACTIVE run only: an archived run on screen (or none) offers no form.
    const run = workspace.run;
    const canMove = enabled && !noRun && (run?.status === undefined || run?.status === 'ACTIVE');
    return { hero, balance, list, reload, noRun, canMove, target: enabled ? { accountId, paperRunId: runId } : null };
  }, [cash, history, enabled, workspace, language, page, accountId, runId]);
}
