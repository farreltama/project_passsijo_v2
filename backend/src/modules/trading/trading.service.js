/**
 * Placing, viewing and cancelling orders (developer guide 9.4 and 9.5).
 *
 * Placing an order is ONE transaction:
 *  1. Check ORDER_SUBMISSION is not paused, lock the run and cash account (lock order steps 1-2).
 *  2. Check the instrument: exists, active, not suspended, has a rule in force.
 *  3. Check the order against that rule: lot multiple, price step, daily price limits, maximum value.
 *  4. Choose its session: today (PENDING_ACK) or a later trading day (QUEUED).
 *  5. BUY: hold value + estimated fees from buying power. SELL: lock the position (step 3) and hold
 *     settled shares. Not enough -> 409.
 *  6. Write the order, its first events, the reservation and an outbox event, plus the request
 *     receipt (see idempotency.service.js). All or nothing.
 * The worker (slice B2) acknowledges, matches, expires and settles orders later.
 *
 * Cancelling is also one transaction. In this simulation there is no outside exchange to ask, so
 * the open part of the order is canceled at once and its reservation released. A cancel that comes
 * after the order already finished is refused (409) and recorded as a CANCEL_REJECTED event.
 */
import { badRequest, conflict, notFound, serviceUnavailable } from '../../shared/errors.js';
import { minorToMoney, moneyToMinor, positiveMoneyToMinor } from '../../shared/money.js';
import { toOffset } from '../../shared/pagination.js';
import { jakartaDate, toDbTimestamp } from '../../shared/time.js';
import { computeCashView } from '../ledger/ledger.rules.js';
import { findOwnedRun, lockActiveRun } from '../accounts/runContext.js';
import {
  FINAL_ORDER_STATES,
  OPEN_ORDER_STATES,
  buyReservation,
  chooseTargetSession,
  feeBreakdown,
  isOnPriceStep,
  maxBuyQuantity,
  priceLimits,
  sumMinor,
  tickFor,
} from './trading.rules.js';
import { settlementDueAt } from '../simulator/simulator.rules.js';

/** The fee schedule used for new orders (BNS_FEE_SCHEDULE.NAME); its newest version in force applies. */
export const FEE_SCHEDULE_NAME = 'SIM-FEE';

/** A "fix your input" error that points at one body field. */
const ruleViolation = (field, issue, message, extra = {}) =>
  badRequest('VALIDATION_FAILED', 'Please check the highlighted fields.', [{ location: 'body', field, issue, message, ...extra }]);

