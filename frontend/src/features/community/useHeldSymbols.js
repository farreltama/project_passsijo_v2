import { useMemo } from 'react';
import { readRequestContext, useRequestContext } from '../../hooks/requestContext.js';
import { useReadResource } from '../../hooks/useReadResource.js';
import { getDashboardApi } from '../../services/readTransport.js';
import { useWorkspaceAccount } from '../market/useWorkspaceAccount.js';

const LOADING = Object.freeze({ status: 'loading', symbols: Object.freeze([]) });
const UNKNOWN = Object.freeze({ status: 'unknown', symbols: Object.freeze([]) });
const NOTHING = Object.freeze({ status: 'ready', symbols: Object.freeze([]) });

/**
 * The stock codes the customer holds in the current simulation run (GET /accounts/{id}/positions?paperRunId), for the community forms: a post or a reply about a stock
 * that is held starts with "affiliated: yes" (affiliation.js). Read like the Beranda reads it (services/dashboardApi.js). Keyed by the request context, so a code of another account, run or session is never used.
 *
 * @returns {{ status: 'loading' | 'ready' | 'unknown', symbols: readonly string[] }} `unknown`: the holdings could not be read, the writer chooses alone.
 *   No account or no run is `ready` with nothing held.
 */
export function useHeldSymbols() {
  const workspace = useWorkspaceAccount();
  const { accountId, runId, ready, accountsStatus } = workspace;
  const requestContext = useRequestContext();
  const positions = useReadResource(({ signal }) => getDashboardApi().listPositions({ accountId, paperRunId: runId, signal }), {
    key: 'community:held',
    enabled: ready,
    context: requestContext,
    getContext: readRequestContext,
  });
  return useMemo(() => {
    if (!ready) return accountsStatus === 'loading' ? LOADING : accountsStatus === 'error' ? UNKNOWN : NOTHING;
    if (!positions.hasLoaded) return positions.error ? UNKNOWN : LOADING;
    return { status: 'ready', symbols: positions.data.filter((position) => position.totalQuantity > 0).map((position) => position.symbol) };
  }, [ready, accountsStatus, positions.hasLoaded, positions.error, positions.data]);
}
