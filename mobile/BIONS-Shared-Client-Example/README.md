# BIONS shared client example

This small JavaScript package accompanies `BIONS-Mobile-Developer-Guide.md`, especially sections 2, 7, 9 and 10. It demonstrates two consumers of one order service. The web and phone labels stand for separate client instances. No browser, native app, production HTTP adapter, credentials, Oracle database or Express server is included.

## Run locally

Use Node 24. Extract the ZIP, open the folder containing `package.json` in a terminal, and run the following commands. There are no dependencies to install.

```sh
npm test
npm run demo
```

You can also run `node --test` and `node demo/run.js` directly. The demo creates only synthetic records in memory and discards them on exit.

## What the demo proves

1. The phone instance reviews 1,000 shares at `"5000.00"`.
2. The fixture stores order 1001, then deliberately loses the first reply.
3. The review becomes `UNCERTAIN`. The phone reads the original receipt with the same key.
4. The simulated venue moves the order from `PENDING_ACK` to `WORKING`.
5. Web and mobile read order 1001 again. The assertions require one POST attempt, one created order and the same current state in both clients.

Run the tests to check decimal formatting, route IDs, private cache keys, snapshot immutability, a second tap, invalid data, changed sessions and owner isolation. The server fixture is deliberately small. It never executes or settles a trade.

## Where code belongs

| File | Purpose |
| --- | --- |
| `src/index.js` | Single entry for the platform-neutral code. |
| `src/money.js` | Exact decimal helpers from the web guide. Verify BigInt on your target device. |
| `src/orderSummary.js` | Build the same masked or visible order row for either interface. See guide section 2.4. |
| `src/palette.js` | Snapshot of BIONS-Theme.css v1.2 light and proposed dark colours. Regenerate or compare when the theme changes. |
| `src/orders.js` | Validated IDs, scope keys, immutable review and request recovery. |
| `demo/fixture.js` | Node-only synthetic backend with owner-scoped receipts and a deliberate connection error. |
| `demo/run.js` | Two client instances performing one walkthrough. |
| `test/core.test.js` | 16 tests using Node's test runner. |

## Connect the package

Keep one reviewed copy under `packages/client-core` or use `npm pack` to create a local package for both apps. Install the same version in each. Only `src` is application code. Keep Node fixtures out of the Metro and Vite bundles.

```js
import { createOrders, detailKey, formatIDR } from '@bions/client-core'

const orders = createOrders({ send, currentScope, makeKey, canSubmit })
const review = orders.review({
  instrumentId: 101, side: 'BUY', orderType: 'LIMIT',
  quantity: 1000, limitPrice: '5000.00', timeInForce: 'DAY'
})
const label = formatIDR(review.body.limitPrice)
```

These four injected functions belong to the host app. Implement them before using this snippet. No operation is submitted when a review is created.

- `currentScope()` returns a verified scope with positive safe integer fields `userId`, `session`, `workspace`, `accountId` and `paperRunId`. The two local generation counters start at one. Advance them on identity or workspace changes. Mount private screens only after verification.
- `makeKey()` returns a cryptographically generated UUID v4 synchronously. Use the platform generator. Keys must be unique per confirmed intent.
- `canSubmit(body)` synchronously returns exactly `true` only for an active, fresh, online, permitted, unchanged review. This is a local guard. Express must recheck every rule.
- `send({ method, path, headers, body, signal })` is an asynchronous trusted transport. Add the API base once. Implement allowlisted paths and origins, session headers, response validation and safe errors. The mock exchange models the earlier guide. Check every path and response against the deployed OpenAPI specification.

Keep the review object until its outcome is resolved. Call `await review.confirm()` only from an explicit user action. If `review.phase()` is `UNCERTAIN`, use `await review.reconcile()`. A null receipt means the outcome is still unknown. After a receipt use `await orders.detail(receipt.orderId, signal)` and a query key from `detailKey(scope, receipt.orderId)`. A new draft requires a new review. Never make a second review just to retry an uncertain order.

## Limits before live use

- The sample assumes a normalised success receipt with a positive `orderId`, matching `paperRunId` and a nonempty `status`. Its illustrative lookup uses `?operation=PLACE_ORDER`. Verify the real operation, receipt envelope, no-result status, retention and query parameters.
- The mock handles an ambiguous response conservatively. Add deployed error schemas to distinguish documented final rejection, pending processing and unknown outcome. Validate every field required by your screen.
- The guard covers one review object. Add durable owner-scoped recovery if approved, coordination across screens, safe cancellation, stale-quote checks, device auth, no queued writes and an explicit duplicate policy for separate devices.
- This package has no order book, fee engine, ledger or permission system. Those stay on the backend. Test the real Express and Oracle system using the guide's acceptance matrix before release.
