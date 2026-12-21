# BIONS Mobile Developer Guide

**Version 1.3 · 21 December 2026 · React Native with JavaScript · Mobile sessions 1–8**

**Audience** — Developers who already know the BIONS React web app and the team maintaining its Express API.

**Goal** — A customer places a simulated order on a phone. They open the website, refresh Orders and find that same order. A change to the order rules happens in one backend. Both clients display the new outcome in a way that fits their screen.

> Keep **Simulasi — menggunakan uang virtual** visible on every BIONS screen, including sign-in, errors, detail pages and confirmation sheets. Use synthetic identities and virtual money throughout development, labs and recordings.

## Session coverage review

**What changed since v1.2** — All eight sessions already had a topic entry. A topic entry alone left developers guessing where a method would run. This edition assigns each group of methods to a screen, a working exercise, a test or a review. Start with the [method checklist](#128-method-checklist) and use [the evidence instructions](#129-record-and-check-evidence) to check the finished app.

| Session | What v1.2 already covered | What to implement or demonstrate now |
| --- | --- | --- |
| [1](#session-1-setup-and-native-controls) · Setup and components | Expo, native controls and the privacy guard | Add the note exercise, image fallback, OS label and timer cleanup. |
| [2](#session-2-styling-and-the-home-screen) · Styling and lists | Responsive screens and a virtualised list | Name the actual props, render the four shortcuts and test the carousel, typography and platform effects. |
| [3](#session-3-navigation-and-gestures) · Navigation and gestures | Nested navigation, focus and a slide hook | Connect each header and tab option, double tap, list ref and slide cancellation to an observable result. |
| [4](#session-4-state-and-rest) · State and REST | Store, storage adapter, provider and read states | Connect mock login, dashboard, transfer, invalidation and safe logout. Keep the real mobile session flow in §8. |
| [5](#session-5-location-and-maps) · Maps | Permissions, distance calculation and provider choices | Give each provider its own exercise. Verify selection messages, recentering, filters and directions. |
| [6](#session-6-firestore-goals) · Firestore | Owner queries, live updates, top-up and delete | Add rename, the one-time summary, confirmations and listener-count checks. Test both accepted and denied changes. |
| [7](#session-7-testing-and-build) · Quality and release | Three native tests and Android build process | Use the actual course queries and one-shot failure mock. Record the fixes and confirm what was installed. |
| [8](#session-8-mobile-integration-and-review) · Integration | Two-client journey, sprints and assessment | Tie each demo step to an actual request, build, observed result and reviewer. Keep further study on the roadmap. |

**What this proves** — The source review covers 261 pages across the eight mobile PDFs. The checklist is a development plan. No app row earns credit from a guide snippet, a slide, an import, a hidden screen or an unrun test. The next developer must connect the code, exercise it and record what happened.

**Recommended split** — Use React Native with JavaScript for the phone. Connect BIONS to the same Express and Oracle business services as React web. Use a separate mobile training build for the classroom payments and Firestore goals. For the proposed BIONS demo, use the Leaflet adapter and fictional service points under Help. The other map providers are separate exercises. This choice can change behind the same map interface.

**Fast path** — A developer implementing Orders can start with S2.09 for the list, S3.05 for details, S4.07 for loading and retry, then S8.01–02 for the phone and web check. Each ID below identifies a group of related behaviours.

## Compatibility with the web and backend guides

**Verdict on mobile v1.1** — The overall design works for BIONS. Several instructions were incomplete or outdated for frontend v1.5. Use this revision for implementation planning. The shared API remains the right boundary for browser and native screens.

**How to read the evidence.** The backend guide v2.0 sets business rules and contains earlier design choices. Frontend v1.5 describes a later code and OpenAPI check at `62fc226` on `docs/fix-doc-errors`, dated 11 December 2026. It also records that `main` was at `f4406e0` at that time. Here, “documented” means described in those files. Verify the actual server revision and matching `backend/docs/openapi.yaml` before connecting either client. This review did not inspect a live deployment.

| Priority and original mobile section | Finding in v1.1 | Decision in this revision | Reference |
| --- | --- | --- | --- |
| Keep · 1–2, 7, 10–11 | Shared JavaScript, one Express API, Oracle, server-owned money, exact displays and separate sessions fit the project. | Keep these boundaries, including the isolated Firestore exercise. | Web §§3, 4, 11, 21 and backend §§2, 8–11 |
| Before login · 8.1–8.2 | The guide left the native login and refresh response undecided. | Send the mobile client type and persistent device key. Follow the challenge flow. Keep the mobile JSON refresh credential in SecureStore. | Web §§9.2–9.4, 21.2 and backend §10 |
| Before financial writes · 7.2, 10.3 | The receipt lookup still treated the operation as an open question. | Include the operation, inspect the stored result and distinguish an unfinished request from a rejected order. | Web §12.3 and backend §§9.7, 11.4 |
| Before cancellation · 10.4 | The mobile guide left pending acknowledgement and cancellation conflicts unclear. | Describe the permitted action, the server events and the distinct error cases. | Web §§14.3–14.4 and backend §9.5 |
| Before attachments · 7.3, 11.4 | Generic multipart guidance would lead to an incompatible upload. | Send raw bytes, then wait for a usable scan result. Keep support text-only. | Web §§8.2, 17.1, 18.2 and backend §§12, 15 |
| Before cross-device QA · 5, 6, 9, 11 | Local display preferences and ambiguous date filters could make the two views disagree. | Synchronise saved preferences. Keep temporary masking local. Apply periods only to loaded records. | Web §§7.1, 15.4, 18 |
| Setup · 1.2, 3.3 | The guides use different framework, runtime and example port choices. | Retain React Native and JavaScript. Follow the tested runtime for the target repository. Use one real API host across both views. | Web §§2.1, 3.2, 22.3 and backend §§2.2, 13, 17 |

**First checks for the team.** Run [the session checks](#8-sessions-and-secure-storage), [a lost-response exercise](#10-place-and-recover-an-order) and [the two-client tests](#17-testing-and-release). When implementing the capstone, use [section 16](#16-alp-mobile-integration-and-assessment). Course coverage and end-to-end acceptance are recorded separately.

## Start here

**Looking for the later mobile sessions?** Go to [Maps](#13-maps-and-location), [Firestore](#14-firestore-savings-goals), [testing and builds](#15-debugging-testing-and-android-builds) or the [ALP demonstration](#16-alp-mobile-integration-and-assessment). The proposed BIONS demo uses a phone and browser signed into the same test backend, with a simulated service-point map on mobile. Keep the separate savings-goals lab outside the trading system.

### First implementation steps

1. **Run the example.** Extract `BIONS-Shared-Client-Example.zip`, enter the folder containing `package.json` and run `npm test`, then `npm run demo` with Node 24. No account, network, database or package installation is needed. Both consumers use the same JavaScript and a simulated server.
2. **Agree on one backend build.** Record the API commit and its OpenAPI file. Ask the backend owner to show login from a phone, device verification, an owned account and one order in the test environment. Use the checks in [section 7](#7-one-api-for-two-clients).
3. **Ship one read first.** Render the same order ID, run, status, version and exact price from a verified order-detail response in the browser and on a phone. Prove that another customer cannot read it.
4. **Add one write.** Implement review, confirmation, a lost response and recovery. Test both directions before adding other screens. Use [section 10](#10-place-and-recover-an-order) and [section 17](#17-testing-and-release).
5. **Collect course evidence separately.** Follow [section 12](#12-course-labs-and-marking-sheets) for the eight-session topic index. Complete the seven practical labs, then use [section 16](#16-alp-mobile-integration-and-assessment) to prepare the mobile capstone. Store the CP3 web submission separately.

**What has been verified here.** This document maps the topics from all 261 pages of the eight supplied decks to frontend v1.5, backend v2.0, the motion and theme files, and the available backend reports. The companion runs offline in Node. The added map, Firebase, mobile test and build snippets are examples for the team to integrate. No lab grade, deployment or device result is assumed. A live repository, deployed OpenAPI file, device builds and running Oracle environment were unavailable for this review. All product routes and snippets below are implementation guidance until tested on the chosen build.

## Contents

| Section | Use it when you need to… |
| --- | --- |
| [1. Scope and decisions](#1-scope-and-decisions) | Resolve differences between the slides, the web guide and backend reports. |
| [2. Shared code](#2-shared-code) | Decide what to extract and how to release changes once. |
| [3. Local setup](#3-local-setup) | Start Expo and reach the same Express application from a phone and browser. |
| [4. Native screens](#4-native-screens) | Translate JSX, layout, lists and privacy behaviour. |
| [5. Visual design](#5-visual-design) | Reuse Atomic Design, colours, charts, themes and motion. |
| [6. Navigation and gestures](#6-navigation-and-gestures) | Map web routes to tabs, stacks, details and confirmation gestures. |
| [7. One API for two clients](#7-one-api-for-two-clients) | Agree on request shapes, errors and ownership. |
| [8. Sessions and secure storage](#8-sessions-and-secure-storage) | Handle sign-in, restart, expiry, logout and identity changes. |
| [9. State and network](#9-state-and-network) | Connect Zustand, TanStack Query, AppState and NetInfo. |
| [10. Place and recover an order](#10-place-and-recover-an-order) | Keep the same intent through an interrupted submission. |
| [11. Feature rules](#11-feature-rules) | Implement funding, portfolio, market, community and other features. |
| [12. Course labs and marking sheets](#12-course-labs-and-marking-sheets) | Find every taught topic, assignment and grading weight. |
| [12.8 Method checklist](#128-method-checklist) | Trace a method to a screen, service, test and observable outcome. |
| [12.9 Evidence](#129-record-and-check-evidence) | Record implementation results and run the optional local checker. |
| [13. Maps and location](#13-maps-and-location) | Build the permission-aware locator and verify Lab 5. |
| [14. Firestore savings goals](#14-firestore-savings-goals) | Build an isolated goal tracker and test ownership in Lab 6. |
| [15. Debugging, testing and Android builds](#15-debugging-testing-and-android-builds) | Fix the three faults, write native tests and prepare the demo build in Lab 7. |
| [16. ALP mobile integration and assessment](#16-alp-mobile-integration-and-assessment) | Connect the backend, rehearse the presentation and check the 100-point rubric. |
| [17. Testing and release](#17-testing-and-release) | Verify both clients, troubleshoot and record evidence. |
| [18. Source notes](#18-source-notes) | Trace decisions, technical references and revisions. |

## 1. Scope and decisions

### 1.1 The system we are building

```mermaid
flowchart TD
  C["Shared JavaScript for API data, validation and display"] --> W["React web view"]
  C --> M["React Native screens"]
  W --> B["Browser transport and session"]
  M --> N["Native transport and session"]
  B --> A["One versioned Express API"]
  N --> A
  A --> S["BIONS services and server rules"]
  S --> O[("Oracle")]
  J["Existing background worker"] --> S
```

**One backend** means a single set of authenticated operations, validation rules, business services and records. Express handles requests. The existing worker handles time-dependent work such as matching, settlement and documents. Both processes belong to the same backend. Neither client writes SQL or talks directly to Oracle. Each platform signs in separately. They share server records through the API.

**Mobile view** means native screens built from React Native components. Section 13.3 of the older backend guide described a Capacitor wrapper. Section 21.2 of the later frontend guide and the mobile course call for React Native with JavaScript. Use this decision when updating the architecture record. Keep responsive layouts for customers who visit the website on a phone. A native release has its own controls, navigation, accessibility and device tests.

| Layer | Choice for this guide | Who owns changes |
| --- | --- | --- |
| Web | React, JavaScript, Vite, Tailwind CSS 4, React Router 7. Keep existing hooks and Zustand with Immer. | Web team owns the DOM, browser sessions, responsive tables, downloads and Recharts. |
| Mobile | React Native, JavaScript, Expo blank starter, React Navigation 7, StyleSheet, Gesture Handler, Reanimated, Zustand 5 with Immer, TanStack Query 5. | Mobile team owns native components, navigation, lifecycle, storage and gesture behaviour. |
| Shared client | Small JavaScript modules with no browser, React, Expo, Node or database imports. | Both client teams review the same fixtures, field mappings, exact money and design tokens. |
| Backend | Node.js 24, Express 5, ES modules, Zod 4, Oracle via oracledb Thin and SQL. | Backend team owns authentication, permissions, transaction boundaries, money, calendar, ledger, worker and OpenAPI. |

Keep application source in `.js` and `.jsx`. Packages can ship their own declarations. No TypeScript toolchain is needed for this work. Expo is the recommended course workflow. Keep a compatible existing native setup if one is already in use.

### 1.2 Decide what is available

| Evidence | What it supports | Implementation consequence |
| --- | --- | --- |
| Backend review of `main` at `f4406e0`, 10 December | 119 reported operations and 15 jobs, with open implementation and documentation issues. | Use the deployed build to decide which fields are safe to rely on. |
| Backend report of `docs/fix-doc-errors` at `62fc226`, 11 December | 128 reported operations and 16 jobs. PRs 23–25 were described as unmerged at that time. It describes `marketCheck`, per-fill settlement information and other fixes. | Verify merge and deployment separately. Handle absent optional fields gracefully. Do not advertise fixes from a branch alone. |
| Frontend guide v1.5, sections 2–4, 7–18 and 21 | React Native with JavaScript and the API behaviour documented for `62fc226`. | Use TanStack Query on mobile. Preserve browser read hooks. Share data contracts, field names and pure validation underneath. |
| Web motion guide v1.2 and theme CSS | FigCraft light palette, proposed dark values and motion vocabulary. | Reuse token meanings. Validate dark colours and native motion on devices before approval. |

**Resolve the older project choices once.** Backend §§2.1, 10.3 and 13 describe Capacitor, and §13.1 assumes a TypeScript prototype. Frontend §§3.2 and 21.2 and the agreed stack supersede those UI choices. Use React Native with JavaScript and Expo for the course. Do not run Capacitor sync commands for this app. Preserve the backend requirements for secure device storage, an authorised session and protected deep links.

Backend §2.2 sets Node 26 as the course baseline and permits a documented Node 24 fallback. Frontend §§2.1 and 3.1 report Node 24 for the checked implementation. This guide uses the team's tested Node 24 patch for that snapshot. Record the actual engine and lockfile in CI and the README. If a target build pins a different version, test its compatibility before switching.

**Source of truth.** The browser may use Tailwind and focused read hooks while native screens use StyleSheet and TanStack Query. Share the data and rules. Backend §13 proposes a generated API client. Web §§8.5 and 28 keep generation open under D14. Until a reviewed generator exists, use tested JavaScript adapters, JSDoc for their inputs and outputs, and runtime validation against the agreed contract.

**What Session 8 adds** — Demonstrate login, two authenticated data reads, a native action and a working map or cloud feature. For BIONS the suggested map reads fictional locations locally. It needs no additional trading API. Firestore remains a separate Session 6 exercise. Both platforms keep their own sessions and share the existing Express services.

**Proposed delivery order** — Start with login, device verification, active account and run, market detail, one BUY order, recovery, order history and portfolio. Then add SELL, cancellation, watchlists and virtual funding. Add the remaining customer screens by accepted scope. Keep staff tools on the web initially. Product owners can change this sequence without changing the API boundary.

**Defer until supported** — Real push delivery, external sign-in, recovery flows, biometric sign-in and an integrated assistant need verified support. A push worker that logs a message does not deliver a phone notification. A separate AI proposal or model experiment does not establish a live customer API. Keep actions unavailable with clear wording when a capability is missing. Never invent a successful response.

## 2. Shared code

### 2.1 Place files by responsibility

These are suggested locations. Keep existing project names, entry points and lockfiles. Only extract code that both clients can use today.

| Location | Responsibility | Exclude |
| --- | --- | --- |
| `backend/docs/openapi.yaml` | HTTP methods, operation IDs, body, responses, errors and auth. | Screen layouts and navigation. |
| `backend/src/modules/` | Routes, services, repositories, business rules. | Phone-specific order calculations. |
| `packages/client-core/src/` | `money.js`, `orders.js`, `palette.js`, later validated field mappers, error codes and shared filters. | React hooks, secret storage, platform libraries, direct HTTP origins. |
| `packages/client-core/test/` | Synthetic fixtures and shared behaviour checks. | Customer data and live credentials. |
| `frontend/src/` | Existing pages, components, routes, browser transport and session handling. | Native packages and Metro configuration. |
| `mobile/index.js`, `mobile/App.js` | Template entry, global providers, boot, root navigation. | Feature-specific business rules. |
| `mobile/src/api/` | Native HTTP adapter, auth operations and services bound to the shared client. | SQL, UI messages, private data in logs. |
| `mobile/src/state/` and `mobile/src/query/` | Session, workspace, privacy, query provider, query keys, mutation coordination. | Duplicated copies of positions and balances. |
| `mobile/src/theme/` and `mobile/src/utils/` | Native typography, spacing, shadows and re-exports of shared formatters. | A second set of money functions. |
| `mobile/src/components/` | Atoms, molecules, organisms and screen templates. | Fetches from basic button or money components. |
| `mobile/src/screens/` and `mobile/src/navigation/` | Feature screens, route definitions, tabs, stack, deep-link validation. | Access tokens or private objects in route parameters. |
| `mobile/src/platform/` | Secure storage, network status, file handling and device-specific permissions. | Access by the shared client to device APIs. |
| `docs/` | Operation matrix, decision records, course evidence, device results and release notes. | Unredacted payloads, codes, secrets or real names. |

### 2.2 Migrate one feature without rewriting the website

1. Pick an existing web screen. Record its current output for a successful result, no data, forbidden access, malformed data and network failure.
2. Move one pure function, such as `formatIDR`, into the shared package. Test the exact output before replacing the web import. The package in the companion already carries the implementation from web Section 11.2.
3. Move the operation path, allowlisted fields, response checks and error mapping behind a function that accepts a platform transport. Keep token handling inside that transport.
4. Keep the existing React hook on the website. Call the same service from a mobile query hook. Each view renders the same facts with its own components.
5. Run both views against the same synthetic fixture, then the same test backend. Compare field meanings and outcomes. A mobile card may replace five columns of a desktop table.
6. Remove the old duplicate helper once callers and tests have moved. Record changes to public exports and any contract changes in the same pull request.

**Package distribution.** In an existing workspace, register the package and depend on it through the workspace's package manager. Keep one compatible React runtime within each app. With separate projects, run `npm pack` in the sample package, then install that same versioned tarball in each app with `npm install <path-to-tarball>`. Keep the tarball accessible to CI or use an internal registry. Bump the version and update both lockfiles on changes. The sample is private and can be packed locally. Do not copy an editable folder into each app and maintain two versions.

### 2.3 Use the companion as a starting point

| File or function | What to try |
| --- | --- |
| `src/money.js` | `formatIDR('5000.00')` produces `Rp 5.000,00`. Invalid decimal strings throw. |
| `src/palette.js` | Exposes the CSS colour values as `light` and `dark` objects. Native code can read `dark.panel` without importing a stylesheet. |
| `scopeKey` and `detailKey` | Change the account or run and observe a different cache key. Session and workspace numbers are local counters. |
| `createOrders` | Inject `send`, `currentScope`, `canSubmit` and a secure UUID v4 generator. It returns `review` and `detail`. |
| `demo/fixture.js` and `demo/run.js` | Lose the reply after the fixture saves the order, recover its receipt and read a later state on both clients. These files use Node only. |
| `test/core.test.js` | Run 16 offline tests. Add one for each new field, error and invariant before connecting the real adapter. |

Example wiring after the actual adapter has been verified. The two functions that read state must return the current values synchronously.

```js
import * as Crypto from 'expo-crypto'
import { createOrders } from '@bions/client-core'

const orders = createOrders({
  send: nativeTransport,
  currentScope: readCurrentScope,
  canSubmit: canConfirmNow,
  makeKey: () => Crypto.randomUUID()
})
```

On the web inject `browserTransport`, the browser session reader, the same submission rules and a browser UUID generator. Keep one review object for one confirmation screen. Creating it inside each press handler defeats its duplicate guard. The sample deliberately has no live credentials, UI, durable journal or complete server schema. Section 10 explains the work needed for live integration.

**Boundary of the example.** A mock receipt is already simplified by the local transport. The documented lookup wraps the stored result. A live adapter must check the outcome and original HTTP status before exposing a successful `response` to `review.reconcile()`. Handle confirmed rejections separately. The example has no completed-rejection state. Extend that coordinator before using it with a live financial operation. The two consumers in the Node demo do not establish a real cross-device session.

### 2.4 A screen change in three small files

Suppose both views must show the limit price on an order row. The service has already validated the order and the user is allowed to see it. Put the formatting and missing-value rule in one shared file. The companion includes this shared file and a test. These two short renderers show how to use it.

```js
// packages/client-core/src/orderSummary.js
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
```

Import `orderSummary` from the package entry. Pass a row built by `orderSummary(order, visible)` to each renderer. Because masking occurs before rendering, the price label cannot accidentally contain the hidden amount.

```jsx
// frontend/src/components/OrderLink.jsx
import { Link } from 'react-router'

export function OrderLink({ row }) {
  return (
    <Link to={'/app/orders/' + row.id}>
      <strong>{row.title}</strong>
      <span>Harga limit {row.price}</span>
    </Link>
  )
}
```

```jsx
// mobile/src/components/molecules/OrderLink.jsx
import { Pressable, Text } from 'react-native'

export function OrderLink({ row, onOpen }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => onOpen(row.id)}
      style={({ pressed }) => ({
        minHeight: 48, justifyContent: 'center', opacity: pressed ? 0.75 : 1
      })}
    >
      <Text>{row.title}</Text>
      <Text>Harga limit {row.price}</Text>
    </Pressable>
  )
}
```

The native screen supplies `onOpen={orderId => navigation.navigate('OrderDetail', { orderId })}`. Keep the web app's existing router import if it uses a different compatible entry. Apply the shared theme through the platform's own styles. Test `"5000.00"`, a permitted null and a masked value on both platforms. Route invalid data through the common error screen.


## 3. Local setup

### 3.1 Start the right project

**Session 1 connection.** The class moves from BNIdirect Lite on React web and an Expo Snack preview to local wondr Mini. React components, props, state and effects still work. React Native renders platform views through Fabric. JSI is the interface between JavaScript and native code. TurboModules expose native features and can load them when needed. Keep native setup compatible with the installed React Native and Expo versions.

The slides mention different Node minimums and example React 19, React Native 0.86–0.88 and Expo 57/58 labels. Use the repository's locked combination. Node 24 matches the backend reports. Check the selected Expo SDK, supported device client and package versions together. Do not independently upgrade React to match the web app.

**Prepare** Git, Node and npm, an editor such as VS Code, and a phone with a compatible Expo Go build or an Android emulator. Check the terminal with `node -v`, `npm -v` and `git --version`. The slides suggest Android API 35 or 36, Prettier and React snippets. Verify emulator compatibility with the chosen SDK. Local iOS Simulator testing needs macOS and Xcode. A Windows developer can start with Android and a physical iPhone where supported. Use an Expo development build if the installed native capabilities exceed Expo Go. A bare React Native CLI project gives direct native project control and adds platform setup work.

For a **new** JavaScript project only, run the following at the repository root. For the labs use `wondr-mini` instead of `mobile`. For an existing project use its lockfile and README, install only missing dependencies and avoid scaffolding over source.

```sh
npx create-expo-app@latest mobile --template blank
cd mobile
npx expo install react-native-safe-area-context react-native-screens @expo/vector-icons
npm install @react-navigation/native@7 @react-navigation/native-stack@7 @react-navigation/bottom-tabs@7
npx expo install react-native-gesture-handler react-native-reanimated react-native-worklets
npm install zustand@5 immer @tanstack/react-query@5
npx expo install expo-secure-store expo-crypto @react-native-community/netinfo
npx expo install @react-native-async-storage/async-storage
npx expo install --check
npx expo-doctor
npx expo start
```

AsyncStorage is optional for non-sensitive preferences. `npx expo install` selects native dependency versions for the chosen SDK. Verify whether Gesture Handler 3 hooks and the required Worklets configuration are available before writing the lab gesture. Follow the installed version's Babel and entry setup. Rebuild a development client after changing native modules.

- **Entry and configuration.** Keep `index.js` or the template's registered entry, `App.js`, `package.json`, the lockfile and `assets/`. Set the app name, slug, icon, splash configuration, Android package, iOS bundle identifier and only required permissions in app configuration. Keep lab and product identifiers separate. Use a static `require` for bundled assets.
- **Metro.** The development bundler normally listens on 8081. Open the QR from the intended phone or press `a` for Android. Use `r` to reload and `j` for supported DevTools. Fast Refresh can preserve state. A true cold start is necessary for restoration tests.
- **Native versus web preview.** Check LogBox and the development console. Fix warnings. Record which platform ran the test. A browser preview cannot prove AppState, secure storage, gestures or Android Back behaviour.

**Later dependencies.** Add `expo-location` and the chosen map renderer in section 13. Install `firebase` only in the isolated goals lab in section 14. Configure native test packages and build tools from section 15 in the actual mobile project. Keep these dependencies out of the React web app and the shared JavaScript package.

### 3.2 Start one API and one worker

1. Check out the chosen backend commit and follow its `README.md` and `RUN-AND-TEST.md`. Use a disposable development or test Oracle schema. The implementation reports describe a Python schema generator and manifest checks. The earlier backend guide also discusses Flyway. Use the checked-out README to identify the active procedure and avoid applying two schema workflows to the same database. Follow that build's documented setup. Keep schema generation away from any shared production database.
2. Configure database access, JWT keys, mail and scanning on the server only. Use Mailpit for synthetic verification mail and ClamAV for file tests when configured.
3. In `backend/`, install from the committed lockfile with `npm ci`. In separate terminals there, run `npm run dev` and `npm run worker:dev`. Verify readiness using the documented URL and check that worker jobs actually run. A working login alone does not prove matching or settlement. From the matching backend revision, run `npm run check:openapi` where supported. The v2.0 guide's DEV examples use `/health/live`, `/health/ready` and `/docs` outside `/api/v1`. A passing specification check establishes route coverage. Check payloads, error codes and role behaviour separately.
4. Use the project README to start the web development server from `frontend/`. Direct its proxy to that same Express instance. Set the native API URL and restart Metro after configuration changes.
5. Sign in separately on each client with the same synthetic customer. Compare the environment, current account and run before comparing balances.

### 3.3 Reach the backend from each device

For BIONS, the backend example and Vite proxy target port `3000` (backend §17 and web §22.3). The Session 4 mock uses `3001`. Session 8 uses `8080` as another classroom example. Always use the configured host, port and prefix of the same Express deployment. Prefer approved HTTPS. Restrict local HTTP examples to isolated synthetic development where the platform allows it. Never disable certificate checks to make a demo work.

| Client | Example API base | What the address reaches |
| --- | --- | --- |
| Vite web | `VITE_API_BASE_URL=/api/v1` | Same-origin development or deployment proxy forwarding the API prefix once. |
| Native test build | `EXPO_PUBLIC_API_URL=https://api-test.example.org/api/v1` | Replace the example with the team's reachable HTTPS host. |
| Android Studio emulator | `http://10.0.2.2:3000/api/v1` | Host machine via the Android emulator alias. |
| iOS simulator | `http://localhost:3000/api/v1` | Development Mac. |
| Physical phone on trusted LAN | `http://192.168.1.15:3000/api/v1` | Example computer LAN address. Check binding, firewall, isolation and Wi-Fi. |
| Android phone with USB reverse | `http://127.0.0.1:3000/api/v1` | Host port forwarded by ADB for a trusted device. |
| Session 4 mock | `http://10.0.2.2:3001/api` | Classroom server with its own paths. Change host as above. |

For Android USB development with debugging authorised on your own device, run the following and use the native localhost example above.

```sh
adb devices
adb reverse tcp:8081 tcp:8081
adb reverse tcp:3000 tcp:3000
npx expo start --localhost
```

The first forwarding rule carries Metro and the second carries API requests. Remove each with `adb reverse --remove tcp:8081` and `adb reverse --remove tcp:3000` when finished. An Expo tunnel for Metro does not publish the Express API. Avoid exposing development servers or database ports on a public network.

Read `process.env.EXPO_PUBLIC_API_URL` directly in mobile configuration and `import.meta.env.VITE_API_BASE_URL` on web. Both are public build values. Keep an example environment file with placeholders. Reject an unset, unexpected or mock base in release builds. A physical phone's ordinary `localhost` points to the phone itself.


## 4. Native screens

### 4.1 Translate a web component

| React web habit | React Native equivalent | Common mistake to avoid |
| --- | --- | --- |
| `div`, `section`, `main` | `View` with explicit flex layout. | A parent without height can collapse a child with `flex: 1`. |
| `p`, `span`, heading | `Text`, with an accessibility role for headings. | Wrap visible strings and punctuation. Use `count > 0 && …` to avoid rendering a raw zero. |
| Button, click and hover | `Pressable`, `onPress`, `disabled` and a style function receiving `pressed`. | Keep labels and actions discoverable without hover. Announce disabled or busy state. |
| Controlled input | `TextInput` with `value` and `onChangeText`. | Keep the string while editing. Numeric keyboards still allow invalid pasted text. |
| Password input | `secureTextEntry` and appropriate autocomplete settings. | Clear after use. Masking the characters does not secure logs or storage. |
| `img` | `Image` with a local asset or approved `{ uri }` and explicit dimensions. | Provide fallback and meaningful labels. Avoid fetching private images through third parties. |
| Loading indicator | `ActivityIndicator`, a status label and a real retry action when appropriate. | An endless spinner hides failures and offline states. |
| Browser CSS | `StyleSheet.create` with camelCase names, logical units and explicit text styles. | No general CSS cascade. A text colour on a `View` will not style its child `Text`. |
| Long mapped table | `FlatList` with stable IDs, header, separator, empty state and pagination. | Avoid a vertical list inside another vertical `ScrollView`. |
| Browser effects | `useEffect` for lifetime, `useFocusEffect` for screen focus, `AppState` for OS changes. | A backgrounded app or a covered tab can remain mounted. |

### 4.2 Safe areas, keyboard and layout

Use `SafeAreaProvider` once near the root. Use `SafeAreaView` from `react-native-safe-area-context` or apply `useSafeAreaInsets()` where a custom header or footer takes responsibility. Let built-in navigation bars handle their own edges. Avoid double padding. Match `StatusBar` text contrast to the surface under it. Test edge-to-edge Android, iPhone cutouts and the bottom gesture area.

- Put fixed styles in `StyleSheet.create` outside the render function. Use `[styles.card, { backgroundColor: colors.panel }, selected && styles.selected]`. The last matching property wins.
- Native Flexbox starts in a column. Set `flexDirection: 'row'` for horizontal actions. `justifyContent` positions children on the main axis and `alignItems` on the cross axis. Use nested containers, `gap` and `flex: 1` to allocate remaining width. Use string weights such as `'700'`.
- Use 16–20 logical units for normal horizontal margins. Give each action at least 48 × 48 logical units. Test the four classroom actions in one row at small widths. For product screens, wrap or stack long labels at large font sizes.
- Use `useWindowDimensions()` for width, height and font scaling. For a classroom promo card try `Math.min(width - 64, 340)` within a normally sized phone. On split screens measure the container, apply a positive minimum and avoid exceeding its actual width.
- Use `Platform.select` for iOS shadow colour, offset, opacity and radius versus Android `elevation`. Use Android ripple where appropriate. Check shadows are not clipped by rounded parents. NativeWind is optional. The course examples use StyleSheet.
- Use `KeyboardAvoidingView` with appropriate header offset and iOS padding. Check Android resize behaviour before adding height compensation. Keep errors, focused fields and the confirmation control reachable with the keyboard open. Retest after rotation.

### 4.3 Privacy guard that survives navigation

Mount a single guard above the tabs. Start masked. Store visibility in volatile client state. In Lab 1 pass a local state setter. In Lab 4 move the same behaviour to a stable Zustand action. A screen leaving focus may also hide sensitive values.

```jsx
import { useEffect, useState } from 'react'
import { AppState, Platform } from 'react-native'

export function usePrivacyGuard(hide) {
  const [osState, setOsState] = useState(AppState.currentState)
  useEffect(() => {
    const update = next => {
      setOsState(next)
      if (next !== 'active') hide()
    }
    const change = AppState.addEventListener('change', update)
    const blur = Platform.OS === 'android'
      ? AppState.addEventListener('blur', hide)
      : undefined
    update(AppState.currentState)
    return () => {
      change.remove()
      blur?.remove()
    }
  }, [hide])
  return osState
}
```

Use a stable `hide` callback. Reveal only after a deliberate action while active. On iOS, `inactive` can occur before `background`. Android can emit `blur` when the notification shade opens. Returning to `active` must leave the balance hidden. Replace the value in the rendered text, accessible label, chart summary and tooltip. A transparent overlay alone can leave the amount readable to assistive technology.

The lab displays the current OS state as a learning aid. AppState masking alone cannot guarantee a private app-switcher image. If screenshots or background snapshots must be protected, verify native protections on both target operating systems. Clear sensitive drafts and visibility on logout and owner changes.

### 4.4 Build one scrollable home screen

For Lab 2 put the greeting, masked account ending `****-8821`, BalanceCard, four quick actions and a horizontal PromoCarousel inside one list header. Show 15 or more rows below it. For Lab 3 display the last five on Beranda and move the full list to Mutasi. BIONS can substitute a run summary, market shortcuts and recent orders.

```jsx
import { FlatList, RefreshControl, Text, View } from 'react-native'

export function ActivityList({ rows, header, renderRow, refreshing, reload }) {
  return (
    <FlatList
      data={rows}
      keyExtractor={item => String(item.id)}
      renderItem={renderRow}
      ListHeaderComponent={header}
      ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
      ListEmptyComponent={<Text>Belum ada aktivitas</Text>}
      contentContainerStyle={{ paddingBottom: 16 }}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={reload} />
      }
    />
  )
}
```

Use a stable normalized `id` or the real `orderId`. Render this list only after distinguishing pending, failure and genuine empty success. Pass `extraData` if items depend on external state that would otherwise leave recycled rows stale. Place merchant name and date/channel in a flexible text column. Limit the name to one line with a tail ellipsis. Keep direction, sign, status and amount in their own readable area. Allow a second line for money when text grows.

Use horizontal scrolling only for the short promo row. For long results load one page at a time, guard repeated `onEndReached` events, deduplicate by ID and reset paging after changing a filter or run. Scroll 100 synthetic rows on a real device. Look for dropped frames, duplicate IDs and warnings. Keep essential controls visible near the top at ordinary text sizes.

### 4.5 Practise input and cleanup in QuickNoteBox

Session 1 p. 16 labels the file QuickPinCheck but the component edits a note. Call it `QuickNoteBox.jsx`. Mount it in the synthetic transfer exercise. Press Save twice, then leave before the timer ends. Use a short local timer to practise cleanup. A real BIONS request stays busy until the service reports an outcome.

```jsx
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native'

export function QuickNoteBox() {
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  function handleSave() {
    if (!note.trim() || timer.current !== null) return
    setSaving(true)
    setSaved(false)
    timer.current = setTimeout(() => {
      timer.current = null
      setSaving(false)
      setSaved(true)
    }, 600)
  }

  return (
    <View>
      <Text>Catatan simulasi</Text>
      <TextInput value={note} placeholder="Bayar Kopi" editable={!saving}
        accessibilityLabel="Catatan simulasi"
        onChangeText={value => { setNote(value); setSaved(false) }} />
      <Pressable accessibilityRole="button" accessibilityLabel="Simpan"
        disabled={saving || !note.trim()} onPress={handleSave}
        style={({ pressed }) => ({ minHeight: 48, minWidth: 48,
          justifyContent: 'center', opacity: pressed ? 0.75 : 1 })}>
        {saving ? <ActivityIndicator /> : <Text>Simpan</Text>}
      </Pressable>
      {saved && <Text>Simulasi selesai</Text>}
    </View>
  )
}
```

**For the home exercise** — Feed the same parent-controlled `visible` and `onToggle` to both the button and double-tap surface. Use `numberOfLines={1}` on the name, `contentContainerStyle` for list padding and `showsHorizontalScrollIndicator={false}` on the short horizontal carousel. Drive each shortcut with `ACTIONS.map` and a stable key. Let `onSelect` update `setLastAction`. Use a local asset via `require` as the fallback for a failed remote image. Label this screen as synthetic.

**Session 2 lab tokens.** Use these values in `wondr-mini/src/theme/colors.js` to reproduce the teaching example. Keep the BIONS product palette in §5.2. Use the class colours for the exercise and check contrast before using text on a coloured surface.

```js
export const COLORS = {
  bniTeal: '#006885', bniTealDark: '#004f66', bniOrange: '#f15a22',
  navy: '#1d3d70', accent: '#f06634', cream: '#FFF8F0',
  background: '#F8FAFC', surface: '#FFFFFF', border: '#E2E8F0',
  textPrimary: '#0F172A', textSecondary: '#475569',
  success: '#16A34A', danger: '#DC2626'
}
export const SPACING = { xs: 4, sm: 8, md: 16, lg: 20, xl: 24 }
```

Use `SPACING.md` for the page inset. In the lab card, arrange `accName` and the toggle `pill` in `topRow`. Set `pillText` directly and use a translucent surface such as `rgba(255,255,255,0.2)`. Use `marginTop` for the hint, `marginBottom` after the list heading and `marginVertical` around the actions. Check iOS and Android touch targets after styling.

## 5. Visual design

### 5.1 Use the same Atomic Design vocabulary

| Level | Native component | Contract shared with web |
| --- | --- | --- |
| Atom | `AppText`, `MoneyText`, `ActionButton`, `StatusBadge`, `Spinner` | Accept value, label, tone, disabled, busy and accessibility data. No network calls. |
| Molecule | `BalanceCard`, `TransactionItem`, `OrderRow`, `QuoteAge`, `AmountField` | Render a small set of facts and emit events such as `onToggle` and `onOpen(id)`. |
| Organism | `QuickActionGrid`, `PromoCarousel`, `RecentOrdersList`, `PortfolioSummary` | Combine components, visible state and named actions. Never compute a ledger balance. |
| Template | `SafeScreen`, `ListScreen`, `ReviewSheet` | Handle insets, consistent heading, simulation notice, scroll, loading, failure and keyboard layout. |
| Page | `HomeScreen`, `InstrumentScreen`, `OrderDetailScreen` | Bind a verified route, session scope, query, permissions and navigation to the template. |

Agree on a user-facing component contract before translating JSX. For example, `BalanceCard` gets `label`, `amount`, `visible`, `asOf` and `onToggle` in both apps. On web a button toggles text. On mobile a Pressable toggles the same value. Neither version fetches a balance independently or stores it as its own copy.

### 5.2 Preserve the palette and typography

The lab explicitly uses `#006885`. For BIONS use the later FigCraft colours in `BIONS-Theme.css` v1.2. Its dark overrides are proposed. The companion exports the same 35 colour keys per theme, including inherited values. A token gives a colour a job. Use its name instead of repeating a hex value on every screen.

| Role | Light | Dark | Application |
| --- | --- | --- | --- |
| `bg` / `panel` | `#F3F5F7` / `#FFFFFF` | `#0C151D` / `#15232E` | Screen and elevated surface |
| `ink` / `secondary` | `#18222E` / `#4A5563` | `#F0F6F7` / `#BCD0D3` | Price, heading and supporting text |
| `action` / `onAction` | `#71DBD3` / `#18222E` | `#71DBD3` / `#18222E` | Primary fill with dark label in either mode |
| `focus` / `primaryInk` | `#0B7A70` / `#0A6B62` | `#71DBD3` / `#87E8DF` | Focus indication and active labels |
| `gain` / `loss` | `#1E7B4A` / `#B42318` | `#88E3AE` / `#FFABA3` | Pair with a sign, arrow or explicit label |
| `warning` / `orangeInk` | `#8A5A00` / `#B3420E` | `#FFD687` / `#FFB58F` | Stale quotes and limited orange emphasis |
| `line` / `muted` | `#D9DEE3` / `#5F6873` | `#344956` / `#9EB4BB` | Dividers and supporting labels |
| `sim` / `onAction` | `#D6EC6A` / `#18222E` | `#D6EC6A` / `#18222E` | Persistent simulation badge |

Offer **System**, **Light** and **Dark**. Use `useColorScheme()` while System is selected. Apply the resolved theme to navigation, status bar, modals, chart axes, inputs and loading/error screens. On BIONS load and save the account theme through section 9.1. Map the UI labels to the supported API enum. Keep System as a device-only choice if the server lacks a matching value. Keep the selection and chart points during a theme change. Use rounded corners of 24 for cards, 16 for notices and 12 for inputs as a starting point. Verify contrast on each finished surface.

Use Verdana from licensed font files if the project can distribute them. Register the actual weights with the Expo font setup. Use the system font as a measured fallback and document the difference. Do not assume Verdana is preinstalled on Android. Allow font scaling, screen-reader labels and logical focus order. Test TalkBack and VoiceOver.

**Maintenance rule.** The sample is a snapshot. Choose one token file as the maintained source, generate the web variables and native objects from it, or add a comparison test against the CSS. Compare both modes when a colour changes. Preserve native shadow and typography settings in their own files.

### 5.3 Adapt motion to touch

| Event | Target duration | What the phone should do |
| --- | ---: | --- |
| Press or release | 90 ms | Tint the surface or use a gentle scale change. Keep the touch target fixed. |
| Focus, toggle, tab selection | 140 ms | Change tint or underline and expose the new state to assistive technology. |
| Content becomes ready | 180 ms | Fade in the new block once. Keep row height stable. |
| Sheet or panel | 240 ms | Prefer platform navigation transitions. Respect Back and interactive dismissal. |
| Optional brand accent | 360 ms | Use once on a suitable non-critical surface. Never delay sign-in or hide an error for it. |

- **Hover on web** becomes visible press feedback, an always discoverable action and an optional focus state. Avoid putting essential information only inside a long press.
- **Splash and boot** use the native splash while required assets start. Switch to an accessible loading view during session restoration. If restoration fails, offer a real next step. Never wait for every dashboard request before showing the shell.
- **Lists and charts** should keep the last valid view during background refresh. Animate small changes to opacity or transforms. Avoid counting through money values, replaying animation on each quote or implying an order has filled.
- **Reduced motion** should remove travel, spring, shimmer and decorative loops. Keep a direct confirmation path. Pause unnecessary animation in the background. Aim for smooth 60 fps interaction on the target phone and measure in a release build.

## 6. Navigation and gestures

### 6.1 Keep one navigation tree

Use a single `GestureHandlerRootView` with `flex: 1` around `SafeAreaProvider`, then the query provider, hydration gate and one `NavigationContainer`. A hydration gate waits for saved session data to load before picking a route. Put the simulation notice and privacy guard above protected screens. Maintain one navigation system. Expo Router is an alternative for a project already committed to file-based routing. This guide uses React Navigation 7 to match Lab 3. Keep BrowserRouter, Outlet, Link and URL search parameters in the web app. Use stack and tab routes plus validated filter state on mobile.

```jsx
// Structure only. The named providers, screens and navigators belong to the app.
<GestureHandlerRootView style={{ flex: 1 }}>
  <SafeAreaProvider>
    <AppQueryProvider>
      <HydrationGate>
        <NavigationContainer>
          {verifiedSession
            ? <CustomerStack key={sessionGeneration} />
            : <AuthStack />}
        </NavigationContainer>
      </HydrationGate>
    </AppQueryProvider>
  </SafeAreaProvider>
</GestureHandlerRootView>
```

The customer stack starts with `MainTabs` using `headerShown: false`. Register detail cards and modal screens as siblings of the tabs in the root stack so that tabs disappear on those screens. Use three to five recognisable tabs. For each tab, pass `focused`, `color` and `size` to an Ionicons icon through `@expo/vector-icons` and keep the text label.

### 6.2 Web routes to proposed BIONS destinations

Preserve the web route map from frontend Section 6. This mobile arrangement is a proposal for customers. A screen name is a navigation destination. API operations are defined separately in section 7.

| Web route | Mobile destination | Keep the same behaviour |
| --- | --- | --- |
| `/`, `/login`, `/register` | Auth stack → Welcome, Login, Register | Simulation notice, policy links and honest validation. |
| `/verify-device` | Auth stack → VerifyDevice | Pending challenge only. Keep codes outside routes. |
| `/onboarding` | Onboarding gate before full tabs | Resume the next server-required policy, risk or application step. |
| `/app` | **Beranda** tab | Active account, run and available shortcuts. |
| `/app/market` | **Pasar** tab | Search, filter, stable paging and quote age. |
| `/app/market/:instrumentId` | InstrumentDetail → OrderReview sheet | Validate ID, refetch current quote and show limits. |
| `/app/watchlists` | Pasar → Watchlists | Membership changes require owner check and refresh. |
| `/app/orders` | **Order** tab | Verify run scope. Send `status` to the API. Filter dates locally by `sessionDate` and show the count loaded. Preserve list position when returning. |
| `/app/orders/:orderId` | Root → OrderDetail | Events, fills, remaining quantity, settlement and permitted cancellation. |
| `/app/portfolio` | **Portofolio** tab | Summary, positions and P&L with an as-of time. |
| `/app/funding` | Portofolio → FundingReview | Virtual top-up or withdrawal, confirmation and receipt recovery. |
| `/app/documents` | Portofolio → Documents | Generation status and authorised download. |
| `/app/research`, `/app/research/:researchId` | Pasar → Research → ResearchDetail | Published version and permitted attachments. |
| `/app/community`, `/app/community/posts/:postId` | Beranda → Community → PostDetail | Revision-specific visibility and reporting. |
| `/app/notifications` | Header → Notifications | Unread state, safe target and current access. |
| `/app/support`, `/app/support/:caseId` | Profile → Support → CaseDetail | Owner-only cases and replies. |
| `/app/settings` | Header → Profile → Settings | Devices, sessions and supported preferences. |
| `/staff/*` | Web only in proposed first release | Enforce permissions on every server action. |
| `*` or invalid link | Safe fallback | Return to an allowed screen without revealing private resource existence. |

For the capstone, the proposed native-only locator opens from Help as a stack detail above the tabs. Its sole purpose is to show synthetic locations. Keep the existing support case routes and ownership checks unchanged. The lab's separate Lokasi tab and fictional savings goals are described in sections 13 and 14.

**Trading entry points.** Offer a new trade only from an instrument or holding screen. Research, posts, notifications and future assistant responses may lead to a verified instrument detail. Never let that link open a prefilled confirmation or submit a trade. Recheck the account, run, controls and quote at review time. This preserves backend §13.1 while adapting browser routes to the native stack.

### 6.3 Screen focus, input focus and Back

- **Move to detail.** Use `navigation.navigate('OrderDetail', { orderId: item.orderId })`. Refetch under the active owner. Pass the synthetic `{ tx: item }` only for the required Lab 3 receipt. Use a safe title if `route.params?.tx?.channel` is missing. A malformed ID should never trigger an API call.
- **Deep links.** Allowlist schemes, hosts and routes. Validate the ID, finish authentication and onboarding, then authorise the destination through the API. Keep pending targets as minimal IDs in memory. Clear them after use or logout. Never enable a link that submits a trade.
- **Lifetime.** `useEffect` handles mount and cleanup. `useFocusEffect(useCallback(..., [dependencies]))` runs when the screen gains focus and cleans up on blur. Use it to check staleness, release listeners or record a screen name in the lab. Avoid fetching twice when the query hook already refreshed. Use a stable callback with all relevant dependencies.
- **Input.** Use `useRef(null)` on the amount field. On the preceding input set `returnKeyType="next"` with `onSubmitEditing={() => amountRef.current?.focus()}`. A numeric keyboard may lack a Next key, so provide a visible alternative. On reselecting a tab, use `listRef.current?.scrollToOffset({ offset: 0, animated: true })` when appropriate.
- **Back.** Use `goBack()` when available or an allowed root otherwise. Test Android hardware Back, iOS swipe-back, modal dismissal and a cold deep link. While an outcome is uncertain, closing a sheet must leave a visible route to request status. Never treat navigation as a server cancellation.

### 6.4 Gesture confirmation

For Lab 3 open `TransferModal` with `presentation: 'modal'`. A double tap on the balance can use `useTapGesture({ numberOfTaps: 2, runOnJS: true, onActivate: onToggle })`. Keep the visible toggle. Long press can expose secondary actions and pinch can zoom a chart. Provide equivalent buttons and avoid competing with list scrolling.

The following is the gesture part of a **Gesture Handler 3** component. Measure rail width and thumb width with layout events. The slide uses 210 units as an example. Derive travel from the actual available space. Bind `pan` to `GestureDetector` and `thumbStyle` to its `Animated.View` child. Use the version-specific API of the installed packages.

```jsx
import { usePanGesture } from 'react-native-gesture-handler'
import { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'

function useConfirmSlide(rail, thumb, disabled, reducedMotion, onConfirm) {
  const travel = Math.max(0, rail - thumb)
  const x = useSharedValue(0)
  const pan = usePanGesture({
    enabled: !disabled && travel > 0,
    onUpdate: event => {
      x.value = Math.min(travel, Math.max(0, event.translationX))
    },
    onDeactivate: event => {
      const complete = !event.canceled && travel > 0 && x.value > travel * 0.8
      x.value = reducedMotion ? 0 : withSpring(0)
      if (complete && !disabled) scheduleOnRN(onConfirm)
    }
  })
  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }]
  }))
  return { pan, thumbStyle }
}
```

Run visual updates on the UI thread. Define `onConfirm` in ordinary React code and recheck the latest review, owner, app state and submission lock there. Reset the thumb after cancellation, layout changes or a disabled state. A short drag, exactly 80%, interruption or background transition must send nothing. A deliberate release above 80% and an accessible **Konfirmasi** button must use the same guarded handler. If only Gesture Handler 2 is installed, adapt the complete gesture to its builder and cancellation API or select a compatible build. Keep version-specific callbacks together.


### 6.5 Wire the course tabs and the receipt screen

Session 3 pp. 14–20 start with an example stack, then put `Tab.Navigator` inside `Stack.Navigator`. Use the final tree once. The following is a lab component, inside the providers from §6.1. The imports assume four existing default screen exports. Change them to match the project. Keep the BIONS destinations in §6.2.

```jsx
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { Ionicons } from '@expo/vector-icons'
import HomeScreen from '../screens/HomeScreen'
import HistoryScreen from '../screens/HistoryScreen'
import LocationScreen from '../screens/LocationScreen'
import ProfileScreen from '../screens/ProfileScreen'

const Tab = createBottomTabNavigator()
const icons = {
  Beranda: ['home-outline', 'home'], Mutasi: ['receipt-outline', 'receipt'],
  Lokasi: ['location-outline', 'location'], Profil: ['person-outline', 'person']
}

export function MainTabs() {
  return (
    <Tab.Navigator screenOptions={({ route }) => ({
      headerShown: false,
      tabBarActiveTintColor: '#006885',
      tabBarInactiveTintColor: '#475569',
      tabBarIcon: ({ focused, color, size }) => (
        <Ionicons name={icons[route.name][focused ? 1 : 0]} color={color} size={size} />
      )
    })}>
      <Tab.Screen name="Beranda" component={HomeScreen} />
      <Tab.Screen name="Mutasi" component={HistoryScreen} />
      <Tab.Screen name="Lokasi" component={LocationScreen} />
      <Tab.Screen name="Profil" component={ProfileScreen} />
    </Tab.Navigator>
  )
}
```

Register `MainTabs`, `TransactionDetail` and `TransferModal` as sibling `Stack.Screen` entries. Set `headerStyle`, `headerTintColor` and `headerTitleStyle` in the stack options. Use `options={({ route }) => ({ title: route.params?.tx?.channel ?? 'Detail Mutasi' })}` for the lab receipt. In `TransactionDetailScreen`, handle missing `route.params?.tx` before reading any fields. Send only a verified order ID in BIONS. Provide a Back button using `navigation.goBack()` when there is a prior screen.

**Focus exercise.** In Beranda wrap the `useFocusEffect` callback with `useCallback`. Record only a constant focus message, then return a cleanup function. Open two details one at a time, returning each time. Observe the initial focus and two returns. A first-mount effect alone would miss the returns.

## 7. One API for two clients

### 7.1 Agree on a contract before connecting a screen

An **API contract** defines what a client may send and what it will receive. Use `backend/docs/openapi.yaml` from the exact Express build under test. Compare it with sanitized responses from that build. Resolve mismatches with the backend owner and add a test. Do this once for both clients.

Keep one row per operation in `docs/api-contract-matrix.md`. The following example is deliberately marked pending.

| Operation and build | Access and request | Response and failure | Consumers and evidence |
| --- | --- | --- | --- |
| Candidate `GET /orders/{id}`. Record commit and actual operation ID. | Authenticated customer. Validate ID and owner, account and run rules. Confirm any required parameters. | Capture successful JSON, nullability and version. Capture another customer's denial and an expired session. | Shared `orders.detail`, web OrderDetail, native OrderDetail. Attach redacted fixtures and two client tests. **Pending live check.** |

For every write also record required headers, key lifetime, payload comparison, success and rejection statuses, whether a response can be replayed, expected version, receipt lookup, request ID and affected reads. Include a sample with optional fields missing. Check required roles and nested parent ownership on the server.

### 7.2 Candidate operation map

All paths below are relative to `/api/v1`. This table combines backend §11.4 planning paths with the more specific contracts described in frontend v1.5. Use the matching OpenAPI entry to check path names, parameters and bodies on your deployment. Maintain one matrix for both clients, with explicit columns for any platform differences.

| Feature | Candidate methods and paths | After a change, refresh… |
| --- | --- | --- |
| Sign-in and profile | `POST /auth/register`, `POST /auth/login`, `POST /auth/login/verify`, `POST /auth/refresh`, `POST /auth/logout`, `GET /me`. See section 8 for platform differences. | Verified identity, roles and workspaces. |
| Device management | `GET /me/devices`, `PATCH /me/devices/{deviceId}`, `POST /me/devices/{deviceId}/revoke` | Device list and affected sessions. |
| Customer uploads | `POST /uploads`, then `GET /uploads/{fileId}` | Scan status and permission to attach. |
| Policies and onboarding | `GET/POST /me/consents`, `POST /applications`, `GET /applications/{id}`, `POST /risk-assessments` | Current policy version, application progress and eligibility. |
| Paper accounts | `GET /accounts`, `GET /accounts/{id}/cash`, `POST /accounts/{id}/runs` | Accounts, run selector, cash and all dependent views. |
| Virtual funding | `GET/POST /accounts/{id}/transfers` | Transfer history, cash, buying power and portfolio. |
| Market | `GET /instruments`, `/instruments/{id}`, `/instruments/{id}/quote`, `/instruments/{id}/bars`, `/market/indices`, `/market/sessions/today` | Visible instrument, chart, session and review rules. |
| Watchlists | `GET/POST /watchlists`, `POST /watchlists/{id}/items`, `DELETE /watchlists/{id}/items/{instrumentId}` | List membership and instrument favourite state. |
| Order lifecycle | `GET/POST /orders`, `GET /orders/{id}`, `POST /orders/{id}/cancel` | Order list, detail, events, cash, holdings, notices and subsequent fills. |
| Request outcomes | `GET /requests/{idempotencyKey}?operation=PLACE_ORDER`. Substitute the correct operation from section 10.3. | Original receipt, then current resource. |
| Portfolio | `GET /accounts/{id}/positions`, `GET /accounts/{id}/performance` | Positions, equity and performance at a consistent as-of time. |
| Documents | `GET /accounts/{id}/documents`, `GET /documents/{id}/file` | Generation state and permission to open a clean file. |
| Research | `GET /research`, `/research/{id}`, `/research/{id}/versions/{version}` | Published, permitted version and attachments. |
| Community | `GET /feed`, `POST /posts`, `PUT /posts/{id}`. Verify reactions, blocks and report paths. | Affected feed, post and revision visibility. |
| Notices and preferences | `GET /notifications`, `POST /notifications/{id}/read`, `GET/PUT /me/notification-preferences`, `GET/PUT /me/preferences` | Unread count and actual saved preferences. |
| Support | `GET/POST /support/cases`, `POST /support/cases/{id}/messages` | Case list and owned thread. |

**Course mock separation.** For wondr Mini use `POST /api/auth/login`, `GET /api/dashboard` and `POST /api/transfers` against the classroom server. With a base ending in `/api`, pass `/auth/login`, `/dashboard` and `/transfers`. A BIONS dashboard may combine account, cash and order reads. A BIONS funding operation carries account and run context. Swapping the base URL alone cannot make the mock contract compatible.

### 7.3 Transport responsibilities

Use a common call shape such as `send({ method, path, headers, body, signal })`. Each platform provides its trusted base, credentials and request cancellation. A domain service creates a validated relative path and body. The adapter returns a checked domain object or throws a JavaScript error with a safe error code.

1. Get the base from validated configuration. Allow only known operations, path patterns and trusted origins. Reject absolute, protocol-relative, traversal and unexpected redirect targets. Join the prefix exactly once. Encode query parameters.
2. Attach `Authorization: Bearer …` only for the intended protected API. Keep base URL, authentication and cookie policy under transport control. For JSON requests serialize once. For BIONS uploads, use the original file bytes with the file MIME type. The documented upload API rejects multipart `FormData`. Handle authenticated binary downloads separately.
3. Pass the caller's `AbortSignal` into `fetch` for reads and impose a documented timeout. A cancelled read can be ignored. Aborting a submitted write does not undo server work.
4. Inspect `response.ok` and status. HTTP error statuses can resolve a fetch promise. Accept an empty body only for operations that allow one, such as a documented 204. Check content type before interpreting JSON. A success response with missing required fields is a contract error.
5. Normalize server error code, safe field issues, HTTP status, `Retry-After` and `X-Request-Id` or documented error request ID. Allowlist messages and handle both object and array details. Discard raw SQL, stack traces, cookies and provider data. A non-JSON proxy error still needs a useful screen.
6. Check the session and workspace that requested the result before accepting it into the UI. Stop a late response from the previous customer, run, filter or request from replacing current results.

| Outcome | What the user sees | Client response |
| --- | --- | --- |
| 400 or documented field error | A short message next to the field | Preserve safe input. Correct it before resubmitting. |
| 401 | Login error, verification step or expired session according to context | Handle login separately. For a protected operation follow section 8. |
| 403 | Action unavailable | Recheck capability. The server decides. |
| 404 | Resource unavailable | For `REQUEST_NOT_FOUND` during receipt lookup, follow section 10.3. Otherwise return to an allowed page. Avoid revealing who owns it. |
| 409 | Current conflict, stale version, insufficient cash, closed run or key conflict | Read the exact code. Reload facts and review changes. Never issue a new key automatically. |
| 413 or 415 | File too large or unsupported format | Let the user choose a valid file. |
| 429 | Too many requests | Respect `Retry-After` and avoid retry loops. |
| 500, 503 or network loss | Temporary service issue with safe request reference | Bound safe read retries. Reconcile ambiguous writes, including `OUTCOME_UNCONFIRMED`. |
| Successful HTTP status with invalid content | Information could not be verified | Keep a qualified last good read if safe. Treat a financial write as uncertain. |

**Error envelope.** Read `error.code`, `error.requestId` and optional `error.details`. Translate the machine code to a safe Indonesian message. Field errors can contain an array of `{ location, field, issue, message }` with facts such as `lotSize` or `priceStep`. Business errors can contain a single object such as `{ required, available }`. A wrong code may give `attemptsLeft`. A size error may give `maxBytes`. Unknown details must not be rendered verbatim.

**Retry timing.** In the v1.5 snapshot, every 429 and the 503 codes `DATABASE_BUSY` and `SERVICE_UNAVAILABLE` carry `Retry-After` in seconds. Also accept a valid HTTP date from a proxy. If the header is missing, bound safe read attempts without inventing a countdown. A `503 OUTCOME_UNCONFIRMED` has no retry timer by design. Begin receipt lookup, never automatic financial resubmission. Preserve safe response metadata such as `X-Request-Id` and `Idempotency-Replayed` for diagnosis.

### 7.4 Shared data rules

- **Money.** Use canonical two-decimal IDR strings such as `"5000.00"`. Convert to integer sen with `moneyToMinor` only where exact manipulation is needed. Convert back with `minorToMoney` before JSON. A BigInt cannot go directly into JSON. Test these helpers on the selected native JavaScript engine. Avoid `parseFloat`, floating-point fee calculations and truncation.
- **Input.** Maintain the user's draft as text. Specify one locale, accepted separators, scale and amount limits. Parse the entire string and reject ambiguous values. For example, a validated Indonesian `5.000,00` becomes `"5000.00"`. Never send display formatting or silently round extra digits.
- **IDs.** The planning contract uses positive safe-integer JSON numbers. Parse browser route strings strictly. Reject fractions, exponents, zero, negatives and unsafe integers. A future string-ID contract needs an explicit and tested change in both clients.
- **Dates.** UTC instants use `Z`. Label exchange events in `Asia/Jakarta` or WIB. Keep `YYYY-MM-DD` business dates as dates. Avoid converting a date to midnight in a device timezone. The server decides market days, cutoffs and settlement.
- **Pages.** Use one-based `page=1&pageSize=20`, maximum 100, with `{ data, page, pageSize, total }`. Verify per operation. Use a stable sort and ID tie-breaker. A page describes only its included records.
- **Missing values.** Show `Belum tersedia` for unknown metrics. Show `Rp 0,00` only for a genuine zero. Unknown enum values need a safe fallback and a contract check. Validate domain lengths, byte limits and allowed values on the server too.

### 7.5 Shared field limits

Use the same validation module for both clients. The following character and UTF-8 byte limits come from web §11.3 at `62fc226`. A multi-byte character can exceed the byte limit even when the visible text looks short. Check the actual UTF-8 encoder on the target device. Test an Indonesian string, an accented character and an emoji near a limit. Display `400 VALIDATION_FAILED` against the named field and preserve the draft.

| Customer field | Character limit | UTF-8 byte limit |
| --- | ---: | ---: |
| Watchlist name, account label or display name | 80 | 80 |
| Device label | 60 | 60 |
| Post title | 150 | 200 |
| Post body | 3000 | 4000 |
| Investment horizon or sponsor name | 100 | 200 |
| Support subject | 5–400 | 400 |
| Support message | 4000 | 4000 |

For registration use `{ username, password, email }`. A username uses 3–50 lower-case letters a–z, digits, dots or underscores. Passwords require at least 15 characters and at most 72 bytes. Reject oversize input without truncating. The backend assigns the role. A 201 registration response does not establish an active funded account.

## 8. Sessions and secure storage

### 8.1 Use the same identity with independent sessions

| Question | React web | React Native |
| --- | --- | --- |
| Where is the current access token? | In memory. | In memory after verification. |
| How does a user return? | HttpOnly refresh cookie for the approved browser origin. | Restore the rotating refresh credential from SecureStore and use the agreed native refresh request. If the integration is unavailable, require sign-in. |
| What persists outside protected storage? | Allowlisted public display defaults only. | Public device defaults only. Authenticated account preferences come from the API. Never save tokens to AsyncStorage. |
| What is device-specific? | Browser session, cookie settings and coordination between tabs. | Approved installation identity, OS secure storage and background lifecycle. |
| Who decides access? | Express verifies the current principal, scope and permission. | The same Express checks apply even when a link or screen is opened directly. |

Do not copy browser cookies to a phone or exchange tokens between clients. Never put private session values in browser localStorage, route parameters, alerts, analytics, notifications or crash reports. Browser CORS settings do not grant API authorisation.

**Platform contract documented by frontend §§9.2–9.4 and 21.2.** The two clients use the same Express service. They identify themselves differently. Keep the difference inside their session adapters.

| Step | Browser client | Native client |
| --- | --- | --- |
| Sign in | `POST /auth/login` with `{ username, password, clientType: "WEB" }`. Omit `deviceKey`. | Same path with `{ username, password, clientType: "MOBILE", deviceKey }`. The app keeps a **43-character** installation key. |
| Identify the device | Server-managed `bions_device` cookie. | Store the installation key separately in protected device storage. Reuse it on subsequent sign-ins on this installation. A request UUID and a hardware identifier are unsuitable substitutes. |
| Receive a verified session | Access token in JSON, refresh credential in the `bions_refresh` cookie. | Access token and refresh credential arrive in JSON. Keep the access token in memory and the refresh credential in `expo-secure-store`. Verify the exact JSON schema. |
| Refresh or log out | Use `credentials: 'include'` for auth calls. Web refresh is `POST /auth/refresh` with `{}`. The server replaces its cookie. | Follow the native schema for `/auth/refresh` and `/auth/logout`. On successful rotation securely replace the prior credential before continuing. Do not copy the browser's empty refresh body by assumption. |

On the web, both cookies are HttpOnly, SameSite Strict, scoped to `/api/v1/auth` and Secure in production. The server checks the browser origin on refresh and logout. Include the actual origins in `CORS_ORIGINS`, for example `http://localhost:5173` for Vite development or `http://localhost:4173` for its preview. Handle `403 ORIGIN_NOT_ALLOWED` as a configuration issue. Never fake an origin on mobile.

**Before enabling automatic native sign-in**, check the accepted device key encoding and generation method, native refresh and logout request bodies, device revocation and credential rotation against the actual specification and a redacted exchange. The attached guides establish key length and token delivery but do not fully define these details. An installation key identifies an installation. It cannot restore a session by itself. Keep its lifecycle separate from the refresh credential and clear it according to the agreed device removal policy. Never regenerate a revoked key to bypass a restriction.

**Verification challenge.** Expect a completed `200` login or a `202 CODE_REQUIRED` challenge containing `challengeId`, `sentTo`, `expiresAt` and `attemptsLeft`. A 202 must never open protected screens. Submit `POST /auth/login/verify` with `{ challengeId, code }`. Keep the six digits as a string to preserve a leading zero. On `401 CODE_INVALID` use the remaining attempts. Five wrong codes end the challenge on this snapshot. A new code requires a fresh login. There is no resend route.

| Response | Action |
| --- | --- |
| `INVALID_CREDENTIALS` | Allow another sign-in attempt with a generic explanation. |
| `CODE_EXPIRED`, `CODE_CHALLENGE_INVALID`, `CODE_CHALLENGE_ENDED` or `TOO_MANY_ATTEMPTS` | Clear the pending challenge and return to sign-in. |
| `DEVICE_REVOKED` or `VERIFICATION_UNAVAILABLE` | Stop and explain the restriction. Do not cycle through refresh. |
| `TOO_MANY_REQUESTS` or `TOO_MANY_CODES` | Respect the server's retry window. |
| `CODE_NOT_SENT` | Explain delivery failure and offer a safe return to sign-in. |
| `REFRESH_TOKEN_INVALID`, `SESSION_EXPIRED` or `REFRESH_TOKEN_REUSED` | End local access, clear private data and require fresh authentication. |

Read `accessTokenExpiresAt` and `refreshTokenExpiresAt`. Treat 15 minutes and seven days as documented defaults. Validate identity through `GET /me` before returning to private screens. The server checks the user, active session, role expiry and ownership for every protected action.

### 8.2 Login and boot sequence

1. Start in `checking` with sensitive values hidden. Hydrate only approved saved fields. While storage is being read, render the gate with an accessible loading state.
2. For no usable credential, show `anonymous`. For storage failure, stop the spinner and offer secure reset or sign-in. For a temporary network outage, show `temporarilyUnavailable` and Retry. Never open private pages from a persisted boolean.
3. Run login through `useMutation`. Validate required fields and any required consent. Use `secureTextEntry`, block repeat submissions and clear secret inputs. Exclude credentials from mutation persistence, logs and development inspectors. Clear completed sensitive mutation state promptly.
4. If a challenge is returned, enter `verificationRequired`. Keep the challenge in memory, show its expiry and follow section 8.1. New customer devices and every staff sign-in require verification. A classroom mock that immediately returns a JWT cannot prove this step.
5. When the server confirms the session, load current identity, permissions, onboarding status, accounts and active paper run. Set `authenticated` and mount only the allowed navigator. If multiple accounts exist, require a valid selection.
6. Before displaying restored private data, verify that the server still recognises this session. Test revoked credentials and an app restart after a failed restore.

### 8.3 Lab 4 persistence pattern

The course asks for a small mock JWT stored only in `expo-secure-store`. Its **under 2 KB** target applies to the serialized classroom record, including the persistence envelope. It is a course budget. Handle actual device storage errors even for small records. Do not store a password, OTP, PIN or full user profile.

```js
import * as SecureStore from 'expo-secure-store'

export const expoSecureAdapter = {
  getItem: key => SecureStore.getItemAsync(key),
  setItem: (key, value) => SecureStore.setItemAsync(key, value),
  removeItem: key => SecureStore.deleteItemAsync(key)
}
```

Use `persist(immer(...), options)` with `createJSONStorage`. A separate boot state should handle completion and failure even when there is no hydrated store value. The following options are for the mock lab. `finishHydration` updates the non-persisted gate, sets `hasHydrated` and records a safe recovery state on error.

```js
import { createJSONStorage } from 'zustand/middleware'

const labOptions = {
  name: 'wondr-mini-lab-auth-v1',
  storage: createJSONStorage(() => expoSecureAdapter),
  partialize: state => ({ token: state.token }),
  onRehydrateStorage: () => (_state, error) => finishHydration(error)
}
```

Keep the gate, action functions, balance visibility and server responses outside the saved payload. On BIONS replace the mock persistence choice with the mobile refresh and installation-key policy from section 8.1. Use distinct lab and product keys. Never silently fall back to AsyncStorage. Test missing values, invalid JSON, locked storage, oversized writes and deletion failures. Serialize writes and deletions so an old pending write cannot restore a removed secret.

### 8.4 Expiry, logout and workspace switches

**One refresh at a time.** When an eligible protected read gets a 401, share one in-flight refresh promise per session generation. Replay the safe read at most once after a successful refresh. Recheck the generation before applying a result. A repeated 401 or revoked credential ends that session. Treat a temporary unavailable server separately. With the lab API a protected 401 clears the session and cache directly. An invalid login should display its own error.

**Logout procedure**

1. Capture the old session context for the authorised logout call. Immediately invalidate its generation, block protected actions and mask sensitive values.
2. Stop polling and subscriptions, cancel pending reads, call `clearSession()` and `queryClient.clear()`, and discard private drafts, selections, files and in-memory credentials. Check that no pending callback can repopulate them.
3. Delete the persisted refresh credential and any private caches. Verify deletion or block automatic restoration until the failure is resolved. Attempt the documented server revocation with the captured context and a bounded timeout. Always complete local sign-out even if offline.
4. Replace the protected navigator with the auth stack. Press Back, reopen the app and try a private link. None may show the former user's data. When offline, describe server revocation as unconfirmed.
5. Keep any authorised pending-request recovery reference isolated by owner. Reconcile only after the same user is verified again. If local retention is disallowed, use authenticated server history and support.

**Account or run switch.** Increase a workspace generation, mask values, cancel old reads, remove old private cache entries, reset draft and navigation state and load the selected run. A response arriving from an older generation must be ignored even if the user has switched back to the same run. A switch cannot cancel an order already received by Express.

**Device controls.** Read `GET /me/devices` and rename through `PATCH /me/devices/{deviceId}`. Confirm revocation explicitly, then call `POST /me/devices/{deviceId}/revoke` to end that device's sessions. If the current phone is revoked, remove protected access. Test revocation while the phone is verifying a code and while a refresh is in flight. Distinguish a single logout from device removal and from ending other sessions.

### 8.5 Classroom security topics in practice

Session 4 covers OWASP MASVS-STORAGE-1 and STORAGE-2, POJK 11/2022, SEOJK 29/2022, UU PDP and BI SNAP. Practise minimal storage, leak prevention, explicit consent where required, protected transport, redacted evidence and auditable versioned decisions. Keep the lab consent checkbox separate from BIONS server-side consent records. These practices and the mobile rubric do not establish legal compliance, production certification or live payment integration.

## 9. State and network

### 9.1 Give each value one owner

| Value | Owner | Reset or refresh |
| --- | --- | --- |
| Field text, validation, current sheet | Local `useState` or form hook | On success, dismissal or owner switch as appropriate. |
| Text input reference, list reference, immediate confirmation guard | `useRef` or a longer-lived operation coordinator | Reset when a reviewed intent is safely replaced. |
| Temporary mask, compact rows and selected workspace | Local Zustand store with Immer | Mask on background and reset private state on identity change. Keep compact rows local. |
| Theme, language, text scale and default balance hiding | `GET /me/preferences` and `PUT /me/preferences` with a scoped editing store | Load after authentication. Refresh on return to settings and after a committed change. |
| Current session state | Small auth store and session adapter | Verify on boot and clear on terminal 401 or logout. |
| Cash, quotes, positions, lists, notifications | TanStack Query v5 on mobile, current web read hooks on browser | Refetch on agreed invalidation, focus, refresh or age. |
| Final business result, permissions, fees, balances, run status | Express and Oracle | Read the latest authorised result. |

The small store below illustrates the classroom interaction only. Use the account preference rules immediately below the example when implementing BIONS.

```js
import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

export const useUiStore = create(immer(set => ({
  balanceVisible: false,
  prefs: { theme: 'system', currency: 'IDR', compactRows: false },
  setCurrency: code => set(s => { s.prefs.currency = code }),
  toggleBalance: () => set(s => { s.balanceVisible = !s.balanceVisible }),
  hideBalance: () => set(s => { s.balanceVisible = false }),
  setCompact: value => set(s => { s.prefs.compactRows = value })
})))
```

Select individual values with `useUiStore(s => s.balanceVisible)`. Immer lets the updater express a nested change while publishing a new immutable state. Avoid subscribing every row to the whole store. Server data belongs in the request cache.

**Keep saved settings and temporary privacy separate.** Read `theme`, `languageCode`, `textScale` and `hideBalances` after sign-in. Use their documented API values. Load preferences into the correct owner's store, save explicit changes with `PUT /me/preferences` and apply the returned or refetched values. Keep an unsaved indicator or revert the edit on failure. A second device sees the change on its next authorised refresh.

A deliberate change to the saved balance preference is an account edit. An AppState event is a local privacy precaution. Set a temporary mask on startup, screen lock, background, user change or device revocation. Never send a preferences update merely because the app lost focus. Returning to the app or receiving a late `hideBalances: false` must not reveal money automatically. Require a deliberate reveal. Masking is a display choice. The server must still authorise every read.

### 9.2 Bridge the operating system and query client

This provider demonstrates Session 4. Install the network listener once per runtime. Its returned unsubscribe function lets the manager detach it. Keep the query client stable and clean up the AppState subscription.

```jsx
import { useEffect } from 'react'
import { AppState } from 'react-native'
import NetInfo from '@react-native-community/netinfo'
import {
  QueryClient, QueryClientProvider, focusManager, onlineManager
} from '@tanstack/react-query'

onlineManager.setEventListener(setOnline =>
  NetInfo.addEventListener(net => {
    setOnline(net.isConnected === true && net.isInternetReachable !== false)
  })
)

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, gcTime: 300_000, retry: 2 },
    mutations: { retry: false }
  }
})

export function AppQueryProvider({ children }) {
  useEffect(() => {
    const update = state => focusManager.setFocused(state === 'active')
    const sub = AppState.addEventListener('change', update)
    update(AppState.currentState)
    return () => sub.remove()
  }, [])
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
```

Those timings are **lab defaults**. `staleTime` is how long data can be reused before it is treated as old. `gcTime` controls how long an unused query stays in memory. In BIONS, override retry with a bounded policy for transient safe reads. Do not retry permissions, validation or terminal authentication errors. Respect rate limits. Configure shorter freshness for quotes and orders. A connectivity signal alone cannot guarantee API availability. For a LAN-only mock, check local reachability separately if the phone reports no public Internet.

### 9.3 Read an order from the same service

The example assumes a verified owner and validated ID. Mount the component only after both exist. Bind the service to the current session. If work can pause, check that the captured scope is still current **before** starting a request as well as after it finishes.

```jsx
import { useQuery } from '@tanstack/react-query'
import { detailKey } from '@bions/client-core'

function useOrder(scope, orderId, orders, isCurrent) {
  return useQuery({
    queryKey: detailKey(scope, orderId),
    queryFn: ({ signal }) => {
      if (!isCurrent(scope)) throw new Error('STALE_SCOPE')
      return orders.detail(orderId, signal)
    },
    staleTime: 0,
    retry: false
  })
}
```

A sample key is `['private', 7, 1, 1, 501, 901, 'order', 1001]`. It includes user, session generation, workspace generation, account, run, resource and ID. For a list include canonical filters, page, page size and sort. Never include tokens. Use an identity-only scope for profile reads before an account exists. Scope every private read even when two customers use the same instrument or the same device.

### 9.4 Display every read state

| Condition | Render | User action |
| --- | --- | --- |
| `fetchStatus === 'paused'` without data | Clear offline message before checking `isPending` | Reconnect or check network. |
| `isPending` without data | Skeleton or ActivityIndicator and a label | Allow safe navigation away. |
| `isError` without data | Safe explanation and **Coba Lagi** | Trigger a safe refetch. |
| Successful empty list | “Belum ada order” or relevant empty state | Change filters or begin an allowed action. |
| Successful data | List or summary plus source time | Open a detail or pull to refresh. |
| `isRefetching` | Retain the same owner's data with refresh indicator | `refreshing={query.isRefetching}` and `onRefresh={() => query.refetch()}` on RefreshControl. |
| Failed refresh with previous data | Show update time and a visible stale warning | Refresh again. Block actions that require fresh facts. |

Use `useMutation` for login and POST, PUT or DELETE operations. Observe `isPending` for disabled states. After a confirmed change, invalidate relevant queries with `queryClient.invalidateQueries({ queryKey: prefix })`. For the lab, refresh `['dashboard']` after a successful mock transfer. For BIONS use the exact scope prefixes and section 7's refresh column.

**Cross-device rule.** Clearing or invalidating mobile memory cannot change the browser's memory. The web app needs its own refresh on focus, an explicit refresh button, or bounded polling while an order is active. The phone needs the corresponding focus and pull-to-refresh behaviour. Stop polling when hidden, logged out or terminal. Use a live event feed only when the server actually offers one.


### 9.5 Connect the three classroom requests

Use these paths only in the separate Session 4 project. The lab client prefix ends at the host and port. Establish one client with `apiClient.get(path)` and `apiClient.post(path, body)` backed by `request`. It reads `useAuthStore.getState().token` outside React, skips the bearer for login, uses `JSON.stringify` for JSON writes and checks `res.status`, `res.ok` and `res.json()`. Handle missing or invalid JSON as a controlled error when data is required. A protected mock 401 calls `performSafeLogout` once. Wrong credentials on the public login route are a form error.

```js
// Lab only. src/hooks/useLoginAndTransfer.js
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiClient } from '../services/apiClient'
import { useAuthStore } from '../stores/useAuthStore'

export function useLoginMutation() {
  const setSession = useAuthStore(s => s.setSession)
  return useMutation({
    retry: false,
    networkMode: 'always',
    mutationFn: credentials => apiClient.post('/api/auth/login', credentials),
    onSuccess: res => {
      if (typeof res?.token !== 'string' || !res.token.trim()) {
        throw new Error('INVALID_MOCK_SESSION')
      }
      setSession(res.token, res.user)
    }
  })
}

export function useDashboard() {
  const ready = useAuthStore(s => s.hasHydrated && Boolean(s.token))
  return useQuery({
    queryKey: ['dashboard'],
    enabled: ready,
    queryFn: () => apiClient.get('/api/dashboard')
  })
}

export function useTransferMutation() {
  const qc = useQueryClient()
  return useMutation({
    retry: false,
    networkMode: 'always',
    mutationFn: payload => apiClient.post('/api/transfers', payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['dashboard'] })
  })
}
```

1. On Login, call `login.mutate(credentials)` only after consent and validation. Render the loading state from `login.isPending`. Clear the private fields after use. Wire `setSession(token, user)` to an in-memory synthetic summary and the small persisted mock credential in §8.3.
2. Gate `AppRouter` on `hasHydrated`. Its completion handler must call `setHasHydrated(true)` on success or finish in a safe signed-out recovery state on error. Render `AuthStack.Navigator` with `AuthStack.Screen` for login, or `RootNavigator` for the signed-in session.
3. Render `useDashboard()` using §9.4. An empty successful list is different from a failed request. Stop and restart the mock API to check both paths.
4. In TransferModal, let a validated, online, single-use confirmation call `transfer.mutate(payload)`. Keep a synchronous lock and connect `transfer.isPending` to the button. Verify one POST followed by a dashboard read. If the read fails, show the stale state without sending another POST.
5. Implement `performSafeLogout()` in a session coordinator. Block further requests, ignore old results, clear the session via `useAuthStore.getState().clearSession()`, cancel private reads, call `queryClient.clear()` and finish the queued secure deletion. Run §8.4 on expiry and user changes. Check Back before signing in as another learner.

For BIONS use the verified operations in §7, the verified mobile challenge in §8 and the order coordinator in §10. The mock dashboard key and transfer endpoint stay inside this exercise.

## 10. Place and recover an order

### 10.1 Walk through one purchase

A **paper run** is one simulation period for an account. An **intent** is one action the customer reviewed and confirmed. An **idempotency key** lets the server recognise a repeated attempt at that same action. A **receipt** records the original outcome. The live order can change after that receipt was issued.

The following example uses the synthetic fixture in backend Section 11.2. Confirm the fields with the deployed specification before connecting it. Both clients use the same body.

```http
POST /api/v1/orders
Content-Type: application/json
Authorization: Bearer <access-token>
Idempotency-Key: 3f2c8a3e-6a8b-4c1e-9a0e-5c5f2d1b7e44
```

```json
{
  "accountId": 501,
  "paperRunId": 901,
  "instrumentId": 101,
  "side": "BUY",
  "orderType": "LIMIT",
  "quantity": 1000,
  "limitPrice": "5000.00",
  "timeInForce": "DAY"
}
```

The fixture's 201 response includes `orderId: 1001`, `paperRunId: 901`, `status: "PENDING_ACK"`, `version: 1` and `reservedCash: "5007500.00"`. Show “Order simulasi diterima. Menunggu proses berikutnya.” Treat the reserved cash as a hold. Show an execution only when fills support it.

| Moment | Mobile | Web | Backend |
| --- | --- | --- | --- |
| Review | Display account 501, run 901, instrument, BUY, 1,000 shares, Rp 5.000,00, LIMIT, DAY and available buying power. | Can continue browsing with its own session. | Supplies current rules, quote and available funds. |
| Confirm | Freeze one reviewed body and generate a new UUID once. Block repeat taps. | No local assumption about a phone action. | Validates ownership, state, limits, money and key. |
| Reply lost | Show **Memeriksa status** and keep the request reference. | Refresh list for the same run. | May already have committed the order. |
| Recover | Read the receipt, then fetch the current order by ID. | Open the same ID and refresh. | Returns original receipt and current resource separately. |
| Worker advances order | Show actual state, remaining shares and version. | Check that the same version has the same facts. | May advance to WORKING, partial fill or another valid state. |

### 10.2 Prevent duplicate submissions

1. Recheck identity, workspace, market state, freshness, allowed action, quantity and price. Reopen review if anything material changed.
2. Acquire a synchronous lock before the first `await`. Keep it in a coordinator that survives closing a screen. Set the busy state for the view. A button disabled on the next render alone can miss two rapid events.
3. Generate one secure UUID for the confirmed intent. Bind it to the principal, account, run, operation and frozen body. Keep an authorised minimal recovery reference before sending if durable recovery is required. If that required write fails, stop before dispatch.
4. Send the body exactly once. Avoid automatic mutation retries, queued offline writes, background submission and generic refresh replay. A disconnected phone must require a fresh explicit review once connected.
5. Classify the result as a confirmed receipt, a documented final rejection or an uncertain result. Keep a safe request reference and provide **Periksa status** for the last case.
6. Refresh dependent reads after confirmed changes. A failed refresh after a successful order should say the order was received and the latest data could not be loaded. Keep the receipt.

For mobile, use a guarded mutation with `retry: false`. In TanStack Query, a new offline mutation can be paused for later even with retries disabled. For sensitive operations use an explicit preflight check and a mode that lets this check run immediately.

```js
const submit = useMutation({
  networkMode: 'always',
  retry: false,
  mutationFn: async review => {
    if (!maySubmitThisReviewNow(review)) throw new Error('REVIEW_BLOCKED')
    return review.confirm()
  }
})
```

Here `always` lets the function execute locally. `maySubmitThisReviewNow` must refuse unknown or offline connectivity, inactive app state, a stale review, changed ownership or missing permissions **before a network call**. Guard the button and slide action through one coordinator and pass the same review instance. Do not persist, queue or resume these mutations. Keep passwords, keys and private request bodies out of persisted query data.

### 10.3 Resolve uncertainty without creating a second order

- A timeout, lost connection, invalid success payload, interrupted process or `OUTCOME_UNCONFIRMED` can happen after the server commits. Show “Kami sedang memastikan hasil permintaan ini. Jangan kirim ulang sebagai order baru.”
- Look up `GET /requests/{idempotencyKey}?operation=PLACE_ORDER` using the original UUID and the signed-in owner. The `operation` parameter is **required**. The six documented values are `PLACE_ORDER`, `CANCEL_ORDER`, `TOP_UP`, `WITHDRAW`, `RESET_RUN` and `OPEN_ACCOUNT`. Use the exact original operation. Never substitute an order ID for a key.
- Read the envelope fields `outcome`, `httpStatus`, `response`, `resourceType`, `resourceKey` and `completedAt`. The lookup's HTTP status describes the read. The stored outcome and original HTTP status describe the earlier write. A retrieved business rejection stays rejected. Interpret the original `response` with the schema for that operation. If the envelope is inconsistent, keep the outcome uncertain.
- `404 REQUEST_NOT_FOUND` means there is no finished receipt yet. Keep the same intent and key. A missing receipt cannot establish that the write failed.
- Check status with a small bounded number of reads. Respect server timing and backoff. If unresolved, offer manual status checking, history and support. A missing receipt may mean processing is still in progress.
- If the original action succeeded, validate the owner, operation and run through the agreed contract. Fetch the current order. The stored original reply may still say `PENDING_ACK` after a fill.
- Replay only when the documented policy permits it, using the exact same key and frozen body. Changing amount, side, quantity, price, account or run requires new review and a new key. Resolve the earlier outcome first.
- Before enabling restart recovery, agree where a minimal reference can be stored, for how long and how it is deleted. Keep no credentials or unnecessary financial data with it. With no approved storage, recover from authenticated history or support. Do not promise automatic recovery across restarts.
- Two independent actions deliberately confirmed on two devices normally have two keys. The server cannot infer that two similar trades represent one intent. If cross-device resume is required, agree on a server-owned pending intent and resume operation.

The companion covers a single in-memory review and lookup. Its simplified adapter returns an order-shaped receipt or null. A real adapter must interpret the full envelope first. The mock advances to WORKING and never contacts Express. An Oracle test of a reply lost during commit is a separate backend task, tracked as D04.

### 10.4 Status and cancellation

| State | Display and next check |
| --- | --- |
| `QUEUED` | Waiting for the configured session. Cancellation can be requested. |
| `PENDING_ACK` | Display the hold. A cancellation request is permitted. If no acknowledgement arrives by close, expect `REJECTED` with `NOT_ACKNOWLEDGED`. |
| `WORKING` | Show the remaining shares. Cancellation can be requested. |
| `PARTIALLY_FILLED` | Show each fill, its price and fee, filled and remaining quantity and settlement information. Only the remaining quantity can be cancelled. |
| `FILLED` | Execution is complete. Check settlement separately. |
| `CANCELED` or `EXPIRED` | Only the unfilled remainder ended. Keep prior fills and their settlement. |
| `REJECTED` | Explain the safe reason and reload holds from the server. |
| `UNKNOWN` | Keep known fills and held amounts visible. Disable cancellation. A refusal returns `409 ORDER_STATUS_UNCERTAIN`. |
| Unrecognised state | Preserve known facts and request an updated server result. Disable unsafe actions. |

A local uncertain **request** and a server order whose status is **UNKNOWN** are separate conditions. The former may have no known order ID yet. Keep the current version, event sequence, real charges, execution time and settlement time on detail.

**Cancelling an order.** For the v1.5 snapshot, submit `POST /orders/{orderId}/cancel` with a fresh `Idempotency-Key` for the cancellation. `expectedVersion` is optional in the documented request. Include the last observed version when available. If the reply is lost, look up the cancellation key with `operation=CANCEL_ORDER`.

| Situation | Result to display |
| --- | --- |
| Cancel while awaiting acknowledgement | The server records acceptance and then cancellation in one operation. Show both events in order. This explains why backend §9.5 has no direct `PENDING_ACK` to `CANCELED` transition. |
| Still open, but the version changed | For `VERSION_CONFLICT`, load the new version. Ask the customer to review the remaining quantity before another action. |
| A fill or other terminal event already finished the order | Expect `409 ORDER_NOT_CANCELABLE` even with an older version. Keep the final state and show the server's `CANCEL_REJECTED` history event. |
| Previous fills exist | Preserve actual fills, charges and settlement obligations. Only the unfilled remainder can be cancelled. |

Never fabricate an event in the UI. If the actual server behaves differently, record its revision and resolve the discrepancy with the backend team before enabling the affected action.

## 11. Feature rules

### 11.1 Account, funding and market

- **Onboarding.** Respect the active policy version, eligibility, risk assessment and application state. A device preference such as “onboarding seen” cannot grant access. Load current policy versions, leave optional consent unchecked and save the real policy IDs. Show pending, rejected or approved application status from the server. Use synthetic identities only.
- **Virtual cash.** Offer only supported `TOP_UP` and `WITHDRAW` operations. Show amount, account, run, available amount and review. Use section 10's confirmation and recovery process with the correct operation. Show any pending withdrawal hold without deducting it twice from the server value. A lab QRIS or transfer button is a classroom exercise.
- **Reset a simulation.** Show the affected account and run, outstanding blockers and consequences. Explain that a reset closes the run and preserves its history. Require explicit confirmation. On `PAPER_RUN_CLOSED` reload context on both clients. Discard drafts tied to the closed run.
- **Market.** Show synthetic source, symbol, time, phase, suspension and quote state. The reported five-second feed operates during trading phases only. Show session state outside those hours. A missing or delayed update still needs a freshness check. Block unsafe reviews when facts are unavailable. Never manufacture a zero quote.
- **Tickets.** Use BUY or SELL, LIMIT and DAY for this MVP. Send a whole share count, applying only the current server lot conversion. Use server tick, daily bounds and current fee rules. The web guide flags a fee schedule change for 1 January 2027. Avoid hardcoding its sample 0.15%. There is no preview endpoint in the reviewed version. Label any local estimate as advisory. For BUY read `reservedCash` and `estimatedFees`. SELL reserves shares and returns no fee estimate. Use the current server response for actual fees.
- **Watchlists.** Check ownership, handle duplicate membership safely, reload list and star state after changes, and reconcile any failed optimistic UI. Keep financial balances and order fills authoritative.

### 11.2 Read a portfolio correctly

| Label | Meaning for both screens |
| --- | --- |
| Settled cash | Cash after posted movements. |
| Buying power | Amount the server currently permits for a buy after applicable holds and payables. |
| Withdrawable cash | Amount the server permits for withdrawal. It may differ from buying power. |
| Buy hold and buy payable | Reserved money for the unfilled part, then an obligation for the filled part before settlement. |
| Sell receivable | Proceeds expected from a filled sale that has yet to settle. |
| Owned, settled and sellable shares | Economic holding, settled quantity and the remaining quantity available after reservations. |
| Total equity | Server valuation of cash, holdings and unsettled obligations. Avoid counting holds twice. |
| Net contributions and P&L | Separate seed money, funding and withdrawals from realised and unrealised trading results. |

Use the server's settled-only selling rule. Settlement is a worker event tied to the configured trading calendar. The branch report describes T+2 at 08:00 WIB. Use actual returned dates when available. Do not add 48 hours to a device clock. Keep `returnPercent` unavailable while D19 is open. Never substitute a guessed percentage.

**Execution evidence.** In `GET /orders/{orderId}` show `marketCheck` when present. It records the placement reference price and source, daily limits, rule, fee schedule and settlement date. Older orders can have a null value. Display each fill's `settlement.status`, `dueDate`, `dueAt` and `settledAt` from its own settlement object. A null `settlement` means the date is unavailable. A due time is distinct from an actual posting time. Frontend §11.4 reports calendar coverage through 31 December 2027 at the reviewed revision. Never extend it locally or promise completion at a precise time.

**Cross-device check.** Compare the same account, run and snapshot. If cash and positions arrived at different times, retain their separate timestamps. On a new confirmed order, recheck cash, positions, the list, detail and unread notices. Avoid optimistic adjustments to holdings or cash.

**Acceptance fixture from frontend Section 14.5.** The sample buys 1,000 shares at 5,000.00 and sells at 5,500.00. These expected values test the meaning of each field. Use server responses in the application.

| Stage | Settled cash | Buying power | Owned / settled shares | Other fact to display |
| --- | ---: | ---: | ---: | --- |
| Start | 10,000,000.00 | 10,000,000.00 | 0 / 0 | Seed balance |
| Buy submitted | 10,000,000.00 | 4,992,500.00 | 0 / 0 | Hold 5,007,500.00 |
| Buy filled | 10,000,000.00 | 4,992,500.00 | 1,000 / 0 | Payable 5,007,500.00 |
| Buy settled | 4,992,500.00 | 4,992,500.00 | 1,000 / 1,000 | Shares now settled |
| Sell filled | 4,992,500.00 | 4,992,500.00 | 0 / 0 | Receivable 5,491,750.00 |
| Sell settled | 10,484,250.00 | 10,484,250.00 | 0 / 0 | Realised gain 484,250.00 |

### 11.3 Charts, filters and export

Use one shared function to prepare a series with labels, time, exact values, units, coverage and missing points. Keep Recharts on the web. Use an SDK-compatible native renderer or simple accessible native bars for counts. Share the data and definitions. A chart must remain understandable as a text summary or table.

1. Use `GET /accounts/{accountId}/cash` for the three KPI cards. Bind settled cash to `settledCash`, buying power to `buyingPower` and buy holds to `reservedForBuyOrders`. Never add these overlapping measures together.
2. For a genuine price series, use a high-contrast primary line, quiet grid, clearly spaced dates, a visible point selection and exact value beside it. Preserve gaps. Include period, timezone and quote source.
3. If only order pages exist, chart counts by status with horizontal bars. Label the scope, for example “12 orders on this page · run 901”. The documented `GET /orders` supports the `status` filter. It has no date or period query parameter. For a date range, filter loaded rows by `sessionDate` on the client. Show “X of total orders loaded” plus the matching count and reset paging when the server filter changes. Do not create an equity history out of a single snapshot.
4. Map gain and loss to the same signed labels on both platforms. Pair colour with shape, text or a pattern. On mobile use tap selection and accessible next/previous controls. Keep values out of chart labels while masked.
5. Use numeric projections for plotting only after range checks. Preserve exact strings for tooltip, table, CSV and review. Never feed a chart coordinate back into a trade.
6. Keep the responsive chart, filter and CSV export for the web assessment. The client builds CSV from the declared selection. The reviewed API has no CSV endpoint. For mobile implement export only with approved file handling. Include headings, run, date, simulation marker and coverage. Quote commas, quotes and newlines. Protect untrusted text against spreadsheet formulas, including leading whitespace and control characters. Keep validated negative monetary values numeric. Remove temporary private files after use.

### 11.4 Other customer features

| Area | Mobile implementation rule |
| --- | --- |
| Published research | Show the authorised version, publication time and clean attachments. Label keyword search honestly. |
| Community | Respect blocks, visibility, held content and restrictions. Bind reports to the exact revision. After an edit, refresh the post and affected feed. |
| Documents and uploads | Check ownership, supported type and size, generation state and scanner result. Only open authorised clean files. Use private temporary storage, require deliberate sharing and clean up afterwards. Handle a missing scanner as a failure. |
| Notifications | Refetch unread state and preferences. Keep sensitive details out of previews. Check access again when opening a notice. Do not display delivery success for a logging-only push sender. |
| Support and settings | Show only owned cases, versions and supported channels. Confirm actual saved switches, session revocation and device removal. |
| Staff and AI | Keep staff operations behind specific server permissions. An assistant requires a verified capability, consent, source evidence and evaluation. Never let a generated suggestion bypass trade review. |

### 11.5 Files, notifications and support

**File workflow from web §17.** Use the platform file picker to obtain an authorised file. Resolve the bytes through the selected native file API. A local URI string is only a reference to the file.

1. Accept PNG, JPEG, WebP or PDF for customer post attachments. The staff research route accepts only PDFs. Default limits in the reviewed guide are 5 MiB for images, 10 MiB for PDFs and 20 uploads per hour. Respect the actual server settings.
2. Send `POST /uploads` with raw file bytes and their own `Content-Type`, such as `image/png`. Do not wrap them in `FormData`, JSON or base64. The publisher route `POST /staff/research/uploads` belongs to authorised staff only.
3. On `202` retain the returned `fileId`. Poll `GET /uploads/{fileId}` with a bounded schedule while `PENDING`. Allow use only when the server reports `CLEAN` and `usable: true`. Stop on `BLOCKED` or `FAILED`. If the deadline expires while pending, keep the item unavailable and offer a status check.
4. Handle `413 FILE_TOO_LARGE` with `maxBytes`, `429 TOO_MANY_UPLOADS` and `503 UPLOADS_DISABLED`. Upload testing needs the feature enabled and a working scanner. The reviewed setup can produce `FAILED` without ClamAV.
5. For server-generated statements and confirmations, verify readiness and authenticated download separately. Confirm the correct account, period, run and simulation banner on every page. Do not generate replacement statements locally.

**Delivery preferences from web §18.1.** Fetch `GET /me/notification-preferences`. Map each `category` and `channel` using `enabled`, `locked`, `requiresConsent`, `consentGiven` and `deliveryAvailable`. Show locked SECURITY settings as fixed. MARKETING starts off and requires consent. Community preferences do not suppress moderation decisions about the user's own content. Treat email and in-app delivery independently. Recheck the committed state after an edit. Keep push unavailable until a real sender and device delivery have been verified.

**Support from web §18.2.** Support cases are text-only at the reviewed revision. Do not attach a file or send a financial idempotency key on these routes. Lock repeated presses while sending, retain failed drafts only for the current owner and reload the thread before asking the user to repeat an uncertain send. Clear private drafts on logout.


## 12. Course labs and marking sheets

The eight supplied sessions cover 28 hours over four days. Sessions 1–7 each have 33 slides. Session 8 has 30. The first four practical labs and two daily marking sheets are here. The [method checklist](#128-method-checklist) shows what to wire into the app and how to test it. Sections 13–15 contain the next three labs and their checklists. Section 16 covers the final integration sprint, readiness audits and panel scoring. Keep the synthetic **wondr Mini** exercises in a separate project or build configuration. Use fictional customers, accounts, payments and balances. Never use real NIK, PIN, OTP, bank credentials or private data in an exercise. A mock route must never be selected as a fallback in a BIONS release.

### 12.1 Topic index by slide

Page numbers follow the printed slide numbers. The breaks on S1 p. 17 and S2–S7 p. 16 are short setup checks. Session 8 p. 18 is the projector and mirroring check. Sessions 1–7 close with quizzes and references. Session 8 ends with the project review and next steps.

| Session and pages | What to learn | Where to apply or prove it |
| --- | --- | --- |
| 1 pp. 1–5 | Programme, synthetic banking data, React web to Snack to local Expo, props and hooks | Sections 1–3 and earlier Snack evidence below |
| 1 pp. 6–12 | New Architecture, managed and bare workflows, tooling, scaffold, entry files, assets, Metro and Fast Refresh | Section 3, run a cold launch |
| 1 pp. 13–16 | View, Text, Image, SafeArea, StatusBar, Pressable, input and loading | Sections 4.1–4.2, visible touch feedback |
| 1 pp. 18–20 | Mount, cleanup, OS lifecycle and automatic balance masking | Section 4.3, background and return recording |
| 1 pp. 21–24 | Six common setup faults, naked text and component habits | Section 17.4, clean development console |
| 1 pp. 25–27 | Local setup, greeting, balance toggle and guard | Lab 1 |
| 2 pp. 1–4 | Thumb reach, sizing, margins, portrait layout and scrolling targets | Section 4.2, small device check |
| 2 pp. 5–11 | StyleSheet, overrides, Flexbox axes, nested rows, theme tokens and NativeWind | Sections 4–5, modular theme files |
| 2 pp. 12–15 | OS differences, safe area, shadows, screen size and keyboard | Section 4.2, Android and iOS evidence |
| 2 pp. 17–24 | Atomic Design, BalanceCard, TransactionItem, virtualisation and dashboard composition | Sections 4.4–5, long-list test |
| 2 pp. 25–27 | Home screen, carousel and UI audit | Lab 2 and Day 1 marking sheet |
| 3 pp. 1–7 | Recap, refs, stable callbacks, dimensions, focus and imperative input/list control | Section 6.3, keyboard and tab reselect |
| 3 pp. 8–10 | Gesture root, tap, pan, worklets, shared values and spring reset | Section 6.4, threshold and cancellation |
| 3 pp. 11–15 | Router concepts, native stack, bottom tabs, icons and dependencies | Sections 3 and 6.1 |
| 3 pp. 17–24 | Nested navigation, params, dynamic header, modal, focus lifecycle, Expo Router and banking interaction | Sections 6.2–6.4 |
| 3 pp. 25–27 | Four tabs, detail, transfer and focus proof | Lab 3 |
| 4 pp. 1–8 | Client versus server data, Zustand, Immer, persistence, partialize and hydration | Sections 8–9, restart evidence |
| 4 pp. 9–15 | Query provider, focus and online managers, fetch, physical networking, query states, writes and invalidation | Sections 3.3, 7, 9 and 10 |
| 4 pp. 17–23 | Mobile storage standards, secure adapter, conditional navigation, focus refresh, logout and cache isolation | Section 8, switch-user and expiry tests |
| 4 pp. 24–27 | Mock REST login, dashboard, failure scenarios and security audit | Lab 4 and Day 2 marking sheet |
| 5 pp. 1–4 | Location-finder use case, physical and branchless service points and synthetic data | Section 13 |
| 5 pp. 5–10 | Native versus WebView maps, Google keys, Mapbox token types, build requirements and cost controls | Section 13.1 |
| 5 pp. 11–16 | Privacy explanation, foreground GPS, balanced accuracy, camera and emulator setup | Sections 13.2–13.5 |
| 5 pp. 17–23 | Custom pins, native card, bridge, distance, categories and external directions | Sections 13.4–13.5 |
| 5 pp. 24–27 | Lab 5 and six map checks | Section 13.6 |
| 6 pp. 1–9 | Supporting services, SDK choice, collection, document, fields, Web app registration, configuration and anonymous authentication | Sections 14.1–14.2 |
| 6 pp. 10–16 | CRUD, timestamps, one-time versus live reads, cleanup and atomic progress | Sections 14.3–14.4 |
| 6 pp. 17–23 | Queries, indexes, service boundaries, Rules, privacy, quotas and live examples | Sections 14.3–14.5 |
| 6 pp. 24–27 | Lab 6 and six Day 3 checks | Section 14.6 |
| 7 pp. 1–10 | Release discipline, Hermes and DevTools, crash logs, six faults, Jest and native interaction tests | Sections 15.1–15.3 |
| 7 pp. 11–16 | App metadata, APK and AAB, build profiles, Doctor and EAS commands | Section 15.4 |
| 7 pp. 17–23 | Signing, account verification, Android target, privacy declarations and rollout | Section 15.5 |
| 7 pp. 24–27 | Lab 7 and six build-readiness checks | Section 15.6 |
| Sessions 1–7 pp. 28–33 | Quiz answers, recap, sources and transition to the next session | Sections 12.4 and 18 |
| 8 pp. 1–8 | Mobile MVP goal, one backend, phone networking, JSON mapping and auth | Sections 16.1–16.2 |
| 8 pp. 9–12 | Two readiness audits, five common integration issues and feature freeze | Sections 16.2 and 16.5 |
| 8 pp. 13–18 | First sprint, roles, diagnostics, mentor checks and mirroring | Section 16.3 |
| 8 pp. 19–22 | Second sprint, smoke test, rehearsal, backup and Q&A | Sections 16.3–16.4 |
| 8 pp. 23–26 | Five final scoring categories, live review and three next actions | Sections 16.5–16.6 |
| 8 pp. 27–30 | Future learning, documentation and close | Sections 16.6 and 18 |

### 12.2 Keep the earlier React web Session 11 exercise

Frontend Section 21.1 refers to the separate Expo Snack exercise on pp. 24–26 of React JS Session 11. Retain its safe area, synthetic balance toggle, **three** horizontal touch actions (Transfer, QRIS and E-Wallet), press feedback, at least 48 units of height and **six or more** synthetic activities with signed amounts, status, stable keys and FlatList. Show StyleSheet, default column and explicit row. Keep the Snack link, preview capture and actual platform in `docs/course-evidence.md`. Mobile Lab 2 increases these counts and changes the action labels.

### 12.3 Practical labs for Sessions 1–4

**Lab 1 · 55 minutes · Start and protect the balance**

- Create `wondr-mini` from the blank JavaScript template. Install safe-area support with Expo and open it in the intended client.
- Use a synthetic greeting and TAPLUS BNI card, `Rp 15.750.000`, a Pressable with feedback and a current OS state label.
- Toggle to `Rp ••••••••`. Reveal it again, press Home and return. The balance must be hidden until a new deliberate action.
- Record the transition and show cleanup of the event subscription. Keep the classroom whole-rupiah display separate from BIONS exact-money output.

**Lab 2 · 55 minutes · Build the home screen**

- Create `src/theme/colors.js`, `src/theme/shadows.js`, `src/utils/formatIDR.js`, `src/components/molecules/` and `src/screens/HomeScreen.jsx`.
- Build the teal `#006885` BalanceCard with controlled `visible` and `onToggle`. Add a horizontal QuickActionGrid for **Transfer, QRIS, Agen46 and Top-Up**. Keep each target at least 48 × 48. A 64-unit height is a useful starting point.
- Use a responsive horizontal PromoCarousel and one vertical FlatList. Include a header, separators and an empty component. Render at least 15 synthetic records across QRIS, BI-FAST, VA and Agen46 with signed direction, channel and date.
- Check long merchant names, OS shadows and masking. Capture this version before Lab 3 shortens the home feed.

**Lab 3 · 55 minutes · Add navigation and gestures**

| Destination | Required lab behaviour |
| --- | --- |
| Beranda | BalanceCard, quick actions and latest five transactions. Record a safe focus message on return. |
| Mutasi | Full 15+ record list. Filter by channels including QRIS and BI-FAST. |
| Lokasi | Placeholder during Lab 3. Replace it with the service-point map in Lab 5. |
| Profil | Fictional trainee details and logout control prepared for Lab 4. |
| TransactionDetail | Open from either list using `navigation.navigate('TransactionDetail', { tx: item })`. Read `route.params.tx` safely, show a channel-based title, receipt and Back. Hide tabs here. |
| TransferModal | Open from Transfer. Use destination and amount fields, `useRef` focus and SlideToConfirm. Simulate only. Return to Beranda and demonstrate focus. |

Use `createNativeStackNavigator` for the root and `createBottomTabNavigator` for the four main tabs, with active and inactive icons. Record a short drag, a cancelled drag and a completed slide. Verify that one completion produces one simulated confirmation.

**Lab 4 · 60 minutes · Connect the classroom mock**

1. **20 minutes** — Create `expoSecureAdapter`, `useAuthStore.js`, `useUiStore.js`, `partialize` and `hasHydrated`. Add the hydration gate and conditional auth or customer stack.
2. **25 minutes** — Add `AppQueryProvider.jsx`, `apiClient.js`, the public mock URL, bearer header and 401 cleanup. Create `useLoginMutation`, a labelled LoginScreen with the course UU PDP consent checkbox and password masking, a dashboard query, balance and activity list. Connect the synthetic transfer mutation and invalidate the dashboard after success.
3. **15 minutes** — Restart Expo Go and show restoration. Stop the mock API, request fresh data, show **Coba Lagi**, restart the API and recover. Test empty data and pull-to-refresh. Log out through Profil and verify Back cannot return to Beranda. Repeat with an expired mock token.

### 12.4 Quiz review

| Session | First check | Second check |
| --- | --- | --- |
| 1 | Expo install helps match native packages to the chosen SDK. | Switching apps normally backgrounds the app. A mounted component may remain alive, so listen to AppState. |
| 2 | Style the Text element directly. A surrounding View does not impose a CSS text cascade. | Use one FlatList with ListHeaderComponent for the balance and 100 rows. |
| 3 | Check the gesture root, native package compatibility and a real native child if a gesture is unresponsive. | Use useFocusEffect for return-to-screen work. A mount-only effect can miss Back. |
| 4 | The query cache manages server data freshness, errors and refetches. Zustand manages client choices. | Remove cached private data on sign-out so a second user cannot see the previous session. |
| 5 | Declining GPS leaves the Jakarta fallback and filters usable. Ask again only after a deliberate choice. | Mapbox needs native binaries and a custom build. The class can use a Leaflet map in a WebView for Expo Go. |
| 6 | Unsubscribe to avoid stale state, wasted reads and duplicate listeners. | A Firebase API key identifies a project. Enforce ownership and validation with Rules. |
| 7 | Google Play uses the AAB to produce device-specific APKs. | Plan for the organisation account, verified identity, appropriate target SDK, Play App Signing and accurate disclosures. |

Session 8 uses the live review and action plan in section 16 in place of the earlier quiz format.

### 12.5 Day 1 marking sheet

Source — Session 2 p. 27. Record the device and evidence for each row. All rows start unverified.

| Weight | Evidence required |
| ---: | --- |
| 15% | Separate theme, component and screen modules. |
| 15% | Balance card and four 48+ actions fit a small screen. |
| 10% | Android elevation and iOS shadow styling both look correct. |
| 10% | Header and list avoid cutouts and navigation bars. |
| 20% | At least 15 transactions in FlatList with a header and no nested-list warning. |
| 10% | Promo carousel scrolls horizontally and responds to width. |
| 10% | Long merchant name uses a clean one-line ellipsis. |
| 10% | Balance toggle and AppState automatic hiding still work. |
| **100%** | **Eight checks** |

### 12.6 Day 2 marking sheet

Source — Session 4 p. 27. Inspect synthetic storage behaviour without displaying a token.

| Weight | Evidence required |
| ---: | --- |
| 15% | Zustand 5 with Immer manages auth and balance visibility. |
| 15% | TanStack Query 5 runs dashboard useQuery and login useMutation. |
| 10% | AppQueryProvider connects AppState to focusManager and NetInfo to onlineManager. |
| 10% | Loading, error with Retry, empty and pull-to-refresh all work. |
| 20% | Persisted mock JWT only in SecureStore, course payload under 2 KB, no token in AsyncStorage. |
| 10% | Logout and protected mock 401 execute clearSession and queryClient.clear. |
| 10% | Hydration gate prevents a login flash. Back cannot reopen a protected screen after logout. |
| 10% | EXPO_PUBLIC_API_URL is configured. All demonstration data is synthetic. |
| **100%** | **Eight checks** |

### 12.7 Keep the evidence separate

| Deliverable | Evidence | Where to find the checks |
| --- | --- | --- |
| React web CP3 | Prototype match, working web flow, repository, README, demonstration URL and API recording. | Section 17.6 and frontend section 26 |
| Days 1–2 | Local app, protected balance, responsive home, working navigation, mock login and dashboard. | Sections 12.3–12.6 |
| Day 3 | Both the location exercise and the separate Firestore CRUD exercise. | Sections 13.6 and 14.6 |
| Day 4, Session 7 | Three fixes, three or more native tests, configuration, health check and preview or agreed fallback. | Section 15.6 |
| Day 4, Session 8 | One working mobile journey against the chosen API, one map or Firestore feature, evidence, pitch and feedback. | Section 16 |

### 12.8 Method checklist

Each row names the mobile session, slide pages, implementation target, code to look for and a way to observe it. Read adjacent names as the relevant methods, props or identifiers, for example `AppState` and `addEventListener` mean `AppState.addEventListener(...)`. A row can contain several functions. These 66 groups are a proposed development checklist, separate from the official marking sheets.

| Track | Where it runs | How to count it |
| --- | --- | --- |
| App · 30 | The proposed BIONS mobile build, including the simulated locator under Help. | Reach it from a real screen. A component in an unused folder is unfinished. |
| Lab · 17 | The separate wondr Mini mobile exercises, with their own test accounts and services. | Run each one on a device or emulator. A terminal-only example cannot satisfy a mobile interaction. |
| Proof · 14 | Developer tools, tests, release preparation and the team demonstration. | Keep results tied to the actual source or build. |
| Option · 5 | Separate exercises for NativeWind, additional gestures, two native map providers and an alternative Firebase session setup. | Exercise these for a complete comparison of the taught alternatives. Keep them separate from the default build and the course grade. |

The names below help reviewers trace code. Mandatory course behaviours come from the labs and rubrics. The extra demonstrations are BIONS practice tasks. In particular, the course permits a single working map renderer and requires Maps **or** Firestore for the capstone. Day 3 still includes both individual labs. See [how to record a check](#129-record-and-check-evidence) and [how slide names map to code](#1210-read-the-slide-examples-alongside-the-app).

#### Session 1 Setup and native controls

| ID and pages | Track and target | Functions, components and props | What the reviewer should see |
| --- | --- | --- | --- |
| **S1.01** · 7–12, 22 | Proof · Expo project · §3.1 | Review the evidence | Record the Node, npm, Git and Expo checks. Scaffold blank JS only once. Show Metro, Fast Refresh, full reload and a cold start. Explain how JSI, Fabric and TurboModules reach native views. Resolve a QR or package fault with §17.4. |
| **S1.02** · 11, 14–15 | App · App.js and SafeScreen | `SafeAreaProvider` `SafeAreaView` `StatusBar` `barStyle` `View` `Text` | Open Welcome and Orders in both themes. One root provider, readable status icons, no clipped heading and no duplicate padding. Check the bottom gesture area. |
| **S1.03** · 11, 14, 22 | App · Research detail header | `Image` `source` `require` `uri` `width` `height` | Load a local cover and an approved remote image at a fixed size. Switch the remote source to an unavailable URL. Keep the layout stable and show the local fallback. |
| **S1.04** · 14–16 | App · LoginScreen and AmountField | `TextInput` `value` `onChangeText` `keyboardType` `secureTextEntry` `placeholder` | Keep drafts as strings. Try pasting non-digits into the numeric field and verify a useful error. Mask password input, keep its label visible and clear the value on exit. |
| **S1.05** · 14–16, 23 | App · ActionButton and OrderRow | `Pressable` `onPress` `pressed` `disabled` `ActivityIndicator` `opacity` `numberOfLines` | Show press feedback and busy state. Rapidly press twice and observe only one action. A long title truncates while the price stays legible. Render zero and positive counts without stray text. |
| **S1.06** · 16, 24 | Lab · QuickNoteBox | `useState` `setNote` `setSaving` `handleSave` `trim` `setTimeout` `clearTimeout` `useEffect` | Enter spaces, then “Bayar Kopi”. A 600 ms simulated save disables the button and shows a spinner. Leave during the delay and verify cleanup. Never time a real success message this way. |
| **S1.07** · 18–20, 26–27 | App · usePrivacyGuard · §4.3 | `usePrivacyGuard` `AppState` `currentState` `addEventListener` `useEffect` `remove` | Reveal a simulated balance. Send the app to the background and return. It stays masked through navigation. Test inactive, background and active states. Remount and count one live guard. |
| **S1.08** · 26–27 | Lab · Welcome card | `formatIDR` `toLocaleString` `useState` `setShowBalance` `setAppState` | Use id-ID to show Rp 15.750.000 and the OS label. Toggle, leave and return masked. Capture the synthetic TAPLUS example. BIONS keeps its exact decimal formatter. |

#### Session 2 Styling and the home screen

| ID and pages | Track and target | Functions, components and props | What the reviewer should see |
| --- | --- | --- | --- |
| **S2.01** · 4, 6–10 | App · Theme and ActionButton | `StyleSheet` `create` `backgroundColor` `fontSize` `fontWeight` `paddingHorizontal` `paddingVertical` `borderRadius` `borderWidth` `borderColor` | Change a theme token and check every consumer. Use unitless numbers, direct Text styles and a style array. Show that selected and disabled overrides work in both themes. |
| **S2.02** · 7–9, 23 | App · Home shortcuts | `flex` `flexDirection` `gap` `alignItems` `justifyContent` `minHeight` | Place a row in a column. Use flex 1 for the parent and equal children. Check four actions at 48 × 48 or larger with 16–20 side spacing. Enlarge text and verify a readable wrap. |
| **S2.03** · 9–10, 18, 22, 26 | Lab · QuickActionGrid / QuickActionRow | `COLORS` `SPACING` `map` `key` `onSelect` `setLastAction` | Map four synthetic actions to stable keys. Show Transfer, QRIS, Agen46 and Top-Up. Press each and check the last-action label. Use the course colours and spacing in this build. |
| **S2.04** · 13–15, 27 | App · Card and sheet styles | `Platform` `OS` `select` `shadowColor` `shadowOffset` `shadowOpacity` `shadowRadius` `elevation` `android_ripple` | Compare a physical or simulated iOS card with Android. Check shadows, Android ripple and iOS feedback. Check corners and overlays at large font sizes. |
| **S2.05** · 13–15 | App · Order entry and sheet footer | `KeyboardAvoidingView` `behavior` `useSafeAreaInsets` `useWindowDimensions` | Move focus to the bottom input and rotate. Record padding on iOS and the Android resize result. Keep the action above keyboard and system controls. |
| **S2.06** · 15, 22, 26 | App · Beranda research carousel | `ScrollView` `horizontal` `showsHorizontalScrollIndicator` `useWindowDimensions` `Math` `min` `marginRight` | Show short research cards in the list header. Recalculate width with Math.min and the available space. Scroll horizontally without taking over the vertical list. |
| **S2.07** · 18–20 | App · BalanceCard and OrderRow | `BalanceCard` `visible` `onToggle` `StatusBadge` `onPress` `numberOfLines` | Pass props down and events up. Show only the account suffix and hide the amount in visible and accessible text. Verify that one tap opens the intended detail, even with a long symbol label. |
| **S2.08** · 18–20, 22 | Lab · TransactionItem and CurrencyText | `TransactionItem` `formatIDR` `Math` `abs` `merchant` `channel` `date` `amount` | Render positive and negative whole-rupiah fixtures with sign and colour. Use Math.abs only after deciding direction. Keep long merchant text on one line. Display zero without a false debit. |
| **S2.09** · 21–22, 26–27 | App · RecentOrdersList · §4.4 | `FlatList` `data` `keyExtractor` `renderItem` `ListHeaderComponent` `ItemSeparatorComponent` `ListEmptyComponent` `contentContainerStyle` | Show a genuine empty list, then 100 simulated rows. Scroll, update and filter. Confirm stable IDs, bottom padding and no vertical nesting warnings. |
| **S2.10** · 22, 26–27 | Lab · HomeScreen and PromoCarousel | `HomeScreen` `FlatList` `ScrollView` `horizontal` `map` | Capture the full 15+ history before Lab 3. Include all four channels, a promo carousel and the card above the fold. Compare the eight Day 1 checks in §12.5. |
| **S2.11** · 11 | Option · NativeWind comparison | `className` | In a disposable variant, style the same ActionButton using utility classes and compare layout with StyleSheet. Keep one styling system in the main app. |

#### Session 3 Navigation and gestures

| ID and pages | Track and target | Functions, components and props | What the reviewer should see |
| --- | --- | --- | --- |
| **S3.01** · 6–7 | App · Order form and Orders tab | `useRef` `current` `focus` `returnKeyType` `onSubmitEditing` `scrollToOffset` `useCallback` | Next focuses the quantity input. Provide a visible Next action too. Reselect Orders to return to offset zero. Keep the item handler stable across unrelated edits. |
| **S3.02** · 8, 13–14, 18 | App · App.js and RootNavigator | `GestureHandlerRootView` `SafeAreaProvider` `NavigationContainer` `createNativeStackNavigator` `Navigator` `Screen` `screenOptions` `headerShown` | Use one gesture root and a single navigation container. Open order details above MainTabs. Returning preserves the selected tab with no second header. |
| **S3.03** · 14–15, 18 | App · MainTabs and headers | `createBottomTabNavigator` `tabBarIcon` `tabBarActiveTintColor` `tabBarInactiveTintColor` `Ionicons` `focused` `size` `color` `headerStyle` `headerTintColor` `headerTitleStyle` | Change tabs in light and dark themes. Check title contrast, active and inactive icons, visible labels and the correct route name. |
| **S3.04** · 18–20, 26–27 | Lab · MainTabs and TransactionDetail | `navigate` `params` `tx` `channel` `goBack` `presentation` `TransactionDetailScreen` | Reach Beranda, Mutasi, Lokasi and Profil. Show five recent rows and a full filterable 15+ list. Open a synthetic receipt from either list. Test missing tx, dynamic title, modal Transfer and Back. |
| **S3.05** · 19–21 | App · OrderDetailScreen and review sheet | `navigate` `params` `goBack` `options` `presentation` `useFocusEffect` `useCallback` | Send an ID only. Reject malformed IDs before fetching. Open and dismiss a modal. Refresh stale data once on return, detach on blur and test hardware Back. Never submit from a deep link. |
| **S3.06** · 9 | App · BalanceCard gesture | `GestureDetector` `useTapGesture` `numberOfTaps` `runOnJS` `onActivate` `onToggle` | Double tap the card surface to toggle once. A single tap there does nothing. Test the separate visible button and verify that the gesture cannot fire twice through nested targets. |
| **S3.07** · 9–10, 23 | App · SlideToConfirm · §6.4 | `GestureDetector` `usePanGesture` `onUpdate` `translationX` `onDeactivate` `canceled` `useSharedValue` `useAnimatedStyle` `transform` `translateX` `withSpring` `Animated` `scheduleOnRN` | Use the measured rail and one guarded handler for accessible button and slide. Below, exactly at and above 80 percent yield zero, zero and one confirmation. Interruption or backgrounding yields zero. Check reduced motion. |
| **S3.08** · 7, 10, 21, 26 | Lab · QuickTransferInputs and TransferModal | `useRef` `focus` `setAccountNo` `setAmount` `GestureDetector` `useFocusEffect` `scheduleOnRN` | Fill destination and amount. Cancel once and finish once. Capture one simulated action and one safe Beranda focus event per return. The modal remains separate from the BIONS order service. |
| **S3.09** · 9, 22–24 | Option · Gesture practice on a chart | `GestureDetector` | Exercise the long press and pinch concepts on synthetic data. Show a value and adjust zoom. Provide equivalent controls. Keep all gestures away from financial submission. |

#### Session 4 State and REST

| ID and pages | Track and target | Functions, components and props | What the reviewer should see |
| --- | --- | --- | --- |
| **S4.01** · 5–6, 25 | App · useUiStore · §9.1 | `create` `immer` `set` `useUiStore` `balanceVisible` `toggleBalance` `hideBalance` | Observe individual selectors. Change a nested compact-row preference and toggle visibility. Backgrounding hides amounts and leaves saved server preferences unchanged. |
| **S4.02** · 6–8 | Lab · useUiStore and useAuthStore | `setCurrency` `prefs` `currency` `compactRows` `setSession` `clearSession` `hasHydrated` `setHasHydrated` | Change the nested mock currency from USD back to IDR on a settings-only fixture and toggle compact rows. Log in, reload and sign out. Keep the user summary in memory and avoid changing the currency of BIONS amounts. |
| **S4.03** · 7–8, 18–20 | Lab · secureStorage and HydrationGate | `persist` `createJSONStorage` `partialize` `onRehydrateStorage` `expoSecureAdapter` `getItem` `setItem` `removeItem` `getItemAsync` `setItemAsync` `deleteItemAsync` | Persist only the mock token under the lab key. Confirm the course size budget, no login flash and recovery from a failed read, write or delete. Inspect sizes and outcomes only. |
| **S4.04** · 10–11 | App · AppQueryProvider · §9.2 | `QueryClient` `QueryClientProvider` `defaultOptions` `staleTime` `gcTime` `retry` `focusManager` `setFocused` `onlineManager` `setEventListener` `NetInfo` `addEventListener` `setOnline` | Test an old and a fresh read across loss of signal, reconnection and foreground. Count network calls and listener removals. Never replay a simulated order automatically. |
| **S4.05** · 12–13 | App · Mobile transport · §7.3 | `EXPO_PUBLIC_API_URL` `fetch` `headers` `status` `ok` `json` `JSON` `stringify` | Read the configured host from a phone. Send the authorised JSON request, handle success, empty body, malformed body and a server error safely. Send file bytes through the separate upload path. |
| **S4.06** · 12, 14–15, 20–21 | Lab · apiClient and AppRouter | `request` `useAuthStore` `getState` `get` `post` `performSafeLogout` `clearSession` `clear` `AuthStack` `RootNavigator` | Send a mock bearer token through the shared lab client. Terminal 401 and explicit logout each remove private state and cached responses. Back cannot reopen the dashboard. |
| **S4.07** · 14, 25–27 | App · Orders read · §9.4 | `useQuery` `queryKey` `queryFn` `isPending` `isError` `error` `isRefetching` `refetch` `RefreshControl` `refreshing` `onRefresh` | Show loading, stop the test server, recover with Coba Lagi, trigger an empty result and pull to refresh. Keep old rows visible during a same-owner refresh. |
| **S4.08** · 15, 25–26 | Lab · useLoginAndTransfer.js | `useLoginMutation` `useTransferMutation` `useQueryClient` `useMutation` `mutationFn` `mutate` `isPending` `onSuccess` `invalidateQueries` | Require consent, mask the password and sign in. Submit one mock transfer. Capture a fresh dashboard GET after success and no transfer on cancellation. |
| **S4.09** · 15, 18–23 | App · Login, verification and sign-out · §§8–10 | `useMutation` `mutate` `isPending` `invalidateQueries` `clear` `getItemAsync` `setItemAsync` `deleteItemAsync` | Test MOBILE login, device challenge, cold boot, guarded confirmation and user change. Show scoped invalidation, cleared cache and Back after terminal expiry. Run P13–P20 as applicable. |

#### Session 5 Location and maps

| ID and pages | Track and target | Functions, components and props | What the reviewer should see |
| --- | --- | --- | --- |
| **S5.01** · 6–7, 10–14, 25 | App · LocationScreen and useUserLocation | `useUserLocation` `requestLocation` `useCallback` `useState` `setCoords` `setStatus` `requestForegroundPermissionsAsync` `getCurrentPositionAsync` `Accuracy` `Balanced` `latitude` `longitude` | Open Help → Lokasi simulasi. Show the explanation first. Test Allow, Deny, timeout, services off and rapid exit with synthetic coordinates. Keep the Jakarta fallback useful and labelled. |
| **S5.02** · 12–14, 27 | App · Permission recovery | `Linking` `openSettings` | When permission is blocked, open Settings only on a tap. Recheck on return. Revocation clears the old location and the user dot. Never ask for background access. |
| **S5.03** · 18–20, 25 | App · geoDistance.js and category chips | `useMemo` `getDistanceKm` `filterAndSortLocations` `PI` `sin` `cos` `atan2` `sqrt` `filter` `map` `sort` | Use one result for pins and rows. From Jakarta, check 8, 2, 3 and 3 points for Semua, Cabang, ATM and Agen46. A1 is first overall at 0,0 km. Hide the card when filtered out. |
| **S5.04** · 6, 9, 19, 25 | App · BranchMap with the Leaflet adapter | `WebView` `useMemo` `source` `html` `JSON` `stringify` `map` `setView` `tileLayer` `forEach` `circleMarker` `addTo` `on` `postMessage` `onMessage` `nativeEvent` `data` `find` `setSelected` | Use a reviewed local map with fictional points. Select a visible pin, forge an unknown ID in a test and try an old filtered ID. Only the valid selection opens a native card. A tile failure leaves the list usable. |
| **S5.05** · 18, 21, 25–27 | App · Branch card and openDirections.js | `openExternalDirections` `encodeURIComponent` `Platform` `select` `Linking` `canOpenURL` `openURL` `Alert` `alert` | Display category, hours, origin and distance. Tap Buka Rute with a label containing spaces. Test native handoff, HTTPS fallback and no handler. Keep the destination synthetic. |
| **S5.06** · 7, 10, 15, 18 | Option · NativeBranchMap and BranchMarkers | `MapView` `recenter` `initialRegion` `latitudeDelta` `longitudeDelta` `showsUserLocation` `absoluteFillObject` `animateToRegion` `Marker` `coordinate` `title` `description` `pinColor` `onPress` `tracksViewChanges` `onRegionChangeComplete` | In a development build, recenter the map, select a marker and compare the card with the default adapter. Check permission-gated user dot, explicit map size and one debounced update after panning. |
| **S5.07** · 8–10 | Option · MapboxBranchScreen | `Mapbox` `setAccessToken` `MapView` `Camera` `centerCoordinate` `zoomLevel` `PointAnnotation` `coordinate` | In a separate custom build, use the scoped public token, longitude first and one synthetic annotation. Show the selected ID and verify no secret download token reaches the phone. |
| **S5.08** · 7–10, 22–27 | Proof · Map configuration · §§13.1 and 13.6 | Review the evidence | Check build settings, provider limits, visible attribution and fictional data. Record Allow and Deny on a phone or emulator. Compare the six map criteria and identify the actual renderer tested. |

#### Session 6 Firestore goals

| ID and pages | Track and target | Functions, components and props | What the reviewer should see |
| --- | --- | --- | --- |
| **S6.01** · 5–9, 25 | Lab · firebaseConfig.js | `initializeApp` `getApps` `getApp` `getFirestore` `getAuth` `ensureAnonymousSession` `currentUser` `signInAnonymously` | Use a training Firebase project. Open Goals twice and Fast Refresh. Confirm one default app and one in-flight sign-in. Reload with a different UID and demonstrate isolation. |
| **S6.02** · 9 | Option · Persistence comparison | `initializeAuth` `getReactNativePersistence` `AsyncStorage` | In a disposable Firebase-only exercise compare reload identity with the in-memory path. Choose one auth setup per build. Use the SDK-supported adapter and synthetic learners only. Keep BIONS credentials out of this exercise. |
| **S6.03** · 11–12, 19 | Lab · Create goal modal | `createGoal` `trim` `Number` `isNaN` `isSafeInteger` `collection` `addDoc` `serverTimestamp` | Reject blank text, NaN, decimal, zero, scientific notation and unsafe inputs. Create one goal and check its generated ID, owner, initial zero and server time. |
| **S6.04** · 13, 18–19 | Lab · Goals summary and filter | `buildUserGoalsQuery` `query` `where` `orderBy` `limit` `fetchGoalsOnce` `getDocs` `docs` `data` `map` | Open a read-once summary while live mode is closed. Compare all and category results. Verify owner filter, newest-first order and a limit of 25. Distinguish missing index from denied permission. |
| **S6.05** · 13–14, 19, 25–27 | Lab · GoalsScreen and useGoalRows | `subscribeUserGoals` `onSnapshot` `onData` `onError` `useEffect` `unsubscribe` `setView` | Edit a permitted synthetic document from the Console. Record actual screen latency against the under-one-second target. Switch category, leave and re-enter ten times. Count one active listener and zero after exit. |
| **S6.06** · 15, 19 | Lab · Rename and progress actions | `renameGoal` `topUpGoal` `doc` `updateDoc` `increment` | Rename one goal without changing progress. Add Rp 500.000 exactly once, check the bar and reject a blank rename. Verify the Rules deny a combined rename and top-up. |
| **S6.07** · 15, 19, 25 | Lab · Delete confirmation | `confirmDeleteGoal` `Alert` `alert` `onPress` `removeGoal` `deleteDoc` | Cancel Hapus once. The row remains. Confirm once. Exactly one document disappears. Simulate denial and display a safe error. Keep CRUD calls inside goalService.js. |
| **S6.08** · 18–21, 25–27 | Proof · Firestore Rules and UI · §§14.4–14.6 | Review the evidence | Record the two-learner permission tests, invalid fields, modified owner, broad list, missing login, empty, loading, error and recovery. Demonstrate phone-to-Console and Console-to-phone changes. Review all six checks. |

#### Session 7 Testing and build

| ID and pages | Track and target | Functions, components and props | What the reviewer should see |
| --- | --- | --- | --- |
| **S7.01** · 4–7, 25–27 | Proof · DevTools and defect log · §15.1 | Review the evidence | Locate and fix the missing 401 handling, list overflow or missing key, and listener leak. For each attach cause, file, reproduction and passing regression. Check all tabs, Hermes, source maps, Network and native log triage. |
| **S7.02** · 9–10, 25 | Proof · BalanceCard.test.jsx | `test` `userEvent` `setup` `render` `screen` `getByText` `getByLabelText` `press` `expect` `toBeOnTheScreen` | Run the controlled balance test. Show Rp 12.500.000, press Sembunyikan saldo and check that both the visual and accessible amount disappear. |
| **S7.03** · 9–10, 25 | Proof · TransferScreen.test.jsx | `render` `getByPlaceholderText` `type` `press` `getByText` `toHaveBeenCalled` | Enter 900000 against 500000. Check the local rejection and prove zero API calls. Use both a visible label and the classroom placeholder. |
| **S7.04** · 9–10, 25 | Proof · Transfer error test | `jest` `spyOn` `mockRejectedValueOnce` `findByText` `toBeOnTheScreen` `restoreAllMocks` | Enter 100000 against 5000000. Reject the first mock request and verify the banner and recovery control. Count one failed call. Restore the mock and run the suite again. |
| **S7.05** · 9, 11–15, 25–27 | Proof · Mobile package and build config | `jest-expo` `versionCode` `adaptiveIcon` `development` `preview` `production` `buildType` `autoIncrement` | Check test scripts, name, slug, icon, splash, unique package and actual version code. Verify all three build profiles, npm tests, Expo dependency check and Doctor on the same commit. |
| **S7.06** · 13–15, 24–27 | Proof · QA build and release log | Review the evidence | Install a preview APK and cold-start it with Metro stopped, or label the mentor-approved fallback and its limitations. Record the build and API revision. Recheck readiness before the capstone. |
| **S7.07** · 17–23 | Proof · Play readiness exercise | Review the evidence | Explain APK versus AAB, upload versus app signing, account verification, target SDK, permissions, privacy disclosures and staged rollout. Record what still needs approval. No public release is needed for the course. |

#### Session 8 Mobile integration and review

| ID and pages | Track and target | Functions, components and props | What the reviewer should see |
| --- | --- | --- | --- |
| **S8.01** · 4–8, 11, 17 | App · Session and two data operations | `useMutation` `useQuery` `RefreshControl` | From a phone reach one agreed Express build. Verify login and two distinct authenticated reads, Accounts and Orders. Check DTO units, nulls and IDs against the contract. Record gateway mode separately. |
| **S8.02** · 9–10, 17, 20 | App · Full phone and browser journey | `useQuery` `onRefresh` `clear` | Sign in, refresh, open an order, compare the same ID and version on web, try the locator with GPS denied, sign out and press Back. Repeat with a failed read and empty results. Demonstrate a guarded paper action on a supported build. |
| **S8.03** · 9–12, 15–17 | Proof · Sprint 1 and both readiness audits | Review the evidence | Record the 75-minute integration tasks, owners and mentor intervention. Score the two readiness audits once. Check offline recovery, terminal 401, synthetic data and redacted logs. |
| **S8.04** · 18–22 | Proof · Sprint 2 and rehearsal | Review the evidence | Check mirroring and complete the 35-minute sprint. Freeze at minute 20, rerun tests and Doctor, prepare a 60-second backup and rehearse the five-minute demo. Keep the recording separate from live proof. |
| **S8.05** · 23–26 | Proof · Live review and feedback · §§16.5–16.6 | Review the evidence | Record the five rubric scores, two minutes of questions and three real follow-ups with owners and dates. Keep this score distinct from the implementation checklist and the CP3 web submission. |
| **S8.06** · 27–30 | Proof · Roadmap review · §16.6 | Review the evidence | Walk through the eight follow-up study areas. Record the JavaScript decision, what to defer and the reasons. No architecture migration is required to complete this review. |

### 12.9 Record and check evidence

**A simple review process** — Pick a row before coding. Put its ID in the change description. Connect the function to a reachable action and trace the call from the screen through the service or platform adapter. Exercise the success and failure cases in that row. Have a second person compare the observed result against the expected behaviour. Record the build, source path, test or recording, what happened and who reviewed it. If the behaviour fails, keep it open or blocked. Recheck affected rows after changes.

**Example for S3.07** — Capture one continuous run of the confirmation slide. A reviewer should be able to match each movement to an event count. The following table gives expected outcomes only.

| Action | Expected new confirmations |
| --- | ---: |
| Release at 79% or exactly 80% | 0 |
| Release at 81% with valid review and connection | 1 |
| Interrupt at 90% or switch apps mid-slide | 0 |
| Press the accessible alternative twice rapidly for one reviewed intent | 1 |

**Offline helper.** Place `BIONS-Mobile-Session-Check.mjs` at the common project root. Use Node 24. The helper requires no package installation. It creates a local record of the checks below and does not change app source. Manual review using the tables is also possible.

```sh
node BIONS-Mobile-Session-Check.mjs list 3
node BIONS-Mobile-Session-Check.mjs init
node BIONS-Mobile-Session-Check.mjs check 3
node BIONS-Mobile-Session-Check.mjs check
node BIONS-Mobile-Session-Check.mjs check --all
```

`init` creates `mobile-session-evidence.json` once. All 66 rows start open. The default review uses the 61 App, Lab and Proof rows in this proposed plan. **Use `--all` for the complete teaching review**, including the five separate alternatives. Add a session number to review a single session. These are implementation checks, separate from the course scores. Where the guide names a suggested screen or a function alias, preserve the behaviour and explain any difference.

| Field in each JSON record | How to fill it in |
| --- | --- |
| `source` | List the actual code files as relative paths from the project root. Include both the definition and the calling screen or test, plus the HTML shell for Leaflet. For a review with no code names, the list may be empty. |
| `evidence` | List separate, nonempty local files. Use a redacted test report, device recording or a review note containing the privately stored evidence reference. Do not include passwords, tokens, customer data or actual GPS positions. |
| `observed`, `build`, `reviewer` | Write what happened, including counts and the device or test environment. Give the reviewed commit or build and the reviewer. Keep private files out of a public repository. |
| `status` | Use `open` or `blocked` until the reviewer confirms the result. Set `reviewed` only after they check the source and evidence. |
| `adaptation` | Explain an SDK difference, renamed function or replacement renderer and link its equivalent test. Missing original names remain flagged for separate review. Do not add dead imports or comments to turn a row green. |

**Interpret the output carefully.** The helper checks file presence, recorded fields and spelling of the listed names in the supplied source files. Imports, comments and strings can match names. A recorded row is a review record. Only the actual test or observed interaction can show that a method ran correctly. A missing name may be an alias. Resolve it in review. Exit codes are 0 for complete records in the selected scope, 1 for outstanding checks and 2 for a usage or file error. A passing record check never replaces the native suite, the two-client checks in §17, or a real phone demonstration.

### 12.10 Read the slide examples alongside the app

Some slides give a local variable, prop or example a different name from the next slide. Use the same behaviour once, document the mapping and test the visible result.

| Slide names | How to implement them |
| --- | --- |
| S1 pp. 16, 19, 23, 27 · `setNote`, `setSaving`, `setAppStatus`, `setIsBalanceVisible`, `setAppState`, `setShowBalance` | Use the note exercise in §4.5. In the lab the last two state setters control the OS label and balance. In BIONS use `setOsState` and `hideBalance` through `usePrivacyGuard`. `subscription.remove()`, `sub.remove()` and `change.remove()` release their respective listeners. Implement the `ValidCard` behaviour and test zero with `Boolean(count)` or `count > 0`. Keep `BrokenCard` as a negative example. |
| S2 pp. 9–10, 15, 18–22 · `QuickActionRow`, `PromoBanner`, `CurrencyText`, `SectionHeader`, `setVisible` | A quick-action row forms the grid. PromoBanner is one responsive item in PromoCarousel. Map the lab's `accountName`, `maskedNo`, `balance`, `visible` and `onToggle` onto §5's label and amount contract. `isVisible` and `onToggleVisibility` are alternate prop names. CurrencyText becomes MoneyText. Use `useWindowDimensions` for resizing. `Dimensions.get` illustrates the limitation of a static measurement. |
| S3 pp. 7–10, 12–22 · `setAccountNo`, `setAmount`, `BasicStack`, `DoubleTapCard`, `loadAccountSummary` | Wire both controlled inputs in `QuickTransferInputs`. Start from a simple stack, then use the final `RootNavigator`. Double tapping the controlled card runs the same toggle as the visible button. Refresh stale data using the query in §9.4. `navigation.navigate` and `route.params` take the place of the browser's `useNavigate` and `useParams`. For the course's Gesture Handler 3 examples use `onActivate` and `onDeactivate` in place of older `onStart` and `onEnd` names. |
| S4 pp. 6–15, 20–21 · `useSettingsStore`, `useUiStore`, `setCurrency`, `setHasHydrated` | Put mock settings in one UI store. Demonstrate `setCurrency` with IDR on the exercise. Use `set` with Immer for `prefs.currency` and `prefs.compactRows`. Use the lab gate and separate storage keys. `getItem`, `setItem` and `removeItem` wrap the three SecureStore calls. Use `gcTime` and `isRefetching` in the course query version. |
| S5 pp. 14–21 · `setCoords`, `setStatus`, `setSelected`, `recenter`, `toRad` | These update the current origin, status and selected ID in §13. The helper `rad` implements `toRad`. Map selection uses one ID across all adapters. Pass the selected point and native dependencies to the direction helper in §13.7. |
| S6 pp. 9, 12–15, 18–19 · `readGoals`, `subscribeGoals`, `addSavingsProgress`, `setGoals`, `setLoading`, `setError` | `fetchGoalsOnce` wraps `getDocs`. `subscribeUserGoals` wraps `onSnapshot` and forwards `onData` and `onError`. `setView` publishes rows and loading or error together. `topUpGoal` implements the fixed increment. `renameGoal` performs the other update. Use `getAuth` for the main exercise. Trial `initializeAuth` with `getReactNativePersistence(AsyncStorage)` only in a separate synthetic build, without calling `getAuth` first. |
| S7 pp. 9–10, 12–15 · runner and example differences | A placeholder query exercises the slide example. A label query checks accessibility. Use `jest.spyOn` and `mockRejectedValueOnce` for a single failure. Check `transformIgnorePatterns` only if a package needs transformation. Review `icon.png`, `adaptive-icon.png`, `splash-icon.png`, `adaptiveIcon.foregroundImage`, `backgroundColor`, `resizeMode` and the actual resolved configuration. |
| S8 pp. 6–8, 17, 20, 28 · other stacks and later study | Share BIONS's verified JSON mapping, keep the classroom gateway clearly labelled and record its limitations. Keep Express, Oracle and JavaScript. Compare Expo Router, bare native setup and future tooling as learning topics. No duplicate router or TypeScript migration is part of this build. |

**Keep the examples that demonstrate bugs in the test plan.** Rendering a raw string inside View, scrolling a full history through `transactions.map`, polling with an uncleared `setInterval`, logging tokens, leaving a listener mounted or using open Firestore Rules would make the app less reliable. Reproduce the symptom with synthetic data in an isolated test where useful. Implement and verify the fix.

## 13. Maps and location

**Session 5 · Lab 5 · 60 minutes**  
A customer wants to find a service point while learning how to use the app. The location screen must be useful even when the customer declines GPS access. In the classroom, replace the Lokasi placeholder from Lab 3. In the BIONS demo, add **Profil → Bantuan → Lokasi layanan (simulasi)**. This is a proposed support route. Keep the four primary trading tabs intact. No branch visit, GPS permission or cloud account is needed to place a simulated order.

### 13.1 Choose a map renderer

A renderer draws the map. The screen owns the filters, selected ID, permission state and bottom card. Keep them independent so changing the renderer does not change the user flow.

| Option | Where it fits | What to prepare |
| --- | --- | --- |
| Leaflet and OpenStreetMap in `react-native-webview` | Recommended classroom path for Expo Go. Only the map lives in the WebView. | Use reviewed HTML and scripts, an approved tile service, visible attribution and a fallback list. Normal online tiles require a connection. |
| `react-native-maps` | Native Google Maps on Android, Apple Maps or configured Google Maps on iOS. | Check the installed Expo SDK. Some Expo Go versions include this package. Use a development build to test your own native keys, plugins and signed binary. |
| `expo-maps` | An Expo native alternative for Google Maps on Android and Apple Maps on iOS. | Check the SDK's current platform support and API. Plan a development build for the native configuration. |
| `@rnmapbox/maps` | Custom vector styling, clustering or a later offline-map requirement. | Native dependencies and a custom build. Keep runtime and build credentials separate. Check the provider's licence and offline terms. |

Install the classroom dependencies in the lab app. The optional native path uses `npx expo install react-native-maps` instead of a WebView renderer. Avoid adding all four renderers to one binary.

```sh
npx expo install expo-location react-native-webview
npx expo install --check
npx expo start -c
```

For a native build, add the provider plugin in `app.config.js` or `app.json` and preserve existing plugins. With the supported `react-native-maps` plugin, configure `androidGoogleMapsApiKey` from build configuration. Enable only the intended Google Maps SDK. Configure `expo-location` with a clear `locationWhenInUsePermission`. Rebuild with the development profile after native changes. A Metro refresh cannot add missing native code.

**Credential and cost checks**

- Restrict the Android Maps key by package name, signing certificate SHA-1 and allowed APIs. Verify the correct signing identity for development, preview and Play-signed builds. Use bundle restrictions for iOS. Set quotas, usage alerts and a named owner.
- A Mapbox `pk.` token is a scoped runtime token. Keep any required `sk.` download token with downloads-only access in protected build settings such as `RNMAPBOX_MAPS_DOWNLOAD_TOKEN`. Verify the installed plugin's configuration. Never place this secret in JSX, public Expo values, application extras, Git or logs. Revoke an exposed secret.
- A public Expo variable can be read from the bundle. Keeping a key out of Git is only part of the control. Review the final bundle and native configuration.
- Respect tile provider usage limits and preserve attribution, including when the bottom card opens. Public OpenStreetMap tiles have a usage policy. Avoid bulk downloads and prefetching. Network requests for map tiles can reveal the viewed area even when distance is calculated locally.

### 13.2 Build one list of locations

| File | Job |
| --- | --- |
| `src/data/syntheticBranches.js` | Eight or more fictional Jakarta points with stable string IDs, types, names, hours and coordinates. |
| `src/hooks/useUserLocation.js` | Foreground permission, bounded wait, fallback and active origin. |
| `src/utils/geoDistance.js` | Pure JavaScript distance and sorting. Share this file with web if the feature is adopted there. |
| `src/components/organisms/BranchMap.jsx` | Adapter receiving `origin`, `branches`, `selectedId`, `onSelect(id)` and `allowUserDot`. |
| `src/screens/LocationScreen.jsx` | Rationale, category chips, map, accessible list and native detail card. |
| `src/utils/openDirections.js` | Build a destination link after the user taps **Buka Rute**. |

The following fictional points are test fixtures. Label the entire set **Lokasi simulasi**. Never present them as verified bank locations or advise travelling to them.

```js
const points = [
  ['C1', 'Cabang', -6.2100, 106.8240],
  ['C2', 'Cabang', -6.1950, 106.8340],
  ['A1', 'ATM',    -6.2088, 106.8229],
  ['A2', 'ATM',    -6.1990, 106.8110],
  ['A3', 'ATM',    -6.2210, 106.8320],
  ['G1', 'Agen46', -6.2120, 106.8190],
  ['G2', 'Agen46', -6.2180, 106.8420],
  ['G3', 'Agen46', -6.1920, 106.8220]
]

export const syntheticBranches = points.map(([id, type, lat, lng]) => ({
  id, type, lat, lng,
  name: type + ' Simulasi ' + id,
  hours: type === 'ATM' ? '24 jam' : '08.00–15.00 WIB'
}))
```

For the classroom map, label Cabang in teal `#006885`, ATM in navy `#1D3D70` and Agen46 in orange `#F15A22`. Pair colour with a distinct icon and text. On BIONS, use the theme from section 5 for chips, buttons, sheets, selected state and accessible labels. Check both light and dark maps. One filtered list must drive markers, rows and the selected card.

### 13.3 Ask at the moment of use

1. Open the screen in `idle` using the example origin `{ latitude: -6.2088, longitude: 106.8229 }`. Show “Gunakan lokasi saat ini untuk mencari titik layanan terdekat. Anda juga bisa memakai lokasi contoh di Jakarta.” Offer **Gunakan lokasi saya** and **Pakai lokasi contoh**.
2. Only after the first choice, enter `loading` and call `Location.requestForegroundPermissionsAsync()`. No prompt on splash, login or first tab mount. There is no need for background location.
3. If permission is granted, request one reading with `Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })`. Validate both coordinates. Use the reading only while needed. For assessment use a simulated GPS position, for example Android Emulator → Extended Controls → Location.
4. On denial, use `denied`. If the user cannot be prompted again, offer **Buka Pengaturan** through `Linking.openSettings()`. If GPS is disabled, throws or takes too long, use `unavailable`. Let the user browse immediately. Stop waiting after a short configurable timeout and ignore a later result from the old request.
5. Label the origin “Jarak dari titik contoh Jakarta” for every fallback. Only show a user dot after a valid permission and position. On return from Settings, recheck permission before using any previous position. Clear coordinates and stale requests on exit, sign-out or revocation.

Keep exact locations out of analytics, request paths, persisted stores, Firestore and screenshots. When permission is refused, do not re-prompt in a loop. For a recorded demo, stay with simulated input or the Jakarta fallback.

### 13.4 Calculate a straight-line distance on the device

Haversine estimates the shortest distance over the Earth's surface between two points. The result is in kilometres. A driving route can be longer. Convert degrees to radians and clamp rounding errors before taking square roots.

```js
const rad = degrees => degrees * Math.PI / 180

function validPoint(p) {
  return Number.isFinite(p?.latitude) && Math.abs(p.latitude) <= 90 &&
    Number.isFinite(p?.longitude) && Math.abs(p.longitude) <= 180
}

export function getDistanceKm(a, b) {
  if (!validPoint(a) || !validPoint(b)) throw new Error('INVALID_POINT')
  const dLat = rad(b.latitude - a.latitude)
  const dLng = rad(b.longitude - a.longitude)
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) *
    Math.sin(dLng / 2) ** 2
  const x = Math.min(1, Math.max(0, h))
  return 2 * 6371 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x))
}

export function filterAndSortLocations(rows, category, origin) {
  return rows
    .filter(row => category === 'Semua' || row.type === category)
    .map(row => ({
      ...row,
      distanceKm: getDistanceKm(origin, { latitude: row.lat, longitude: row.lng })
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm || a.id.localeCompare(b.id))
}
```

Validate incoming rows once at the adapter boundary. Use `useMemo` with the list, category and origin as dependencies. Sort using the full result. Format one decimal with the Indonesian locale for display. From the fallback point, **Semua** returns eight records, **Cabang** two, **ATM** three and **Agen46** three. A1 should appear first at 0.0 km, shown as **0,0 km**. When a filter removes the selection, close its card.

### 13.5 Select a pin and open directions

- **Native map.** Give the parent and map a real height or `flex: 1`. Set `initialRegion` once. The lesson uses deltas of 0.06. For recentering, call `animateToRegion` on a map ref with deltas of 0.04 and about 600 ms when motion is allowed. Use an immediate change for reduced motion. Pass `{ latitude, longitude }` to MapView and `[longitude, latitude]` to Mapbox.
- **Pins.** Use stable IDs. Emit the selected ID on press. After a custom Android marker finishes rendering, reduce unnecessary redraws with `tracksViewChanges={false}` where supported. For larger sets, cluster or limit the visible points. Debounce work after movement ends. Avoid external calls on every frame.
- **Leaflet bridge.** Feed a reviewed local HTML shell only the allowed map fields. The map sends `window.ReactNativeWebView.postMessage(String(id))`. Native `onMessage` must match `event.nativeEvent.data` to a currently visible ID. Ignore unknown IDs. Avoid interpolating untrusted text into executable HTML. Restrict navigation, keep credentials away from the bridge and show the native list if tiles fail.
- **Bottom card.** Show name, category badge, hours, distance with origin, a close action and **Buka Rute**. Provide the same action from a list row. Make sure the card clears the bottom safe area.
- **Directions.** Validate the destination coordinates, encode the label and use `Platform.select` with Apple Maps or Android `geo:`. Check `Linking.canOpenURL` where configured. If this fails, try `Linking.openURL` with `https://www.google.com/maps/dir/?api=1&destination=LAT,LNG`. Supply only the selected destination. If no handler works, show an accessible explanation and keep the map open. In the exercise, verify the handoff and stop before travel.

### 13.6 Lab 5 work plan and checklist

Spend **15 minutes** on the permission hook and explanation, **25 minutes** on the map, eight pins, filters and distance, and **20 minutes** on the card, directions and separate Allow and Deny runs. Also test services off, unavailable tiles, rapid navigation away and permission revoked from Settings.

Source — Session 5 p. 27. Save results against the exact build. Each row starts unverified.

| Weight | Evidence required |
| ---: | --- |
| 20% | Full map renders without a blank area. Each category has a distinct pin. |
| 15% | All four chips update pins and distances together. |
| 15% | Tapping a pin shows the correct card. Buka Rute opens the intended map destination. |
| 20% | The benefit is explained before the foreground permission prompt. |
| 15% | Denial keeps the Jakarta fallback usable without a crash. |
| 15% | No hardcoded map keys or build secrets in JSX. All recorded coordinates and points are synthetic. |
| **100%** | **Six checks** |

### 13.7 Exercise the map methods from Session 5

**Default for this guide** — In `ExpoGoLeafletMap` create the reviewed Leaflet shell once. Use `useMemo` to derive a small allowlisted point list for the selected category. Send it as data using `JSON.stringify`. The sample below belongs inside that shell. It expects Leaflet as `L`, a container called `m`, an approved tile URL with its attribution and trusted, prevalidated synthetic points. Use the example origin in a recorded demo.

```js
function mountMap(L, origin, tileUrl, attribution, points, bridge) {
  const map = L.map('m').setView([origin.latitude, origin.longitude], 13)
  L.tileLayer(tileUrl, { attribution }).addTo(map)
  const colors = { Cabang: '#006885', ATM: '#1D3D70', Agen46: '#F15A22' }
  points.forEach(point => {
    L.circleMarker([point.lat, point.lng], {
      radius: 9, fillColor: colors[point.type], color: '#FFFFFF',
      weight: 2, fillOpacity: 1
    }).addTo(map).on('click', () => bridge.postMessage(String(point.id)))
  })
  return () => map.remove()
}
```

Pass `window.ReactNativeWebView` as the bridge. On refresh remove the old map before mounting into the same container, or update a marker layer in place. Do not evaluate a message as JavaScript. In React Native, validate the message against the currently displayed set.

```js
export function selectVisiblePoint(event, branches, onSelect) {
  const id = event?.nativeEvent?.data
  if (typeof id !== 'string' || id.length === 0) return false
  const hit = branches.find(point => point.id === id)
  if (!hit) return false
  onSelect(hit.id)
  return true
}
```

Bind `onMessage={event => selectVisiblePoint(event, visible, setSelected)}` to `WebView`. The native parent derives the card from the selected ID. The same list and selected ID drive the two alternative exercises.

| Exercise | Calls and settings to demonstrate | What to observe |
| --- | --- | --- |
| Native Google or Apple map, pp. 7, 15, 18 | In `NativeBranchMap` give `MapView` a real parent size, `StyleSheet.absoluteFillObject`, `initialRegion` and a ref. Set `showsUserLocation` only when permitted. `BranchMarkers` maps `Marker` with `coordinate`, `pinColor`, `title`, `description` and `onPress`. | Recenter with `mapRef.current?.animateToRegion(region, 600)`. A completed pan triggers `onRegionChangeComplete` once the view settles. No directions request belongs in `onRegionChange`. Confirm the same synthetic ID and card. |
| Mapbox, pp. 8–10 | In a separate development build, call `Mapbox.setAccessToken` with the scoped public value. Combine `Mapbox.MapView`, `Mapbox.Camera` with `centerCoordinate` and `zoomLevel`, and `Mapbox.PointAnnotation` with `id` and `coordinate`. | Use `[106.8229, -6.2088]` for Jakarta. The annotation and the list select the same point. Check the provider configuration for the installed plugin. A download secret stays in build infrastructure. |

The course names `EXPO_PUBLIC_GOOGLE_MAPS_KEY` and `EXPO_PUBLIC_MAPBOX_TOKEN` for client-visible settings. Review `androidGoogleMapsApiKey`, the plugin list and `locationWhenInUsePermission` on the appropriate target. The slide's `RNMapboxMapsDownloadToken` setting is build-only if required by the selected plugin.

**Test the directions button.** Place the following function beside `validPoint` in the exercise, or export that validator from `geoDistance.js`. Inject React Native's `Linking`, `Platform` and `Alert`. Call it only after pressing **Buka Rute**. A successful handoff proves that a handler opened. It does not establish that a bank exists at the synthetic destination.

```js
export async function openExternalDirections(point, { Linking, Platform, Alert }) {
  const lat = point?.lat
  const lng = point?.lng
  if (!validPoint({ latitude: lat, longitude: lng })) return false
  const label = encodeURIComponent(point.name || 'Lokasi simulasi')
  const nativeUrl = Platform.select({
    android: 'geo:' + lat + ',' + lng + '?q=' + lat + ',' + lng + '(' + label + ')',
    ios: 'maps:0,0?q=' + label + '&ll=' + lat + ',' + lng
  })
  const fallback = 'https://www.google.com/maps/dir/?api=1&destination=' + lat + ',' + lng
  try {
    if (nativeUrl && await Linking.canOpenURL(nativeUrl)) {
      await Linking.openURL(nativeUrl)
      return true
    }
  } catch {
    // A failed native handler can still allow an HTTPS destination.
  }
  try {
    await Linking.openURL(fallback)
    return true
  } catch {
    Alert.alert('Peta tidak dapat dibuka', 'Pilih lokasi lain atau coba lagi.')
    return false
  }
}
```

## 14. Firestore savings goals

**Session 6 · Lab 6 · 60 minutes**  
Build **Target Tabungan** in the isolated wondr Mini classroom app. Create a fictional goal, increase progress, see a live update from the Firebase Console and delete it with confirmation. This covers create, read, update and delete, often called CRUD.

**Keep BIONS on one backend.** Firestore is a separate classroom service for planning data. A goal such as “Dana Darurat” does not represent cash. The **+Rp500rb** button changes only a fictional progress value. Never use it to call a transfer, buy an instrument, change buying power or copy trading data into Firebase. In BIONS both views continue to use Express and Oracle for all account and trading operations. The same listener pattern can be studied for synthetic queue or help-ticket updates. Real support messages stay in the authorised BIONS service.

### 14.1 Configure an isolated project

1. Use an instructor sandbox or a separate training project. Confirm the approved region before creating Firestore. The course illustrates Jakarta `asia-southeast2` and Singapore `asia-southeast1`. Region selection belongs to the project owner.
2. Create Cloud Firestore with restricted access and enable **Authentication → Sign-in method → Anonymous**. Register a Firebase Web app for the modular JavaScript SDK. The alternative `@react-native-firebase` uses native modules and a development build for features such as native messaging and crash reporting.
3. Run `npx expo install firebase` in the lab only. Follow the selected Expo SDK's Firebase version requirement. Use modular imports. Keep actual environment files out of Git, provide a placeholder example and restart Metro with `npx expo start -c` after changes.
4. Use public settings for the Firebase Web app identifiers. Never ship a service-account credential or admin key. A Firebase API key identifies the project. Authorisation depends on authentication and enforced Firestore Rules.
5. Keep the Firebase learner UID separate from the BIONS customer ID. An in-memory anonymous session can change on a full reload. The old goals should then stay hidden. Do not work around this by disabling rules or reading every learner's documents.

```js
// Lab only, src/services/firebaseConfig.js
import { getApp, getApps, initializeApp } from 'firebase/app'
import { getAuth, signInAnonymously } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
}
// The last two identifiers illustrate the full class config. They are optional here.
if (![config.apiKey, config.authDomain, config.projectId, config.appId].every(Boolean)) {
  throw new Error('MISSING_FIREBASE_LAB_CONFIG')
}
const app = getApps().length ? getApp() : initializeApp(config)
export const db = getFirestore(app)
export const auth = getAuth(app)

let signingIn
export async function ensureAnonymousSession() {
  if (auth.currentUser) return auth.currentUser
  signingIn ??= signInAnonymously(auth)
    .then(result => result.user)
    .finally(() => { signingIn = undefined })
  return signingIn
}
```

This example assumes a single default app and a lab-only sign-in flow. Reuse the existing Firebase app on Fast Refresh. Before attaching a listener, await authentication and check that the screen is still active. On sign-out, invalidate outstanding work, detach listeners, clear private rows and end the Firebase session. Guard against a late sign-in completing after sign-out. Do not pass a BIONS bearer token to Firebase.

### 14.2 Define the document once

A collection groups related documents. A document is one record identified by its own ID. Fields hold the record's values. Use the collection `savings_goals` and let `addDoc` generate the document ID.

| Field | Classroom example | Validation |
| --- | --- | --- |
| `title` | Dana Darurat | Trim whitespace. Require 1–60 characters and reject blank text. |
| `category` | Darurat | Use a known category. `Semua` is a filter, never a stored value. |
| `targetAmount` | 15000000 | Positive whole rupiah. This sample caps the target at 10¹² to keep arithmetic within a safe range. |
| `currentAmount` | 0 | Start at zero. Add 500000 for the fixed progress action. |
| `ownerId` | Current Firebase UID | Derive from Firebase Auth. The user cannot enter or replace it. |
| `createdAt` | Firestore timestamp | Use `serverTimestamp()`. Keep this value unchanged on edits. |

For this walkthrough, use the categories **Umum**, **Darurat**, **Pendidikan** and **Liburan**. The example allows a final fixed increment to exceed the target. Show the actual progress and cap the bar at 100%. Disable further additions after reaching the target. Keep this rule consistent between the UI and Rules. These whole-rupiah fields are local to the lab. Section 7.4 still governs BIONS exact decimal strings.

### 14.3 Put reads and writes in one service

The screen calls a small interface. The following example assumes that authentication is ready, the category comes from the supported list and IDs come from a previously returned document. Reject invalid user input before a write and validate it again in Rules.

```js
// Lab only, src/services/goalService.js
import {
  addDoc, collection, deleteDoc, doc, getDocs, increment, limit,
  onSnapshot, orderBy, query, serverTimestamp, updateDoc, where
} from 'firebase/firestore'
import { auth, db } from './firebaseConfig'

const goals = collection(db, 'savings_goals')
const categories = ['Umum', 'Darurat', 'Pendidikan', 'Liburan']
function uid() {
  if (!auth.currentUser) throw new Error('LAB_AUTH_REQUIRED')
  return auth.currentUser.uid
}

export async function createGoal({ title, targetAmount, category }) {
  const name = typeof title === 'string' ? title.trim() : ''
  const raw = String(targetAmount).trim()
  const amount = Number(raw)
  if (Number.isNaN(amount)) throw new Error('INVALID_GOAL_AMOUNT')
  if (!name || name.length > 60 || !categories.includes(category) ||
      !/^[1-9]\d*$/.test(raw) || !Number.isSafeInteger(amount) || amount > 1000000000000) {
    throw new Error('INVALID_GOAL')
  }
  const saved = await addDoc(goals, {
    title: name, category, ownerId: uid(), targetAmount: amount,
    currentAmount: 0, createdAt: serverTimestamp()
  })
  return saved.id
}

export function buildUserGoalsQuery(category = 'Semua') {
  const filters = [where('ownerId', '==', uid())]
  if (category !== 'Semua') filters.push(where('category', '==', category))
  return query(goals, ...filters, orderBy('createdAt', 'desc'), limit(25))
}
const rows = snapshot => snapshot.docs.map(d => ({ ...d.data(), id: d.id }))

export async function fetchGoalsOnce(category) {
  return rows(await getDocs(buildUserGoalsQuery(category)))
}
export function subscribeUserGoals(ownerId, category, onData, onError) {
  if (ownerId !== uid()) throw new Error('STALE_LAB_SESSION')
  return onSnapshot(buildUserGoalsQuery(category), snap => onData(rows(snap)), onError)
}
export async function renameGoal(id, newTitle) {
  const title = typeof newTitle === 'string' ? newTitle.trim() : ''
  if (!title || title.length > 60) throw new Error('INVALID_GOAL_TITLE')
  return updateDoc(doc(goals, id), { title })
}
export function topUpGoal(id) {
  return updateDoc(doc(goals, id), { currentAmount: increment(500000) })
}
export function removeGoal(id) {
  return deleteDoc(doc(goals, id))
}
```

Use `getDocs` for a one-time read or `onSnapshot` for a continuously updated screen. Avoid two simultaneous sources of truth for the same list. The example limits results to 25. If older results are needed, label the current coverage and paginate. Add the required composite indexes for owner and creation date, plus category when filtered. Check the generated index suggestion in the correct sandbox. A missing index and a denied request need different fixes.

### 14.4 Attach and detach the listener

For `GoalsScreen.jsx`, mount a child keyed by the authenticated UID. Subscribe only while the screen has focus. A hidden tab may stay mounted. The hook below expects a verified active UID, stable React state setters and `focused` from the navigation layer. Import the service from section 14.3. Use the returned owner and category check to suppress a prior account's rows immediately.

```jsx
import { useEffect, useState } from 'react'
import { subscribeUserGoals } from '../services/goalService'

export function useGoalRows(ownerId, category, focused) {
  const [view, setView] = useState(null)
  useEffect(() => {
    if (!focused || !ownerId) return
    let active = true
    let unsubscribe
    const show = (state, rows = []) => {
      if (active) setView({ ownerId, category, state, rows })
    }
    show('loading')
    try {
      unsubscribe = subscribeUserGoals(
        ownerId, category,
        rows => show(rows.length ? 'ready' : 'empty', rows),
        () => show('error')
      )
    } catch {
      show('error')
    }
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [ownerId, category, focused])
  if (!focused || !ownerId || view?.ownerId !== ownerId ||
      view?.category !== category) return { state: 'loading', rows: [] }
  return view
}
```

Render a progress bar and readable current and target values per row. **+ Tambah Target** opens a validated form modal. **+Rp500rb** submits one update. Show pending feedback and block a second press while the action is in flight. **Hapus** first opens `Alert.alert` with **Batal** and a destructive confirmation. Call `removeGoal` only after confirmation. Show a retry action that creates a fresh subscription on a recoverable error, for example by remounting the list with a retry counter. A denied request requires fixing the session or query.

**Complete both read paths and both updates.** Add a one-time summary that calls `fetchGoalsOnce(category)` on demand with the live view closed. The list uses `subscribeUserGoals` while visible. Give the edit form a distinct **Ubah nama** action that calls `renameGoal(id, newTitle)`. Re-read the title from the listener. The progress value and creation time must stay unchanged. Keep the fixed increment in `topUpGoal`. Exercise a blank title, an ordinary edit, a denied edit from a second user and a double press while saving.

Use the following in the lab screen module. Supply an owner-scoped `onDeleted` callback that stays current, and an error handler that presents a safe message. Keep `removeGoal` in the service. Disable repeated delete requests while confirmation or deletion is in progress and release the lock on cancel, success or failure.

```js
import { Alert } from 'react-native'
import { removeGoal } from '../services/goalService'

export function confirmDeleteGoal(goal, onDeleted, onError, release) {
  Alert.alert('Hapus target?', goal.title, [
    { text: 'Batal', style: 'cancel', onPress: release },
    { text: 'Hapus', style: 'destructive', onPress: async () => {
      try {
        await removeGoal(goal.id)
        onDeleted?.()
      } catch {
        onError('Target belum terhapus.')
      } finally {
        release()
      }
    } }
  ], { cancelable: false })
}
```

For the live listener, record the returned `unsubscribe` function and invoke it during cleanup. A snapshot can appear before a write finishes. Use the resolved service call to signal completion. Do not treat an immediate local UI update as proof that the Console received the data.

### 14.5 Enforce ownership in the sandbox

The following example limits the exercise to the fields and fixed increment above. The database must verify the owner on every operation. Check Rules in the Firebase Emulator Suite before using the lab project. Avoid overlapping rules that grant broader access. In this example a rename can change the title and nothing else. A progress update can change only the current amount.

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /savings_goals/{goalId} {
      function mine(d) {
        return request.auth != null && d.ownerId == request.auth.uid;
      }
      function valid(d) {
        let fields = ['ownerId','title','category','targetAmount','currentAmount','createdAt'];
        return d.keys().hasAll(fields) && d.keys().hasOnly(fields)
          && d.title is string && d.title.size() <= 60
          && d.title.matches('.*\\S.*')
          && d.category in ['Umum','Darurat','Pendidikan','Liburan']
          && d.targetAmount is int && d.targetAmount > 0
          && d.targetAmount <= 1000000000000
          && d.currentAmount is int && d.currentAmount >= 0
          && d.currentAmount <= 9007199254740991
          && d.createdAt is timestamp;
      }
      function allowedChange(before, after) {
        let changes = after.diff(before).affectedKeys();
        return changes.hasOnly(['title']) ||
          (changes.hasOnly(['currentAmount'])
            && before.currentAmount < before.targetAmount
            && after.currentAmount == before.currentAmount + 500000);
      }
      allow get: if mine(resource.data);
      allow list: if mine(resource.data) && request.query.limit <= 25;
      allow create: if mine(request.resource.data) && valid(request.resource.data)
        && request.resource.data.currentAmount == 0
        && request.resource.data.createdAt == request.time;
      allow update: if mine(resource.data) && mine(request.resource.data)
        && valid(request.resource.data)
        && allowedChange(resource.data, request.resource.data);
      allow delete: if mine(resource.data);
    }
  }
}
```

On creation, check the proposed document. On update, check both the saved and proposed records. On delete, check the saved record. Rules decide whether a whole query is permitted. Include `where('ownerId', '==', uid)` in the query and the matching limit. Never download all students' goals and filter on the phone.

| Test | Expected result |
| --- | --- |
| Authenticated learner A creates a valid goal and adds 500000 | One goal appears, then the progress increases exactly once. |
| A renames an owned goal, then attempts a combined rename and top-up | The title-only edit works. The combined write fails. Empty titles fail. |
| Learner B reads, edits, deletes or claims A's ID | Every operation is denied. An unauthenticated client is also denied. |
| A tries a blank title, non-integer target, extra field, owner change or forged timestamp | The invalid write is denied. |
| A issues an unfiltered list or asks for 26 documents | The query is denied. The owner-filtered query with a limit of 25 works. |
| Open and leave the screen ten times, change the filter, then sign out | One listener while active and none after leaving. No stale rows appear after switching users. |
| Edit an owned synthetic record in the Console | Live UI changes without pull-to-refresh. Record measured latency. The lab aims for under one second. A Console edit alone cannot demonstrate that client Rules enforce ownership. |

### 14.6 Lab 6 work plan and Day 3 checklist

Spend **20 minutes** on configuration, anonymous authentication, services and Rules, **25 minutes** on the list, modal and actions, then **15 minutes** on bidirectional Console and phone checks. Capture a successful update and a denied cross-user request without exposing IDs or secrets. Remove sandbox data under the agreed retention procedure.

Source — Session 6 p. 27. Assess this checklist separately from the map exercise.

| Weight | Evidence required |
| ---: | --- |
| 20% | Anonymous user can create with a server timestamp, increment progress and delete after confirmation. |
| 20% | Live snapshot updates the UI. Cleanup detaches the listener. |
| 10% | Goal operations are isolated in `src/services/goalService.js`. |
| 20% | Firestore Rules enforce authenticated ownership and field validation. |
| 15% | Local environment files are ignored by Git. Public Firebase settings use `EXPO_PUBLIC_FIREBASE_*`. |
| 15% | All records are synthetic. No real identity number, account, holdings or personal details. |
| **100%** | **Six checks** |

## 15. Debugging, testing and Android builds

**Session 7 · Lab 7 · 55 minutes**  
Fix three faults, run at least three native tests, verify the Expo configuration and prepare a demonstration build. Keep the evidence tied to one commit. The offline client package from section 2 tests shared JavaScript. The course requires additional mobile tests in the Expo project.

### 15.1 Find the fault before changing code

Run `npx expo start`, reproduce the problem and press `j` in the terminal for supported React Native DevTools. Read the first useful stack frame through source maps, inspect the component props and re-renders, and review network status when the installed client supports it. Inspect authentication privately. Keep bearer values out of shared screenshots and terminal output. For an Android crash before JavaScript starts, use `adb devices` and `adb logcat "*:E"` on the test device, then review the relevant application errors locally.

| Symptom | First check | How to verify the fix |
| --- | --- | --- |
| Request fails on the phone | Section 3.3, reachable host, prefix, TLS and environment. | One successful read plus a handled failure after disconnecting. |
| RedBox says text must be inside Text | Check stray strings and numeric conditions such as `count && …`. | Render both zero and non-zero counts. |
| Blank map, WebView or list | Confirm parent height, map dimensions, provider build and tile availability. | Rotate, reopen and verify the map or accessible fallback. |
| Slow tabs or repeated updates | Count subscriptions and check cleanup on blur, unmount and logout. | Open and close ten times. No background listener remains. |
| 401 loop or flashing login | Check the hydration gate, current session, bearer scheme and single refresh limit. | A terminal 401 clears the session once and Back stays safe. |
| App closes before a JS error appears | Review native crash output, installed module versions, gesture root and build configuration. | Rebuild after native changes. Cold-start the exact preview on the target phone. |

**Three injected lab defects** — Reproduce the unhandled 401 or network failure, layout overflow or missing stable row key, and Firestore listener without cleanup. For each, record the steps, symptom, cause, changed file and a regression check. Traverse all tabs after the fixes. Keep the evidence free of real customer information.

### 15.2 Configure the native tests

Use the app's existing package manager and lockfile. Check the selected versions first. The class uses React Native Testing Library (RNTL) 14 with React 19 and asynchronous rendering. Its Test Renderer peer must match the React minor. The following installation example is **for React 19.2**. Consult the release notes in section 18 for other versions. Do not blindly copy a renderer version from a slide.

```sh
npm ls react react-native expo
npx expo install jest-expo jest --dev
npm install --save-dev @testing-library/react-native@14 test-renderer@1.2
```

Merge the following entries into `package.json` if the starter does not already configure Jest. Preserve existing scripts, including any separate test runner. Use the Expo preset first. If a dependency needs transformation, adjust the existing Jest configuration narrowly for that package.

```json
{
  "scripts": {
    "test:jest": "jest --runInBand",
    "test:watch": "jest --watchAll"
  },
  "jest": { "preset": "jest-expo" }
}
```

| Working directory | Command | What it proves |
| --- | --- | --- |
| Shared example | `npm test` and `npm run demo` | Pure JS tests and the in-memory order example. |
| Lab starter with `test-runner.mjs` | `npm test`, then `npm run test:jest` | The starter's own checks and the separate Expo suite. Record each result. |
| Mobile app with Jest mapped directly to `test` | `npm test` | Check the output names the expected native tests. Run the separate script if configured. |
| Expo project | `npx expo install --check` and `npx expo-doctor` | Compatibility and configuration checks. Capture the complete result after fixes. |

### 15.3 Write tests a customer can recognise

Use accessible role, name or input label queries and `userEvent.setup()`. Await rendering and interactions on the course's RNTL 14 path. Use a fresh QueryClient with retries disabled for isolated tests, mount the required providers and restore mocks after each test. Never use live accounts in a unit test.

| Required Lab 7 test | Action | Pass condition |
| --- | --- | --- |
| Hide balance | Start from a visible synthetic Rp 12.500.000 in the lab, then press **Sembunyikan saldo**. | The mask appears. The old amount is absent from visible and accessible text. |
| Reject excess transfer | Set available funds to Rp 500.000, enter 900000 and press **Kirim Transfer**. | The insufficient funds message appears. No API request is made. |
| Handle REST failure | With Rp 5.000.000 available, enter 100000 and reject the mocked request with a safe busy error. | A useful error banner and retry or status action appear. The screen remains usable. |

The example below assumes a classroom screen that accepts `availableBalance`, gives the input both the accessible label and placeholder **Nominal IDR** and calls `apiClient.post`. Match the actual import paths and test providers before running it. The mock fails before a simulated transaction is sent. For a BIONS write with an uncertain result, the action must check the receipt as described in section 10.

```jsx
import { render, screen, userEvent } from '@testing-library/react-native'
import { TransferScreen } from '../screens/TransferScreen'
import { apiClient } from '../services/apiClient'

afterEach(() => jest.restoreAllMocks())

test('an amount over the limit is blocked before sending', async () => {
  const post = jest.spyOn(apiClient, 'post').mockResolvedValue({})
  const user = userEvent.setup()
  await render(<TransferScreen availableBalance={500000} />)
  const amount = screen.getByPlaceholderText('Nominal IDR')
  expect(screen.getByLabelText('Nominal IDR')).toBeOnTheScreen()
  await user.type(amount, '900000')
  await user.press(screen.getByText('Kirim Transfer'))
  expect(await screen.findByText(/saldo tidak mencukupi/i)).toBeOnTheScreen()
  expect(post).not.toHaveBeenCalled()
})

test('a busy service gives a recovery action', async () => {
  const post = jest.spyOn(apiClient, 'post')
    .mockRejectedValueOnce(new Error('Server sibuk'))
  const user = userEvent.setup()
  await render(<TransferScreen availableBalance={5000000} />)
  await user.type(screen.getByLabelText('Nominal IDR'), '100000')
  await user.press(screen.getByRole('button', { name: 'Kirim Transfer' }))
  expect(await screen.findByText(/server sibuk/i)).toBeOnTheScreen()
  expect(screen.getByRole('button', { name: 'Coba Lagi' })).toBeOnTheScreen()
  expect(post).toHaveBeenCalledTimes(1)
})
```

For the controlled card from section 5 use a small test wrapper so the press can change the parent state. This snippet uses the classroom whole-rupiah display and a sample named export.

```jsx
import { useState } from 'react'
import { render, screen, userEvent } from '@testing-library/react-native'
import { BalanceCard } from '../components/molecules/BalanceCard'

function LabCard() {
  const [visible, setVisible] = useState(true)
  return (
    <BalanceCard amount={12500000} visible={visible}
      onToggle={() => setVisible(value => !value)} />
  )
}

test('the user can mask the balance', async () => {
  const user = userEvent.setup()
  await render(<LabCard />)
  expect(screen.getByText('Rp 12.500.000')).toBeOnTheScreen()
  await user.press(screen.getByLabelText('Sembunyikan saldo'))
  expect(screen.getByText('Rp ••••••••')).toBeOnTheScreen()
  expect(screen.queryByText('Rp 12.500.000')).toBeNull()
  expect(screen.queryByLabelText(/12\.500\.000/)).toBeNull()
})
```

Ensure the test component has the input set as `accessibilityLabel="Nominal IDR"` and `placeholder="Nominal IDR"`. Keep the label visible even when the field contains text. For this one-shot failure, disable retries in the test client.

For the product, add tests for masking after backgrounding, insufficient virtual buying power, rejecting a stale run, ambiguous order recovery, query cleanup on logout and a denied location request. Keep the three assigned lab tests as separate evidence. Demonstrate the device-specific interactions on a physical phone as well.

### 15.4 Configure a build people can install

**App identity.** Use a unique approved reverse-domain Android package. The course pattern is `id.co.bni.odp.<squad>`. A placeholder must be replaced. Use an organisation namespace only with its approval. Freeze the package identifier before first store upload. Keep the training app and any real BIONS app separate. Confirm the iOS bundle ID independently.

In `app.json` or dynamic app configuration, check `name`, `slug`, user-facing `version`, increasing integer `android.versionCode`, a 1024 × 1024 source icon, Android adaptive foreground/background and splash artwork. For a new classroom package begin at version code 1. Check every referenced file and view the installed splash in both themes. Inspect the resolved permissions. Remove unused SMS, contacts or background location permissions.

The following `eas.json` illustrates three Expo Application Services build profiles. Keep environment values in the matching build environment. Set the preview API to the approved, reachable test URL. Use a distinct production configuration. Exclude lab secrets, development servers, override buttons and mock fallbacks from a release build.

```json
{
  "cli": { "appVersionSource": "remote" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "environment": "development",
      "android": { "buildType": "apk" }
    },
    "preview": {
      "distribution": "internal",
      "environment": "preview",
      "android": { "buildType": "apk" }
    },
    "production": {
      "environment": "production",
      "autoIncrement": true,
      "android": { "buildType": "app-bundle" }
    }
  }
}
```

With remote version management, confirm the remote value before the next upload, especially for an existing app. Local `versionCode` alone may no longer control the build. With local management, increase the actual code for each upload. Use one authority. The human-readable version is a separate release choice.

| Profile | Output and purpose | Check |
| --- | --- | --- |
| Development | Custom client APK for work with Metro and native modules. Install `expo-dev-client` for this profile. | Device can load the local app and the chosen native renderer. |
| Preview | Internal Android APK for QA and the ALP demo. | Install on the presentation phone. Cold-start with Metro stopped. Check the test API, sign-in and map. |
| Production | Android App Bundle (AAB) for Google Play processing and device-specific APK delivery. | Validate the signed bundle through the intended release process. An AAB cannot be installed by tapping it like an APK. |

**Build sequence.** In an approved Expo project, run the tests and Doctor first. Sign in to the intended account, configure the project if needed, review the resulting project ID and merge the profiles above. The last command starts a remote build and can use build quota. It is a team action for the lab, separate from editing this guide.

```sh
npx expo-doctor
npm run test:jest
npx eas-cli login
npx eas-cli build:configure
npx eas-cli build --platform android --profile preview
```

Save the commit, profile, build ID, outcome and installation evidence. If the queue or classroom network blocks EAS, run `npx expo export --platform android` and review a compatible Expo Go demo pack with the mentor as allowed by Session 7 p. 25. Record that fallback explicitly. A JS export cannot stand in for a signed APK or prove that a custom native module works. Use a compatible, already installed development build if the selected feature requires it.

### 15.5 Understand the Play release process

These are release preparation topics from Session 7. The class exercise ends with a preview or agreed fallback. No public submission is required for this walkthrough.

1. **Account and permissions.** Use the verified organisation account for an official financial-services release. Confirm the legal entity, D-U-N-S details where required and separate roles for build, QA and release. The personal-account rule discussed in class covers qualifying new personal accounts, with at least 12 opted-in testers for 14 consecutive days before applying for production access. It is a separate track from the bank's organisation process.
2. **Binary and signing.** For the course's Android phone app, verify target API 36 or higher for the 2026 submission cycle. Inspect the actual target SDK and 64-bit native dependencies. Recheck current publisher requirements at submission. Use the upload key for the AAB and Play App Signing for distributed builds. Store signing material in approved credential management. Keep keystores and credentials out of Git.
3. **Disclosure.** Inventory what actually leaves the device, including location, account identifiers, financial data, diagnostics, Firebase and map SDK traffic. Review encryption, sharing, purpose, retention and deletion. Complete the applicable Financial features and Data safety declarations. Prepare the accessible public Indonesian privacy notice, contact and account deletion path where required. Use synthetic 9:16 or 16:9 screenshots. Have the responsible privacy and release owners review the exact binary.
4. **Testing and release.** Use internal testing for the first smoke checks, then closed testing for user acceptance. For a first publication, use the applicable review and launch process. For later updates, the class illustrates a staged rollout of 5%, 20% and 100%. Monitor crashes, login errors and duplicate submissions. The example target of over 99.5% crash-free sessions is a proposed release measure. Halt a problematic rollout, investigate affected versions and issue a compatible fix.

### 15.6 Lab 7 work plan and checklist

Use the detailed plan on p. 25. Allow **15 minutes** for the three faults, **20** for the three native tests, **10** for metadata and Doctor, and **10** to start the preview or validate the fallback. Page 26 groups the same 55 minutes into 30, 15 and 10. Start the build as soon as the quality checks pass. Do not count a queued build as installed.

Source — Session 7 p. 27. Each item needs evidence for the demonstrated version.

| Weight | Evidence required |
| ---: | --- |
| 20% | All three injected faults fixed. Every tab opens without RedBox. |
| 20% | At least three passing `jest-expo` and RNTL tests with named results. |
| 10% | No token, private customer data or API secret in source logs. |
| 15% | App configuration resolves a unique package, correct version code, icon and splash. |
| 20% | Preview APK and production AAB profiles are present. Expo Doctor passes. |
| 15% | The team's backend URL and JSON contract are ready for Session 8. |
| **100%** | **Six checks** |

## 16. ALP mobile integration and assessment

**Session 8 · Action Learning Project (ALP) · 210 minutes**  
The squad demonstrates one complete mobile journey against its REST API or the permitted Synthetic ALP Gateway. The final presentation lasts **five minutes**, followed by **two minutes of questions**. Use the final scoring sheet in section 16.5. A complete project also needs evidence from the earlier individual labs.

### 16.1 Pick one journey and name the evidence

**Proposed BIONS journey** — Raka wants to check a simulated order from his phone after using the web app. He signs in, sees the current paper account, pulls to refresh Orders, opens one order and reviews its status. He can see the same ID and state on web. He opens the simulated location finder from Help, declines GPS and still sees usable service points. He signs out and presses Back. No private screen returns.

Add one reviewed paper BUY to that flow when the test backend supports it. For a short or unstable demo, a verified order-detail action and refresh are safer than an untested write. Demonstrate the complete write and recovery during the integration tests in section 17. Never present an existing order as newly submitted.

| Requirement | Course wording and BIONS choice |
| --- | --- |
| API count | The final rubric says at least two live endpoints. The detailed sprint on p. 17 asks for login and two live data endpoints. Prepare **login plus two different authenticated reads** so both checks are met. |
| Native interaction | Use pull-to-refresh, a detail sheet or a tested confirmation gesture. Make the equivalent button available. |
| Native or cloud feature | At least one working Maps **or** Firestore capability is required for the capstone. Use Maps in the BIONS demo to preserve the single business backend. Complete both Lab 5 and Lab 6 for their respective assessments. |
| Storage and privacy | In the starter, show safe evidence of the synthetic JWT in SecureStore and cleanup. On BIONS follow section 8 and show the separate protected installation key and rotating refresh credential through redacted pass/fail checks. Record any unmet storage criterion. Never weaken session policy to earn a check. |
| Backend unavailable | The course permits a running synthetic gateway with the agreed contract. Label the mode in the UI and evidence. Record the real deployment check separately. A static array or the Node example alone cannot demonstrate a phone calling an API. |

### 16.2 Wire the same Express operations into both views

The slides show several possible backend languages and databases. BIONS keeps Node.js, Express and Oracle. During the first 15 minutes, confirm the API build and accessible URL, compare JSON with Swagger or a redacted HTTP example, then test login and a protected read on the phone.

| Step | Candidate operation, relative to `/api/v1` | Capture safely |
| --- | --- | --- |
| Authenticate | `POST /auth/login` with `clientType: "MOBILE"` and the stored installation key, then `POST /auth/login/verify` when challenged | Successful transition into the protected stack. Hide credentials and verification codes. |
| Data endpoint 1 | `GET /accounts` | Selected synthetic account, run context from its documented source and successful HTTP status. |
| Data endpoint 2 | `GET /orders` with the verified account, run and paging parameters | Refresh indicator, a matching response and a visible order row or a genuine empty state. |
| Detail | `GET /orders/{id}` | Matching ID, version, status and price on both clients for the same snapshot. |
| Optional financial action | `POST /orders` | A single confirmed paper action and updated history. Follow section 10 for recovery. |
| End session | Documented logout operation | Local storage cleared, cache removed, Back denied and remote status stated accurately. |

The paths are planning examples from section 7. Record the real operation IDs, methods, prefixes and schemas before using them. A data transfer object (DTO) is the JSON shape sent across the API. Map each verified DTO once in the shared service. For example, a gateway field called `total_saldo` may map to a screen value only if the exact units, precision and meaning agree. Never equate settled cash with buying power based on a similar label.

1. Set `EXPO_PUBLIC_API_URL` for the phone and use the matching web proxy. Restart development Metro with `npx expo start -c` after local environment changes. An already built APK needs the intended configuration in its build or approved update.
2. Use `useMutation` for login. Start private queries only when verification and required scope selection have completed. Bind the account and order reads through `useQuery`. Keep session and local UI state in Zustand with Immer.
3. Show protected read failures, a working Retry, a real empty filter and pull-to-refresh. Demonstrate a different response after a change. Redact the network view before projection.
4. Refresh the browser independently. Compare the same run and version. A worker may have advanced an order between reads. Refetch both before treating the difference as a bug.
5. Test the terminal 401 and logout paths. End any relevant auxiliary session and remove private data before showing the next user's screens.

**Network choices.** Prefer an approved HTTPS test deployment. For an isolated class, use a trusted LAN or USB reverse as in section 3.3. The Session 8 slide uses port 8080 while the BIONS example uses 3000 and the Session 4 mock uses 3001. Replace the example with the actual listening port everywhere. If the backend is on the USB-connected host at 8080, use `adb reverse tcp:8080 tcp:8080` and the separate Metro rule for 8081. If the API is on a teammate's laptop, use a reachable approved host. A tunnel through ngrok or Cloudflare is an option only for an authorised test environment with access controls. A public tunnel must never expose admin tools, real data or Oracle.

| Sprint symptom | Who checks first | Recovery |
| --- | --- | --- |
| A-01 · JSON differs | API owner | Check field, unit and nullability in the service mapper and fixture. Keep screen props stable. |
| A-02 · 401 or 403 after login | Session owner | Verify challenge completion, bearer prefix, session and role. A genuine 403 requires permission review. |
| A-03 · Phone cannot reach the laptop | Backend and QA | Check host binding, port and Wi-Fi isolation. Use USB or approved HTTPS staging. |
| A-04 · Cleartext blocked or GPS missing | Mobile owner | Keep TLS checks enabled. Use HTTPS and the clearly labelled Jakarta fallback. |
| A-05 · Staging outage | Presenter and QA | Show the failure handling. Use a separately labelled demo gateway or a 60-second recording. Keep real integration marked pending. |

If a classroom build can change gateway, end the session and remove the old cache first. Use distinct synthetic accounts. Never switch hosts during a write or send an existing bearer credential to a fallback server. Disable the switch in product builds.

### 16.3 Plan the sprint

Assign the work by module. For four people, one person owns screens and navigation, one owns API and state, one owns Maps or Firestore and one owns tests, mirroring and the presentation. A smaller squad can combine roles. Sync for three minutes every 25 minutes and ask a mentor for help after ten minutes blocked. Every member should be able to explain the full request path.

| Session clock | Duration | Result to have by the end |
| --- | ---: | --- |
| 00:00–00:20 | 20 min | Confirm scope, environment, DTOs, named owners and backup plan. |
| 00:20–01:35 | 75 min | Sprint 1. First 25 min for login and the first read, aiming to connect by minute 20. Next 30 min for both reads and the native feature. Last 20 min for failures, logout and permission denial. |
| 01:35–01:50 | 15 min | Break and projector check with Android scrcpy, QuickTime on macOS or an emulator. Prepare a second device. |
| 01:50–02:25 | 35 min | Sprint 2. Smoke-test for 15 min. Spend 5 min on final tests, Doctor and backup capture. Freeze code at minute 20. Use the final 15 min for a timed rehearsal and fixes to presentation logistics only. |
| 02:25–03:15 | 50 min | Live squad demos and review. Each team receives five minutes plus two minutes of questions. |
| 03:15–03:30 | 15 min | Discuss feedback, write three priority actions and review further learning. |

**Before the freeze** — Check cold start, login, dashboard refresh, one core action, map or goals, safe failure and Retry, logout and Back. Repeat the test suite after the last code change. Avoid SDK upgrades or structural rewrites in this period. Capture a 60-second successful rehearsal with synthetic data. Prefer two ready phones, or use a phone and a tested emulator as backup. Mute personal notifications before mirroring.

### 16.4 Rehearse the pitch

| Pitch clock | Speaker | Show or say |
| --- | --- | --- |
| 00:00–01:00 | Business lead | Introduce the squad and Raka's need to follow a simulated trade across devices. Explain what the phone adds to the web journey. |
| 01:00–01:45 | Phone operator | Sign in with the test account, show a verified account and refresh the order list. |
| 01:45–02:35 | Phone operator | Open a real API-backed order. Show one gesture or action and compare the matching ID on the browser. Be precise about pending versus filled. |
| 02:35–03:20 | Feature owner | Open Lokasi, use the denied-permission fallback, filter ATM and select a pin. If the agreed feature is Firestore, show a permitted live goal change instead. |
| 03:20–04:00 | Phone operator | Demonstrate a prepared read error and recovery, then sign out and press Back. |
| 04:00–05:00 | Technical lead | Explain the shared API, state ownership, SecureStore policy and cache cleanup. Show named Jest results, Doctor evidence and one remaining limitation. |

During the **two-minute Q&A**, route technical questions to the responsible teammate. Be ready to show why both views agree, why another user cannot read the record, what happens after a lost reply and which checks are still pending. Keep the backup clip clearly identified if used.

### 16.5 Score the evidence once

The two readiness audits on Session 8 pp. 9–10 break work into individual checks. Use these during rehearsal.

| Readiness area | Point breakdown |
| --- | --- |
| Navigation · 25 | Auth to tabs to detail/modal 10, native gesture or action 10, safe Back after logout 5. |
| Backend and state · 25 | Two live endpoints 10, Zustand/Immer and TanStack Query 10, loading/error with Retry/empty 5. |
| UX and native capability · 20 | Ergonomic layout, safe areas and list 10, functioning map or Firestore CRUD 10. |
| Security, testing and demo · 30 | SecureStore, cache clearing and synthetic data 10, passing Jest suite, app and build configuration and five-minute demo 20. |

**Final scoring sheet** — Session 8 p. 24 divides the last 30 points into two groups of 15. Use this table for the final score. The readiness totals and earlier lab scores do not add extra marks. Leave the result blank until a reviewer checks the evidence.

| Weight | Final category | Evidence to present | Score |
| ---: | --- | --- | --- |
| 25% | Flow and navigation | Auth stack, tabs, detail or modal, gesture, no RedBox and safe Back. | ___ / 25 |
| 25% | Backend ALP and state | Live data, agreed DTOs, TanStack Query 5, Zustand with Immer, approved secure storage and Retry. | ___ / 25 |
| 20% | UX, Maps and cloud | Comfortable layout, safe areas and either permission-aware Maps or structured Firestore CRUD. | ___ / 20 |
| 15% | Tests, security and build | Synthetic data, passing native suite, Doctor output and valid app and EAS configurations. | ___ / 15 |
| 15% | Demo and review response | Five-minute customer story, coordinated answers and a clear improvement backlog. | ___ / 15 |
| **100%** | **Five dimensions** | **Record the build and evidence links.** | **___ / 100** |

### 16.6 Capture feedback and decide what changes next

Record three improvements from the actual review. The following rows are examples to replace. Avoid reporting them as observed faults. If there are multiple urgent blockers, give them priority over presentation polish.

| Priority | Example follow-up | Owner and timing | Proof of completion |
| --- | --- | --- | --- |
| P0 · Blocker or security | Prove receipt recovery after a lost reply or fix a failed logout test. | API and mobile leads, this week | A passing integration test and a redacted reproduction on the fixed build. |
| P1 · Customer experience | Clarify the stale order banner and its accessible recovery action. | UI and QA, next sprint | Screen-reader and slow-network checks on the phone. |
| P2 · Later scale | Automate the preview build and device smoke test. | Release owner, after MVP | Reproducible build from a recorded commit. |

Session 8 p. 28 gives eight later study areas. In months 1–3 it suggests strict typing and generated DTOs, Expo Router and universal links, Reanimated and Skia graphics, and Maestro end-to-end tests. In months 4–6 it covers biometrics and passkeys, native Firebase and FCM, security hardening and MASVS review, and EAS Workflows with controlled updates. **The BIONS implementation remains JavaScript**. The suggested TypeScript migration is optional study. Keep existing navigation and authentication until a separately reviewed change is justified.

## 17. Testing and release

### 17.1 Test in layers

| Layer | Run | Expected proof |
| --- | --- | --- |
| Shared JavaScript | `npm test` and `npm run demo` in the companion | Exact money, strict IDs, key isolation, duplicate guard, late replies, lost receipt recovery and two consumers of a synthetic server. |
| Contract | Replay approved success, error, missing-field and empty fixtures through the two adapters | Both clients interpret the same status, price, permissions and missing values. |
| Web | Existing browser unit, component and end-to-end tests | React routes, refresh, keyboard access, charts, export and authentication work after extraction. |
| Mobile | SDK-compatible native test setup, component tests, emulator and device checks | Press, focus, OS lifecycle, accessibility, keyboard, secure storage, gesture cancellation and Back. |
| Backend | Existing lint, specification checks, unit and API suites, integration tests against the isolated Oracle test schema and worker, data checks and HTTP contract collection | No required integration check silently skipped. Confirm scanner-dependent cases run where applicable. |
| Two clients | One identified test deployment, two independent sessions, same customer and run | Read and mutation parity, recovery, separate logout, privacy and worker transitions. |

Record automated results separately from observations on actual devices. A passing Node test does not verify Hermes, Metro, Expo, Express or Oracle. A device screen does not demonstrate durable bookkeeping without corresponding server evidence.

### 17.2 Run the two-client acceptance test

Use two synthetic customers A and B, one run with known test cash, one instrument, a controlled worker and an approved way to interrupt a test reply. Record versions before comparing values, since the worker can change an order between reads.

| ID | Steps | Pass condition |
| --- | --- | --- |
| P01 | Open the same test deployment on a browser and phone. Sign in as A independently. Complete the new-device challenge. | Same user, account and run. Different valid device sessions. No bypass. |
| P02 | Compare cash, a quote and an existing order. Change a filter and clear it. | Same meaning, exact price, status and order ID for the same snapshot. Source time and filters are visible. |
| P03 | Place an eligible BUY on mobile and quickly press the confirmation control twice. Refresh web Orders. | One accepted intent produces one order and one appropriate financial effect. Both views can open its ID. |
| P04 | In the test harness lose the reply after a committed write. Recover from mobile and check the website. | Original receipt recovered with no new order. Current resource may have advanced. Record server evidence of the commit. |
| P05 | In a separate test leave the outcome unresolved, close and reopen the app. | No automatic repeat. Recovery uses the approved same-owner record, history or support. An unknown result remains visible. |
| P06 | Cancel after a worker advances a still-open order, then repeat after a complete fill. | Handle `VERSION_CONFLICT` on stale open state and `ORDER_NOT_CANCELABLE` on a terminal order. Preserve fills and avoid silent resubmission. |
| P07 | Test one virtual funding action on web. Refresh mobile, then repeat with a mobile action and web refresh. | Same receipt and cash effect, correctly labelled. A top-up is excluded from trading profit. |
| P08 | Switch run while a slow request is pending. Return to the previous run. Sign out during a refresh. | Late results cannot overwrite the new screen or resurrect the old session. |
| P09 | Log A out locally. Press Back. Sign in as B on the same phone. Open a saved link to A's order. | No A data, including cached or accessible labels. Server refuses access. A's other session follows the documented logout scope. |
| P10 | Go offline before confirming. Reconnect, foreground and switch tabs. | No mutation runs on reconnect. Stale reads are labelled and successful refresh is possible. |
| P11 | Use a test order with partial fill and settlement. Compare the values in section 11.2 where the fixture applies. | Both views distinguish reserved, payable, filled, sellable and settled amounts. |
| P12 | Run the previous supported mobile build and the new web build against the same API. Omit an optional field and return an unfamiliar status in a fixture. | Old client still reads safely. Missing evidence becomes unavailable. Unknown state cannot appear filled. |
| P13 | Sign in twice on the same installation and compare with the browser. Trigger a new-device code, a wrong code and a revoked device. | Native uses `MOBILE` and the stored 43-character key. Web uses `WEB` without the key. The challenge cannot be bypassed. Inspect only redacted field-presence checks. |
| P14 | Trigger two expired reads, an invalid refresh, logout during refresh and revocation from web while the phone is active. | One refresh per session, bounded safe-read replay, no old user restored and no financial write replayed. |
| P15 | Look up a lost write with its exact key and operation. Test a missing result, a stored rejection and a later successful case. | `REQUEST_NOT_FOUND` stays unresolved. A stored rejection remains a rejection. A stored success triggers a fresh resource read. No duplicate write. |
| P16 | Cancel a pending acknowledgement. Let another pending order reach session close unacknowledged. Try cancelling an unknown order. | Show the two recorded events for a successful pending cancellation, `NOT_ACKNOWLEDGED` at close and `ORDER_STATUS_UNCERTAIN` for UNKNOWN. |
| P17 | Change theme, text size and balance hiding on web. Refresh phone preferences. Background the phone and return. | Explicit changes follow the account. Automatic masking sends no preference update. A late response never reveals money. |
| P18 | Submit a customer image and follow scan outcomes. Try an unsupported file and a missing scanner in test. | Raw request bytes and correct MIME. Only a clean usable file can be attached. No attachment control on support. |
| P19 | Check an order with two fills, a legacy order with null fields, a status filter and a local date range. | Each fill keeps its evidence. Missing dates remain unavailable. No invented server date filter. Chart coverage is visible. |
| P20 | Switch off an unlocked in-app notice and attempt a marketing change without consent. Test device renaming and multibyte field limits. | Email remains independent. Consent and field validation apply. The other device shows committed settings after refresh. |

**Evidence record** — For every test capture the date, test ID, result (pass, fail, blocked or not run), web and mobile commits, backend commit, API version, device and OS, build profile, synthetic setup, expected result, actual result and redacted evidence link. Include only permitted request references. Remove tokens, cookies, QR access links, OTPs and private data from all recordings.

### 17.3 Device and visual checks

- [ ] Test a small Android phone and an iPhone or clearly record any platform still untested. Include rotation, 1.5× text or larger, safe areas, keyboard, hardware Back and interactive dismissal.
- [ ] Test light, dark and System while switching themes with an open list, chart and modal. Check contrast and status bar visibility.
- [ ] Use TalkBack or VoiceOver. Check accessible names, logical order, visible button alternatives, masked values and error announcements.
- [ ] Repeat with reduced motion and with a slow connection. A spinner must lead to completion, failure or a visible next action.
- [ ] Check Home, app switcher, incoming interruption, Android notification shade, screen lock, restart and logout. Record the limits of any privacy protection.
- [ ] Verify a fresh install and an upgrade with existing stored state. Check that incompatible storage versions fall back safely.
- [ ] Test crash or dismissal while confirming. A repeated render, focus event or navigation action must never start a financial submission.
- [ ] Review a release build for smooth scrolling, long strings, chart overlap, stale labels, warning-free lists and absence of sensitive logs.

### 17.4 Troubleshooting

| Symptom | First things to check |
| --- | --- |
| Text strings must be rendered within Text | Look for stray punctuation, a raw string or `count && …` rendering zero. Wrap text and use explicit conditions. |
| Expo QR connection times out | Check trusted Wi-Fi, client isolation, firewall, USB reverse and Metro port. A permitted `npx expo start --tunnel` can help Metro only. |
| Unable to resolve module | Check path, case, package installation, local shared package version and workspace setup. Restart with `npx expo start -c` after fixing the cause. |
| Remote image is blank | Set width and height, check trusted HTTPS source, permissions and an error fallback. |
| SDK mismatch | Run `npx expo-doctor` and `npx expo install --check`. Check Expo Go or rebuild the development client. |
| Keyboard hides form | Check KeyboardAvoidingView, header offset, safe bottom padding and Android resize. |
| App opens but API fails | Check the phone's base URL, actual server port, prefix, binding, TLS, current environment and separate ADB rule. Inspect a safe status code. |
| Gesture never fires | Check root wrapper, native child, measured travel, detector version and conflicting scroll gestures. |
| Duplicate dashboard loads | Check query keys and multiple subscriptions, mount and focus refetches. Keep one provider and one source of read state. |
| Old balance briefly appears | Check hydration, default masking, private cache keys, late request guards, logout cleanup and previous-user placeholder data. |
| Order appears stuck | Compare original receipt against current detail. Check worker, market calendar, switch state, version and run. Avoid another submission. |
| Upload stays failed | Check scanner availability and the actual environment settings with the backend owner. Never mark an unscanned file as clean. |

### 17.5 Keep both clients maintainable as releases diverge

A website can change immediately. A phone may keep an older build for weeks. Design the API so both can continue to work during that period.

1. **Describe the change.** Record the affected operations, old behaviour, new behaviour, units, permissions and supported app versions. Document optional fields and enum additions.
2. **Update the server contract and fixtures together.** Prefer an additive field. For a breaking change, support the previous contract through an agreed transition or new endpoint version.
3. **Update one shared mapper.** Include old, new and malformed fixtures. For example, when a new client starts displaying settlement dates, map an absent date to unavailable. Never invent a date.
4. **Update the views independently.** Web adds a table cell. Mobile adds a labelled line on each fill. Neither calculates a new settlement date. Keep the old fallback until old server versions are retired.
5. **Test compatibility.** Run old mobile with the updated API, new mobile with the intended API, and web with both supported response shapes. Verify mixed-client writes and account isolation.
6. **Release and observe.** Deploy compatible backend support first. Roll out the clients with a way to disable an unsupported action. Record build identity, failure rates and redacted request IDs. Roll back the affected view or switch off a capability without corrupting existing trades.

### 17.6 Handoff and checkpoint evidence

**Mobile README** should include the JavaScript stack, Node and SDK versions, supported OS versions, install commands, environment example, networking table, emulator and device steps, mock versus BIONS mode, development build requirements, tests, known limits, build steps and recovery scenarios. Keep a reproducible lockfile. Add identifiers and signing settings through the team's release process.

**CP3 remains a React Web MVP.** The supplied checkpoint asks for a web app based on the prototype, the primary business flow and core features, REST API integration with login, tests of the main flow and a demo or deployment. Submit the React source repository with README, a working web demo or deployment URL, and screenshots or a recording showing the primary flow and real API integration. Retain the web guide's prototype evidence and analytics requirements. Mobile lab results are supplementary.

**Mobile ALP evidence** — Save a tagged mobile source revision, a README with the actual test commands, the two data operation records, masked success and failure evidence, the native feature run, test and Doctor results, installed build or accepted fallback, device details, backup recording and three review actions. This is a practical evidence pack. Use the course submission channel and its instructions for the actual handoff.

**Suggested two-client integration demonstration** — For a longer verification run outside the five-minute pitch, start with the web login and an owned paper account. Show the same run after mobile device verification. Submit a mobile BUY and refresh web Orders. Show the matching ID and status. Demonstrate a lost reply in the controlled test environment, then verify a single order. Finish with masking, logout and safe Back. Clearly label any part shown with the offline fixture.

## 18. Source notes

### 18.1 Project references

| Source | Sections used |
| --- | --- |
| `session-1-mobile.pdf` to `session-4-mobile.pdf`, 132 pages | Foundations, four practical labs, Day 1 and Day 2 assessments. See section 12 for the page map. |
| `session-5-mobile.pdf`, 33 pages | Provider choice, permissions, location search, Lab 5 and the p. 27 map assessment. |
| `session-6-mobile.pdf`, 33 pages | Firebase setup, goal CRUD, ownership Rules, listener cleanup and p. 27 Day 3 assessment. |
| `session-7-mobile.pdf`, 33 pages | Debugging, native tests, Expo builds, Play preparation and p. 27 assessment. |
| `session-8-mobile.pdf`, 30 pages | ALP backend integration, pp. 9–10 readiness audits, p. 17 sprint minimum, p. 24 final score and pp. 25–30 review and further study. |
| `BIONS-Frontend-Developer-Guide-v1.5(1).md` v1.5 | Sections 1–6 scope, stack and screen map. Sections 7–12 lifecycle, contracts and money. Sections 13–20 feature rules. Sections 21–28 mobile, setup, evidence, CP3 and open decisions. |
| `BIONS-Web-Motion-Guide.md` v1.2, `BIONS-Theme.css` and the FigCraft visual brief | Atomic components, timing, themes, sign and tone conventions, graph presentation and reduced motion. |
| `BIONS-Developer-Guide-withNodeandExpress(1).md` v2.0 | Section 9.3 accounting fixture, Section 11 API planning and examples, Section 13.3 earlier mobile approach. |
| `backend-summary.md` and `guide-check.md` for `f4406e0` and `62fc226` | Reported implementation, worker responsibilities, unmerged changes, residual risks and unresolved decisions. |
| CP3 React Web MVP checkpoint image | Web tasks, submission items and evidence boundaries. |

**Evidence priority.** The classroom sheets define the exercises. The later project decision defines the JavaScript stack. The reviewed API specification and matching implementation tests on the deployed build define the actual integration. If the last two disagree, document the mismatch and obtain a contract decision before enabling the affected action.

### 18.2 Decisions still open

| Owner to consult | Decision | Safe interim behaviour |
| --- | --- | --- |
| Backend and both client leads | Verify the target build against the v1.5 snapshot. Resolve native key generation, exact refresh/logout payloads, receipt retention and differences observed during integration. | Keep unverified operations off. Require sign-in when secure restoration is unsupported. |
| Backend and QA | D04 uncertain-commit test and branch-specific fixes, worker and scanner evidence. | Mark live recovery unverified until an integration test proves it. |
| Identity and product | D05 external sign-in and recovery. | Show implemented sign-in and support only. |
| AI and product | D13 assistant, retrieval and evidence. | Keep unavailable. |
| API maintainers | D14 generated frontend client and contract drift checks. | Keep handwritten adapters traced to reviewed operations and tests. |
| Operations and privacy | D15 hosting, TLS, backups and D16 retention, support access and recovery references. | Use isolated test environments and minimal temporary data. |
| Product and accounting | D19 percentage return methodology. | Use absolute values and an unavailable percentage label. |
| Mobile and design | FE-D15 workflow, native adapter validation, target devices, dark theme, font approval, accepted feature scope and release evidence. | Treat Expo, the proposed tabs and dark overrides as working recommendations. |

### 18.3 Technical references

Check the installed package versions when using these references. The examples in the slides are teaching material and the project lockfile determines which APIs are available.

- **Expo setup** — [Create Expo App](https://docs.expo.dev/more/create-expo/), [Expo CLI](https://docs.expo.dev/more/expo-cli/), [monorepos](https://docs.expo.dev/guides/monorepos/) and [environment variables](https://docs.expo.dev/guides/environment-variables/).
- **Native components** — [AppState](https://reactnative.dev/docs/appstate), [FlatList](https://reactnative.dev/docs/flatlist), [networking](https://reactnative.dev/docs/network) and [React Native security](https://reactnative.dev/docs/security).
- **Navigation** — [Authentication flows](https://reactnavigation.org/docs/auth-flow/), [route parameters](https://reactnavigation.org/docs/params/) and [useFocusEffect](https://reactnavigation.org/docs/use-focus-effect/).
- **Gesture versions** — [Gesture Handler 3 migration](https://docs.swmansion.com/react-native-gesture-handler/docs/guides/upgrading-to-3/) and [scheduleOnRN](https://docs.swmansion.com/react-native-worklets/docs/threading/scheduleOnRN/).
- **Session and storage** — [Zustand persist](https://zustand.docs.pmnd.rs/reference/middlewares/persist), [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/), [Expo Crypto](https://docs.expo.dev/versions/latest/sdk/crypto/) and [OWASP MASVS storage leakage control](https://mas.owasp.org/MASVS/controls/MASVS-STORAGE-2/).
- **Query behaviour** — [React Native integration](https://tanstack.com/query/latest/docs/framework/react/react-native), [network modes](https://tanstack.com/query/latest/docs/framework/react/guides/network-mode) and [useMutation](https://tanstack.com/query/latest/docs/framework/react/reference/useMutation).

### 18.4 References for Sessions 5–8

Use the course slide numbers for what is assessed. For a build or submission, check the matching SDK version and current publisher instructions. These links explain the technical choices and the places where classroom examples need adaptation.

- **Location and maps** — [Expo Location](https://docs.expo.dev/versions/latest/sdk/location/), [react-native-maps in Expo](https://docs.expo.dev/versions/latest/sdk/map-view/), [Expo Maps](https://docs.expo.dev/versions/latest/sdk/maps/), [Mapbox installation](https://rnmapbox.github.io/docs/install), [Google Maps key controls](https://developers.google.com/maps/api-security-best-practices), [OpenStreetMap tile policy](https://operations.osmfoundation.org/policies/tiles/), [React Native Linking](https://reactnative.dev/docs/linking) and [Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started).
- **Firebase** — [Expo Firebase guide](https://docs.expo.dev/guides/using-firebase/), [writing documents](https://firebase.google.com/docs/firestore/manage-data/add-data), [live listeners](https://firebase.google.com/docs/firestore/query-data/listen), [Rules conditions](https://firebase.google.com/docs/firestore/security/rules-conditions), [field checks](https://firebase.google.com/docs/firestore/security/rules-fields), [query restrictions](https://firebase.google.com/docs/firestore/security/rules-query) and [Rules testing](https://firebase.google.com/docs/rules/unit-tests).
- **Testing and build** — [React Native DevTools](https://reactnative.dev/docs/react-native-devtools), [Expo unit testing](https://docs.expo.dev/develop/unit-testing/), [RNTL releases and peer versions](https://github.com/callstack/react-native-testing-library/releases), [EAS profiles](https://docs.expo.dev/build/eas-json/), [APK builds](https://docs.expo.dev/build-reference/apk/) and [version management](https://docs.expo.dev/build-reference/app-versions/).
- **Google Play** — [Target SDK policy](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en), [account types](https://support.google.com/googleplay/android-developer/answer/13634885?hl=en), [organisation verification](https://support.google.com/googleplay/android-developer/answer/13628312?hl=en), [new personal accounts](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en), [signing](https://developer.android.com/studio/publish/app-signing), [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469?hl=en), [financial features](https://support.google.com/googleplay/android-developer/answer/13849271?hl=en) and [staged updates](https://support.google.com/googleplay/android-developer/answer/6346149?hl=en).

**Additional method references** — [React Native TextInput](https://reactnative.dev/docs/textinput), [gesture states and cancelled releases](https://docs.swmansion.com/react-native-gesture-handler/docs/under-the-hood/state/), [pan options](https://docs.swmansion.com/react-native-gesture-handler/docs/gestures/use-pan-gesture/), [Firebase Auth initialisation](https://firebase.google.com/docs/reference/js/auth) and [Firestore listener events](https://firebase.google.com/docs/firestore/query-data/listen).

### 18.5 Revision history

| Version | Change |
| --- | --- |
| 1.0 · 18 December 2026 | Mobile Sessions 1–4, the web-to-native transition, shared JavaScript and the two-client integration checks. |
| 1.1 · 21 December 2026 | Added Sessions 5–8 and mapped all 261 slides. Added Maps, isolated Firestore, device tests, Android build profiles and the ALP scoring and demo plan. The earlier testing and source sections moved from 13 and 14 to 17 and 18. The companion package is unchanged. |
| 1.2 · 21 December 2026 | Reviewed the attached frontend v1.5 and backend v2.0. Clarified authentication, receipt lookup, cancellation, preferences, uploads, reporting and setup. Added checks P13–P20. Preserved all eight course sessions and the standalone example. |
| 1.3 · 21 December 2026 | Rechecked the eight mobile PDFs against v1.2. Added the method checklist and evidence workflow, mock REST hooks, map exercises, goal rename and delete handling, and revised test examples. The companion order demo is unchanged. |

**Definition of done for a shared feature** — A developer can identify one verified operation, one shared interpretation of the data, two usable interfaces and a recorded test proving that the same customer sees the same server outcome. The test must also prove that a different customer cannot see it.
