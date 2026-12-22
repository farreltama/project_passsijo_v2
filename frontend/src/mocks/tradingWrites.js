import { resetCancelledOrders } from './cancelledOrders.js';
import { resetOrderCancellation } from './orderCancellation.js';
import { resetOrderPlacement } from './orderPlacement.js';
import { resetRunReset } from './runReset.js';
import { resetRunState } from './runState.js';
import { resetTransferLedger } from './transferLedger.js';
import { resetTransferWrites } from './transferWrites.js';

/** Forgets every trading write made against the mock API in this page: placed orders, cancelled orders, new simulation runs, virtual transfers and their stored outcomes (tests and the developer controls). */
export function resetTradingWrites() {
  resetOrderPlacement();
  resetOrderCancellation();
  resetCancelledOrders();
  resetRunReset();
  resetRunState();
  resetTransferWrites();
  resetTransferLedger();
}
