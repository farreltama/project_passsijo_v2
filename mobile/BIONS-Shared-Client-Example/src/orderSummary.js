import { formatIDR } from './money.js'

export function orderSummary(order, visible) {
  if (!Number.isSafeInteger(order.orderId) || order.orderId < 1) {
    throw new Error('BAD_ORDER_ID')
  }
  let price = '••••••••'
  if (visible === true) {
    price = order.limitPrice == null
      ? 'Belum tersedia'
      : formatIDR(order.limitPrice)
  }
  return { id: order.orderId, price, title: 'Order #' + order.orderId }
}
