// Node-only memory fixture. A single simulated venue, two independently constructed clients.
import { randomUUID } from 'node:crypto'
import { createOrders } from '../src/index.js'
export const scope = { userId: 7, session: 1, workspace: 1, accountId: 501, paperRunId: 901 }
export const draft = { instrumentId: 101, side: 'BUY', orderType: 'LIMIT',
  quantity: 1000, limitPrice: '5000.00', timeInForce: 'DAY' }

export function venue({ loseFirstReply = false } = {}) {
  const receipts = new Map()
  const orders = new Map()
  let posts = 0
  function transport(userId) {
    return async ({ method, path, headers, body }) => {
      if (method === 'POST' && path === '/orders') {
        posts++
        if (userId !== 7 || body.accountId !== 501 || body.paperRunId !== 901) throw Error('FORBIDDEN')
        const id = userId + '/' + headers['Idempotency-Key']
        const original = receipts.get(id)
        if (original) {
          if (original.request !== JSON.stringify(body)) throw Error('CONFLICT')
          return { ...original.receipt }
        }
        const orderId = 1001 + orders.size
        const receipt = { orderId, paperRunId: body.paperRunId, status: 'PENDING_ACK', version: 1 }
        receipts.set(id, { request: JSON.stringify(body), receipt })
        orders.set(orderId, { userId, data: { ...receipt } })
        if (loseFirstReply) { loseFirstReply = false; throw Error('LINK_LOST') }
        return { ...receipt }
      }
      const match = /^\/requests\/([0-9a-f-]+)\?operation=PLACE_ORDER$/i.exec(path)
      if (method === 'GET' && match) {
        const saved = receipts.get(userId + '/' + match[1])
        return saved ? { ...saved.receipt } : null
      }
      const read = /^\/orders\/(\d+)$/.exec(path)
      const item = read && orders.get(Number(read[1]))
      if (method !== 'GET' || !item || item.userId !== userId) throw Error('NOT_FOUND')
      return { ...item.data }
    }
  }
  function client(overrides = {}) {
    return createOrders({ send: transport(7), currentScope: () => scope,
      canSubmit: () => true, makeKey: randomUUID, ...overrides })
  }
  function advance(id) {
    const item = orders.get(id)
    item.data.status = 'WORKING'
    item.data.version++
  }
  return { client, advance, transport, posts: () => posts, count: () => orders.size }
}