export function createTradingService({
  db,
  repository,
  accountsRepository,
  ledgerRepository,
  marketRepository,
  outboxRepository,
  serviceControls,
  idempotency,
  clock,
  marketConfig,
}) {
  /** Checks the instrument and the order against the rule in force. Returns what the order needs. */
  async function checkInstrumentAndPrice(connection, { instrumentId, quantity, limitPriceMinor, nowText }) {
    const instrument = await repository.findInstrumentForOrder(connection, { instrumentId, now: nowText });
    if (!instrument) throw notFound('INSTRUMENT_NOT_FOUND', 'Instrument not found.');
    if (instrument.isSuspended) throw conflict('INSTRUMENT_SUSPENDED', `${instrument.symbol} cannot be traded right now.`);
    if (!instrument.rule) throw serviceUnavailable('TRADING_RULES_MISSING', `Trading rules for ${instrument.symbol} are not available.`);

    const { rule } = instrument;
    if (quantity % rule.lotSize !== 0) {
      throw ruleViolation('quantity', 'INVALID_LOT_MULTIPLE', `Quantity must be a multiple of ${rule.lotSize} shares (1 lot).`, { lotSize: rule.lotSize });
    }
    if (!isOnPriceStep(limitPriceMinor, rule.stepRules)) {
      const tick = minorToMoney(tickFor(limitPriceMinor, rule.stepRules));
      throw ruleViolation('limitPrice', 'INVALID_PRICE_STEP', `At this price level the price must move in steps of ${tick}.`, { priceStep: tick });
    }
    return instrument;
  }

  return {
    /** POST /orders. Idempotent: the Idempotency-Key is also stored as the order's client_order_key. */
    async placeOrder({ userId, idempotencyKey, order }) {
      const { accountId, paperRunId, instrumentId, side, quantity } = order;
      const limitPriceMinor = positiveMoneyToMinor(order.limitPrice);

      return idempotency.run({
        userId,
        operation: 'PLACE_ORDER',
        idempotencyKey,
        request: { route: 'POST /orders', accountId, paperRunId, body: order },

        work: async (connection) => {
          await serviceControls.assertEnabled(connection, 'ORDER_SUBMISSION');
          const run = await lockActiveRun(connection, accountsRepository, { userId, accountId, paperRunId });
          const now = clock.now();
          const nowText = toDbTimestamp(now);

          const instrument = await checkInstrumentAndPrice(connection, { instrumentId, quantity, limitPriceMinor, nowText });

          // Which session does the order belong to?
          const today = jakartaDate(now);
          const todaySession = await marketRepository.findSession(connection, { venueId: instrument.venueId, sessionDate: today });
          const todayPhases = todaySession ? await marketRepository.listPhases(connection, todaySession.sessionId) : [];
          const next = await repository.findNextTradingSession(connection, { venueId: instrument.venueId, afterDate: today });
          const target = chooseTargetSession({ now, today: todaySession, todayPhases, next });
          if (!target) throw serviceUnavailable('CALENDAR_NOT_AVAILABLE', 'The trading calendar has no upcoming trading day.');
          // A fill on that day must have a known T+2 date. No date is ever guessed (TRADE-13).
          const due = await marketRepository.findDueSession(connection, {
            venueId: instrument.venueId,
            tradeDate: target.session.sessionDate,
            settlementDays: instrument.rule.settlementDays,
          });
          if (!due) {
            throw serviceUnavailable('SETTLEMENT_CALENDAR_MISSING', 'The trading calendar does not include the settlement day for this order yet.');
          }

          // Daily price limits around the reference price of that session.
          const reference = await repository.findReferencePrice(connection, {
            instrumentId,
            sessionId: target.session.sessionId,
            datasetId: marketConfig.datasetId,
          });
          if (!reference) throw serviceUnavailable('MARKET_DATA_UNAVAILABLE', `No reference price is available for ${instrument.symbol} yet.`);
          const limits = priceLimits({
            referenceMinor: reference.priceMinor,
            method: instrument.rule.limitMethod,
            parameters: instrument.rule.limitParameters,
            stepRules: instrument.rule.stepRules,
          });
          if (limitPriceMinor < limits.lowerMinor || limitPriceMinor > limits.upperMinor) {
            throw ruleViolation('limitPrice', 'PRICE_OUTSIDE_LIMIT', 'The price is outside today\'s allowed range.', {
              lowerLimit: minorToMoney(limits.lowerMinor),
              upperLimit: minorToMoney(limits.upperMinor),
              referencePrice: minorToMoney(reference.priceMinor),
            });
          }

          const feeSchedule = await repository.findCurrentFeeSchedule(connection, { name: FEE_SCHEDULE_NAME, now: nowText });
          if (!feeSchedule) throw serviceUnavailable('FEE_SCHEDULE_MISSING', 'The fee schedule is not available.');

          // Value check (also protects the NUMBER(15,2) columns from overflow).
          const value = buyReservation({ quantity, limitPriceMinor, buyRates: feeSchedule.rules.buy });
          if (value.grossMinor > run.policy.maxOrderValueMinor) {
            throw ruleViolation('quantity', 'ORDER_VALUE_TOO_LARGE', `One order may be worth at most ${minorToMoney(run.policy.maxOrderValueMinor)}.`);
          }

          // Hold cash (BUY) or shares (SELL) while the run is locked.
          let reservation;
          if (side === 'BUY') {
            const cash = computeCashView(await ledgerRepository.readCashParts(connection, run));
            if (value.reservedMinor > cash.buyingPower) {
              throw conflict('INSUFFICIENT_BUYING_POWER', 'The available virtual cash is not enough for this order.', {
                required: minorToMoney(value.reservedMinor),
                available: minorToMoney(cash.buyingPower),
              });
            }
            reservation = { cashAccountId: run.cashAccountId, reservedMinor: value.reservedMinor };
          } else {
            const position = await repository.lockPosition(connection, { paperRunId: run.paperRunId, instrumentId });
            const held = position ? await repository.sumActiveSellReservations(connection, position.positionId) : 0;
            const sellable = position ? position.settledQuantity - held : 0;
            if (quantity > sellable) {
              throw conflict('INSUFFICIENT_SHARES', 'You do not have enough settled shares to sell.', { required: quantity, available: Math.max(sellable, 0) });
            }
            reservation = { positionId: position.positionId, reservedQuantity: quantity };
          }

          const orderId = await repository.insertOrder(connection, {
            accountId,
            paperRunId: run.paperRunId,
            instrumentId,
            instrumentRuleId: instrument.rule.instrumentRuleId,
            feeScheduleId: feeSchedule.feeScheduleId,
            clientOrderKey: idempotencyKey,
            side,
            quantity,
            limitPriceMinor,
            status: target.status,
            submittedAt: nowText,
            sessionId: target.session.sessionId,
            expiresAt: target.session.closesAt,
          });
          await repository.addOrderEvent(connection, {
            orderId,
            eventKey: 'submitted',
            eventType: 'SUBMITTED',
            occurredAt: nowText,
            payload: { estimatedFees: side === 'BUY' ? minorToMoney(value.reservedMinor - value.grossMinor) : null, referenceSource: reference.source },
          });
          if (target.status === 'QUEUED') {
            await repository.addOrderEvent(connection, {
              orderId,
              eventKey: 'queued',
              eventType: 'QUEUED',
              occurredAt: nowText,
              reasonCode: 'OUTSIDE_TRADING_HOURS',
              payload: { sessionDate: target.session.sessionDate },
            });
          }
          await repository.insertReservation(connection, { orderId, ...reservation });
          await outboxRepository.addEvent(connection, {
            aggregateType: 'trade_order',
            aggregateKey: orderId,
            eventType: 'order.submitted',
            dedupeKey: `order.submitted:${orderId}`,
            payload: { orderId, accountId, paperRunId: run.paperRunId, status: target.status },
            availableAt: nowText,
          });

          return {
            httpStatus: 201,
            resourceType: 'trade_order',
            resourceKey: String(orderId),
            accountId,
            paperRunId: run.paperRunId,
            body: {
              orderId,
              accountId,
              paperRunId: run.paperRunId,
              instrumentId,
              symbol: instrument.symbol,
              side,
              orderType: 'LIMIT',
              quantity,
              limitPrice: minorToMoney(limitPriceMinor),
              timeInForce: 'DAY',
              status: target.status,
              sessionDate: target.session.sessionDate,
              expiresAt: target.session.closesAt,
              reservedCash: side === 'BUY' ? minorToMoney(value.reservedMinor) : '0.00',
              reservedQuantity: side === 'SELL' ? quantity : 0,
              estimatedFees: side === 'BUY' ? minorToMoney(value.reservedMinor - value.grossMinor) : null,
              createdAt: nowText,
              version: 1,
            },
          };
        },
      });
    },

    /**
     * POST /orders/preview: the same checks and numbers as placing the order, without writing
     * anything, locking anything or needing an Idempotency-Key. Rule problems the customer can fix
     * (lot, price step, price limits, value, cash, shares, paused service) come back
     * as `issues` with the same codes POST /orders would use, so the app can show them next to the
     * estimate. Things the customer cannot fix (unknown ids, a suspended stock, a closed run, missing
     * calendar, market data or fee schedule) are errors, as in POST /orders. The estimate is not a promise: prices,
     * cash and rules can change before the order is placed.
     */
    async previewOrder({ userId, order }) {
      const { accountId, paperRunId, instrumentId, side, quantity } = order;
      const limitPriceMinor = positiveMoneyToMinor(order.limitPrice);

      return db.withReadOnlySnapshot(async (connection) => {
        const run = await findOwnedRun(connection, accountsRepository, { userId, accountId, paperRunId });
        if (run.runStatus !== 'ACTIVE') throw conflict('PAPER_RUN_CLOSED', 'This simulation run has ended. Refresh to use the current run.');
        if (run.accountStatus !== 'ACTIVE') throw conflict('ACCOUNT_NOT_ACTIVE', 'This account cannot be used for new actions right now.');
        const now = clock.now();
        const nowText = toDbTimestamp(now);
        const issues = [];
        const issue = (field, code, message, extra = {}) => issues.push({ field, issue: code, message, ...extra });

        if (!(await serviceControls.isEnabled(connection, 'ORDER_SUBMISSION'))) {
          issue(null, 'SERVICE_PAUSED', 'Placing orders is paused for maintenance. Please try again later.');
        }
        const instrument = await repository.findInstrumentForOrder(connection, { instrumentId, now: nowText });
        if (!instrument) throw notFound('INSTRUMENT_NOT_FOUND', 'Instrument not found.');
        if (!instrument.rule) throw serviceUnavailable('TRADING_RULES_MISSING', `Trading rules for ${instrument.symbol} are not available.`);
        if (instrument.isSuspended) throw conflict('INSTRUMENT_SUSPENDED', `${instrument.symbol} cannot be traded right now.`);
        const { rule } = instrument;
        if (quantity % rule.lotSize !== 0) {
          issue('quantity', 'INVALID_LOT_MULTIPLE', `Quantity must be a multiple of ${rule.lotSize} shares (1 lot).`, { lotSize: rule.lotSize });
        }
        const priceStep = minorToMoney(tickFor(limitPriceMinor, rule.stepRules));
        if (!isOnPriceStep(limitPriceMinor, rule.stepRules)) {
          issue('limitPrice', 'INVALID_PRICE_STEP', `At this price level the price must move in steps of ${priceStep}.`, { priceStep });
        }

        // Session, settlement day and price limits exactly as POST /orders chooses them.
        const today = jakartaDate(now);
        const todaySession = await marketRepository.findSession(connection, { venueId: instrument.venueId, sessionDate: today });
        const todayPhases = todaySession ? await marketRepository.listPhases(connection, todaySession.sessionId) : [];
        const next = await repository.findNextTradingSession(connection, { venueId: instrument.venueId, afterDate: today });
        const target = chooseTargetSession({ now, today: todaySession, todayPhases, next });
        if (!target) throw serviceUnavailable('CALENDAR_NOT_AVAILABLE', 'The trading calendar has no upcoming trading day.');
        const due = await marketRepository.findDueSession(connection, {
          venueId: instrument.venueId,
          tradeDate: target.session.sessionDate,
          settlementDays: rule.settlementDays,
        });
        if (!due) throw serviceUnavailable('SETTLEMENT_CALENDAR_MISSING', 'The trading calendar does not include the settlement day for this order yet.');
        const reference = await repository.findReferencePrice(connection, {
          instrumentId,
          sessionId: target.session.sessionId,
          datasetId: marketConfig.datasetId,
        });
        if (!reference) throw serviceUnavailable('MARKET_DATA_UNAVAILABLE', `No reference price is available for ${instrument.symbol} yet.`);
        const limits = priceLimits({ referenceMinor: reference.priceMinor, method: rule.limitMethod, parameters: rule.limitParameters, stepRules: rule.stepRules });
        const limitFacts = {
          lowerLimit: minorToMoney(limits.lowerMinor),
          upperLimit: minorToMoney(limits.upperMinor),
          referencePrice: minorToMoney(reference.priceMinor),
        };
        if (limitPriceMinor < limits.lowerMinor || limitPriceMinor > limits.upperMinor) {
          issue('limitPrice', 'PRICE_OUTSIDE_LIMIT', 'The price is outside today\'s allowed range.', limitFacts);
        }

        const feeSchedule = await repository.findCurrentFeeSchedule(connection, { name: FEE_SCHEDULE_NAME, now: nowText });
        if (!feeSchedule) throw serviceUnavailable('FEE_SCHEDULE_MISSING', 'The fee schedule is not available.');
        const grossMinor = BigInt(quantity) * limitPriceMinor;
        const fees = feeBreakdown(grossMinor, side === 'BUY' ? feeSchedule.rules.buy : feeSchedule.rules.sell);
        const feeTotalMinor = sumMinor(fees);
        if (grossMinor > run.policy.maxOrderValueMinor) {
          issue('quantity', 'ORDER_VALUE_TOO_LARGE', `One order may be worth at most ${minorToMoney(run.policy.maxOrderValueMinor)}.`);
        }

        const sideFacts = {};
        if (side === 'BUY') {
          const cash = computeCashView(await ledgerRepository.readCashParts(connection, run));
          const reservedMinor = grossMinor + feeTotalMinor;
          if (reservedMinor > cash.buyingPower) {
            issue('quantity', 'INSUFFICIENT_BUYING_POWER', 'The available virtual cash is not enough for this order.', {
              required: minorToMoney(reservedMinor),
              available: minorToMoney(cash.buyingPower),
            });
          }
          Object.assign(sideFacts, {
            reservedCash: minorToMoney(reservedMinor),
            reservedQuantity: 0,
            buyingPower: minorToMoney(cash.buyingPower),
            buyingPowerAfter: minorToMoney(cash.buyingPower - reservedMinor),
            maxQuantity: maxBuyQuantity({
              buyingPowerMinor: cash.buyingPower,
              limitPriceMinor,
              lotSize: rule.lotSize,
              buyRates: feeSchedule.rules.buy,
              maxOrderValueMinor: run.policy.maxOrderValueMinor,
            }),
          });
        } else {
          const position = await repository.findPosition(connection, { paperRunId: run.paperRunId, instrumentId });
          const held = position ? await repository.sumActiveSellReservations(connection, position.positionId) : 0;
          const sellable = position ? Math.max(position.settledQuantity - held, 0) : 0;
          if (quantity > sellable) {
            issue('quantity', 'INSUFFICIENT_SHARES', 'You do not have enough settled shares to sell.', { required: quantity, available: sellable });
          }
          Object.assign(sideFacts, {
            reservedCash: '0.00',
            reservedQuantity: quantity,
            sellableQuantity: sellable,
            sellableAfter: Math.max(sellable - quantity, 0),
            maxQuantity: sellable - (sellable % rule.lotSize),
            estimatedNetProceeds: minorToMoney(grossMinor - feeTotalMinor),
          });
        }

        return {
          accountId: run.accountId,
          paperRunId: run.paperRunId,
          instrumentId,
          symbol: instrument.symbol,
          side,
          orderType: 'LIMIT',
          quantity,
          limitPrice: minorToMoney(limitPriceMinor),
          timeInForce: 'DAY',
          canPlace: issues.length === 0,
          issues,
          grossValue: minorToMoney(grossMinor),
          estimatedFees: fees.map((fee) => ({ code: fee.code, amount: minorToMoney(fee.amountMinor), rate: fee.rate, limit: fee.limit })),
          estimatedFeeTotal: minorToMoney(feeTotalMinor),
          ...sideFacts,
          lotSize: rule.lotSize,
          priceStep,
          ...limitFacts,
          status: target.status,
          sessionDate: target.session.sessionDate,
          expiresAt: target.session.closesAt,
          settlementDueAt: toDbTimestamp(settlementDueAt({ sessionDate: due.sessionDate, settlementLocalMinute: run.policy.settlementLocalMinute })),
          feeScheduleVersion: feeSchedule.version,
          asOf: nowText,
        };
      });
    },

    /** POST /orders/{id}/cancel. Idempotent. */
    async cancelOrder({ userId, orderId, idempotencyKey, expectedVersion }) {
      return idempotency.run({
        userId,
        operation: 'CANCEL_ORDER',
        idempotencyKey,
        request: { route: 'POST /orders/{orderId}/cancel', orderId, body: { expectedVersion } },

        work: async (connection) => {
          const order = await repository.findOrderForUser(connection, { orderId, userId });
          if (!order) throw notFound('ORDER_NOT_FOUND', 'Order not found.');

          // Same lock order as placing: run -> cash account -> position -> order -> reservation.
          // A cancel is allowed even when the account is restricted, so we lock without the status checks.
          await accountsRepository.lockRunContext(connection, { userId, accountId: order.accountId, paperRunId: order.paperRunId });
          if (order.side === 'SELL') await repository.lockPosition(connection, { paperRunId: order.paperRunId, instrumentId: order.instrumentId });
          const locked = await repository.lockOrder(connection, orderId);

          if (expectedVersion !== undefined && locked.version !== expectedVersion) {
            throw conflict('VERSION_CONFLICT', 'The order changed in the meantime. Refresh and try again.', { currentVersion: locked.version });
          }
          if (locked.status === 'UNKNOWN') {
            throw conflict('ORDER_STATUS_UNCERTAIN', 'We are still confirming this order. Please wait before cancelling.');
          }
          if (FINAL_ORDER_STATES.includes(locked.status) || !OPEN_ORDER_STATES.includes(locked.status)) {
            throw conflict('ORDER_NOT_CANCELABLE', `The order is already ${locked.status} and cannot be canceled.`, { status: locked.status });
          }

          const nowText = toDbTimestamp(clock.now());
          if (!(await repository.markOrderCanceled(connection, { orderId, expectedVersion: locked.version, now: nowText }))) {
            throw conflict('VERSION_CONFLICT', 'The order changed in the meantime. Refresh and try again.');
          }
          await repository.addOrderEvent(connection, { orderId, eventKey: `cancel-requested:${idempotencyKey}`, eventType: 'CANCEL_REQUESTED', occurredAt: nowText, payload: {} });
          await repository.addOrderEvent(connection, {
            orderId,
            eventKey: `cancel-confirmed:${idempotencyKey}`,
            eventType: 'CANCEL_CONFIRMED',
            occurredAt: nowText,
            reasonCode: 'CUSTOMER_CANCEL',
            payload: { filledQuantity: order.filledQuantity },
          });
          // Only the open remainder is released; filled parts keep their payables/receivables.
          await repository.releaseReservation(connection, orderId);
          await outboxRepository.addEvent(connection, {
            aggregateType: 'trade_order',
            aggregateKey: orderId,
            eventType: 'order.canceled',
            dedupeKey: `order.canceled:${orderId}`,
            payload: { orderId, accountId: order.accountId, paperRunId: order.paperRunId },
            availableAt: nowText,
          });

          const updated = await repository.findOrderForUser(connection, { orderId, userId });
          return {
            httpStatus: 200,
            resourceType: 'trade_order',
            resourceKey: String(orderId),
            accountId: order.accountId,
            paperRunId: order.paperRunId,
            body: updated,
          };
        },

        // A refused cancel of a finished order is kept in the order's history (guide 9.5).
        onReject: async (connection, error) => {
          if (error.code !== 'ORDER_NOT_CANCELABLE') return;
          const locked = await repository.lockOrder(connection, orderId);
          if (!locked) return;
          await repository.addOrderEvent(connection, {
            orderId,
            eventKey: `cancel-rejected:${idempotencyKey}`,
            eventType: 'CANCEL_REJECTED',
            occurredAt: toDbTimestamp(clock.now()),
            reasonCode: locked.status === 'FILLED' ? 'ALREADY_FILLED' : 'ALREADY_FINAL',
            payload: { status: locked.status },
          });
        },
      });
    },

    /**
     * GET /orders?accountId=&paperRunId=&status=
     * The count and the page are read in one snapshot, so `total` always matches the pages.
     * Two queries per page, whatever the page size (filled quantity is summed inside the list query).
     */
    async listOrders({ userId, accountId, paperRunId, status, page }) {
      return db.withReadOnlySnapshot(async (connection) => {
        const run = await findOwnedRun(connection, accountsRepository, { userId, accountId, paperRunId });
        const filter = { accountId, paperRunId: run.paperRunId, status };
        const total = await repository.countOrders(connection, filter);
        const data = await repository.listOrders(connection, { ...filter, ...toOffset(page) });
        return { data, total, paperRunId: run.paperRunId };
      });
    },

    /** GET /orders/{id}: the order with its history, reservation and fills. */
    async getOrder({ userId, orderId }) {
      return db.withConnection(async (connection) => {
        const order = await repository.findOrderForUser(connection, { orderId, userId });
        if (!order) throw notFound('ORDER_NOT_FOUND', 'Order not found.');
        const [events, reservation, fills, charges] = [
          await repository.listOrderEvents(connection, orderId),
          await repository.findReservation(connection, orderId),
          await repository.listFills(connection, orderId),
          await repository.listFillCharges(connection, orderId),
        ];
        // Value and fees come from the saved fills and fee lines (DOC-01), never from today's schedule.
        let filledValueMinor = 0n;
        let feeTotalMinor = 0n;
        const detailedFills = fills.map((fill) => {
          const valueMinor = BigInt(fill.quantity) * moneyToMinor(fill.price);
          const own = charges.filter((charge) => charge.fillId === fill.fillId);
          const fillFeesMinor = own.reduce((total, charge) => total + moneyToMinor(charge.amount), 0n);
          filledValueMinor += valueMinor;
          feeTotalMinor += fillFeesMinor;
          return {
            ...fill,
            value: minorToMoney(valueMinor),
            charges: own.map(({ code, amount }) => ({ code, amount })),
            feeTotal: minorToMoney(fillFeesMinor),
          };
        });
        return {
          ...order,
          filledValue: minorToMoney(filledValueMinor),
          feeTotal: minorToMoney(feeTotalMinor),
          reservation: reservation && { status: reservation.status, reservedCash: reservation.reservedCash, reservedQuantity: reservation.reservedQuantity },
          fills: detailedFills,
          events,
        };
      });
    },
  };
}
