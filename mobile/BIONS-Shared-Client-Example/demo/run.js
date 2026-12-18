import assert from 'node:assert/strict'
import { formatIDR } from '../src/index.js'
import { draft, venue } from './fixture.js'

const api = venue({ loseFirstReply: true })
const phone = api.client()
const web = api.client()
const review = phone.review(draft)
console.log('Simulasi — menggunakan uang virtual')
console.log('Mobile reviews', review.body.quantity, 'shares at', formatIDR(review.body.limitPrice))
await assert.rejects(review.confirm(), /OUTCOME_UNCONFIRMED/)
console.log('Reply lost. Mobile shows', review.phase())
const saved = await review.reconcile()
console.log('Original receipt', saved.orderId, saved.status)
api.advance(saved.orderId)
for (const [name, client] of [['Web', web], ['Mobile', phone]]) {
  const latest = await client.detail(saved.orderId)
  assert.equal(latest.status, 'WORKING')
  console.log(name, 'now reads', latest.orderId, latest.status)
}
assert.equal(api.posts(), 1)
assert.equal(api.count(), 1)
console.log('POST attempts', api.posts(), 'orders created', api.count())
