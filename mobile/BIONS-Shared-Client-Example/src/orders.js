// Illustrative contract from backend guide section 11. Check deployed OpenAPI before use.
import { moneyToMinor } from './money.js'

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i
function positive(n) {
  if (!Number.isSafeInteger(n) || n <= 0) throw Error('BAD_INTEGER')
  return n
}
export function parseRouteId(s) {
  if (typeof s !== 'string' || !/^[1-9]\d*$/.test(s)) throw Error('BAD_ROUTE_ID')
  return positive(Number(s))
}

// Increment session on logout or identity change, workspace on account/run switch.
export function scopeKey(s) {
  return ['private', positive(s.userId), positive(s.session), positive(s.workspace),
    positive(s.accountId), positive(s.paperRunId)]
}
export function detailKey(s, id) {
  return [...scopeKey(s), 'order', positive(id)]
}
function signature(s) { return JSON.stringify(scopeKey(s)) }

export function orderBody(scope, draft) {
  scopeKey(scope)
  if (!['BUY', 'SELL'].includes(draft.side) ||
      draft.orderType !== 'LIMIT' || draft.timeInForce !== 'DAY') throw Error('UNSUPPORTED_ORDER')
  if (moneyToMinor(draft.limitPrice) <= 0n) throw Error('BAD_PRICE')
  return Object.freeze({
    accountId: scope.accountId, paperRunId: scope.paperRunId,
    instrumentId: positive(draft.instrumentId), side: draft.side,
    orderType: 'LIMIT', quantity: positive(draft.quantity),
    limitPrice: draft.limitPrice, timeInForce: 'DAY'
  })
}

export function createOrders({ send, currentScope, canSubmit, makeKey }) {
  function check(owner) {
    const now = currentScope()
    if (!now || signature(now) !== owner) throw Error('STALE_SCOPE')
  }

  async function detail(id, signal) {
    const scope = currentScope()
    const owner = signature(scope)
    const run = scope.paperRunId
    const value = await send({ method: 'GET', path: '/orders/' + positive(id), signal })
    check(owner)
    if (value?.orderId !== id || value.paperRunId !== run ||
        typeof value.status !== 'string' || !value.status) throw Error('INVALID_DETAIL')
    return value
  }

  function review(draft) {
    const scope = currentScope()
    const owner = signature(scope)
    const body = orderBody(scope, draft)
    let key
    let phase = 'REVIEW'
    function validReceipt(r) {
      if (r?.paperRunId !== body.paperRunId || typeof r.status !== 'string' ||
          !r.status || !Number.isSafeInteger(r.orderId) || r.orderId < 1) {
        throw Error('BAD_RECEIPT')
      }
      return r
    }
    async function confirm() {
      check(owner)
      if (phase !== 'REVIEW') throw Error('ALREADY_SUBMITTED')
      if (canSubmit(body) !== true) throw Error('REVIEW_BLOCKED')
      key = makeKey()
      if (typeof key !== 'string' || !uuid.test(key)) throw Error('INVALID_KEY')
      phase = 'SENDING'
      try {
        const result = await send({ method: 'POST', path: '/orders',
          headers: { 'Idempotency-Key': key }, body })
        check(owner)
        const receipt = validReceipt(result)
        phase = 'RECEIVED'
        return receipt
      } catch (error) {
        // The example has no live rejection schema. Treat all ambiguous replies conservatively.
        phase = 'UNCERTAIN'
        check(owner)
        throw Error('OUTCOME_UNCONFIRMED')
      }
    }
    async function reconcile() {
      check(owner)
      if (phase !== 'UNCERTAIN') throw Error('NO_UNCERTAIN_ORDER')
      phase = 'CHECKING'
      try {
        // Mock adapter returns a normalized receipt or null. Check operation name in OpenAPI.
        const receipt = await send({ method: 'GET',
          path: '/requests/' + key + '?operation=PLACE_ORDER' })
        check(owner)
        if (receipt == null) return null
        const saved = validReceipt(receipt)
        phase = 'RECEIVED'
        return saved
      } finally {
        if (phase === 'CHECKING') phase = 'UNCERTAIN'
      }
    }
    return Object.freeze({ body, confirm, reconcile, phase: () => phase })
  }
  return Object.freeze({ detail, review })
}
