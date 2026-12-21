# BIONS Mobile Developer Guide

**Version 1.0 · 18 December 2026 · React Native with JavaScript · Mobile sessions 1–4**

**Audience** — Developers who already know the BIONS React web app and the team maintaining its Express API.

**Goal** — A customer places a simulated order on a phone. They open the website, refresh Orders and find that same order. A change to the order rules happens in one backend. Both clients display the new outcome in a way that fits their screen.

> Keep **Simulasi — menggunakan uang virtual** visible on every BIONS screen, including sign-in, errors, detail pages and confirmation sheets. Use synthetic identities and virtual money throughout development, labs and recordings.

## Start here

1. **Run the example.** Extract `BIONS-Shared-Client-Example.zip`, enter the folder containing `package.json` and run `npm test`, then `npm run demo` with Node 24. No account, network, database or package installation is needed. Both consumers use the same JavaScript and a simulated server.
2. **Agree on one backend build.** Record the API commit and its OpenAPI file. Ask the backend owner to show login from a phone, device verification, an owned account and one order in the test environment. Use the checks in [section 7](#7-one-api-for-two-clients).
3. **Ship one read first.** Render the same order ID, run, status, version and exact price in the browser and on a phone. Prove that another customer cannot read it.
4. **Add one write.** Implement review, confirmation, a lost response and recovery. Test both directions before adding other screens. Use [section 10](#10-place-and-recover-an-order) and [section 13](#13-testing-and-release).
5. **Collect course evidence separately.** Follow [section 12](#12-course-labs-and-marking-sheets) for the four wondr Mini labs. The mobile app, classroom exercises and CP3 web submission have different acceptance checks.

**What has been verified here.** This document maps the topics from all 132 pages of the four supplied decks to the web guide, its motion and theme files, and the available backend reports. The companion runs offline in Node. A live repository, deployed OpenAPI file, device builds and running Oracle environment were unavailable for this review. All product routes and snippets below are implementation guidance until tested on the chosen build.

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
| [13. Testing and release](#13-testing-and-release) | Verify both clients, troubleshoot and record evidence. |
| [14. Source notes](#14-source-notes) | Trace decisions, unresolved questions and technical references. |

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
| Frontend guide v1.4, Sections 2–4 and 21 | React Native is the chosen mobile framework. Web can retain its current read hooks. | Adopt TanStack Query on mobile for Session 4. Share the service underneath both approaches. |
| Web motion guide v1.2 and theme CSS | FigCraft light palette, proposed dark values and motion vocabulary. | Reuse token meanings. Validate dark colours and native motion on devices before approval. |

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

### 3.2 Start one API and one worker

1. Check out the chosen backend commit and follow its `README.md` and `docs/RUN-AND-TEST.md`. Use a disposable development or test Oracle schema. The reports describe a Python schema generator and schema manifest checks. Follow that build's documented setup. Keep schema generation away from any shared production database.
2. Configure database access, JWT keys, mail and scanning on the server only. Use Mailpit for synthetic verification mail and ClamAV for file tests when configured.
3. In `backend/`, install from the committed lockfile with `npm ci`. In separate terminals there, run `npm run dev` and `npm run worker:dev`. Verify readiness using the documented URL and check that worker jobs actually run. A working login alone does not prove matching or settlement.
4. Start the existing web development command from `frontend/`. Direct its proxy to that same Express instance. Set the native API URL and restart Metro after configuration changes.
5. Sign in separately on each client with the same synthetic customer. Compare the environment, current account and run before comparing balances.

### 3.3 Reach the backend from each device

Examples use port `3001` only to illustrate routing. Substitute the actual server port and prefix. For BIONS prefer an approved HTTPS host. Use local HTTP solely for isolated synthetic development where platform policy allows it. Never disable certificate validation or broadly relax transport security to make a test pass.

| Client | Example API base | What the address reaches |
| --- | --- | --- |
| Vite web | `VITE_API_BASE_URL=/api/v1` | Same-origin development or deployment proxy forwarding the API prefix once. |
| Native test build | `EXPO_PUBLIC_API_URL=https://api-test.example.org/api/v1` | Replace the example with the team's reachable HTTPS host. |
| Android Studio emulator | `http://10.0.2.2:3001/api/v1` | Host machine via the Android emulator alias. |
| iOS simulator | `http://localhost:3001/api/v1` | Development Mac. |
| Physical phone on trusted LAN | `http://192.168.1.15:3001/api/v1` | Example computer LAN address. Check binding, firewall, isolation and Wi-Fi. |
| Android phone with USB reverse | `http://127.0.0.1:3001/api/v1` | Host port forwarded by ADB for a trusted device. |
| Session 4 mock | `http://10.0.2.2:3001/api` | Classroom server with its own paths. Change host as above. |

For Android USB development with debugging authorised on your own device, run the following and use the native localhost example above.

```sh
adb devices
adb reverse tcp:8081 tcp:8081
adb reverse tcp:3001 tcp:3001
npx expo start --localhost
```

The first forwarding rule carries Metro and the second carries API requests. Remove each with `adb reverse --remove tcp:8081` and `adb reverse --remove tcp:3001` when finished. An Expo tunnel for Metro does not publish the Express API. Avoid exposing development servers or database ports on a public network.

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
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={reload} />
      }
    />
  )
}
```

Use a stable normalized `id` or the real `orderId`. Render this list only after distinguishing pending, failure and genuine empty success. Pass `extraData` if items depend on external state that would otherwise leave recycled rows stale. Place merchant name and date/channel in a flexible text column. Limit the name to one line with a tail ellipsis. Keep direction, sign, status and amount in their own readable area. Allow a second line for money when text grows.

Use horizontal scrolling only for the short promo row. For long results load one page at a time, guard repeated `onEndReached` events, deduplicate by ID and reset paging after changing a filter or run. Scroll 100 synthetic rows on a real device. Look for dropped frames, duplicate IDs and warnings. Keep essential controls visible near the top at ordinary text sizes.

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

Offer **System**, **Light** and **Dark**. Use `useColorScheme()` while System is selected. Apply the resolved theme to navigation, status bar, modals, chart axes, inputs and loading/error screens. Persist only this public preference if needed. Keep the selection and chart points during a theme change. Use rounded corners of 24 for cards, 16 for notices and 12 for inputs as a starting point. Verify contrast on each finished surface.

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
| `/app/orders` | **Order** tab | Run, status and date filters. Preserve list position when returning. |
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


## 7. One API for two clients

### 7.1 Agree on a contract before connecting a screen

An **API contract** defines what a client may send and what it will receive. Use `backend/docs/openapi.yaml` from the exact Express build under test. Compare it with sanitized responses from that build. Resolve mismatches with the backend owner and add a test. Do this once for both clients.

Keep one row per operation in `docs/api-operations.md`. The following example is deliberately marked pending.

| Operation and build | Access and request | Response and failure | Consumers and evidence |
| --- | --- | --- | --- |
| Candidate `GET /orders/{id}`. Record commit and actual operation ID. | Authenticated customer. Validate ID and owner, account and run rules. Confirm any required parameters. | Capture successful JSON, nullability and version. Capture another customer's denial and an expired session. | Shared `orders.detail`, web OrderDetail, native OrderDetail. Attach redacted fixtures and two client tests. **Pending live check.** |

For every write also record required headers, key lifetime, payload comparison, success and rejection statuses, whether a response can be replayed, expected version, receipt lookup, request ID and affected reads. Include a sample with optional fields missing. Check required roles and nested parent ownership on the server.

### 7.2 Candidate operation map

All paths below are relative to `/api/v1` and come from the planning inventory in backend Section 11.4. They are **candidates to verify**, including parameter names. Use the same path and response semantics for web and native. Keep URL construction out of screens.

| Feature | Candidate methods and paths | After a change, refresh… |
| --- | --- | --- |
| Sign-in and profile | `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `GET /me`. Confirm actual verification and session routes. | Verified identity, roles and available workspaces. |
| Policies and onboarding | `GET/POST /me/consents`, `POST /applications`, `GET /applications/{id}`, `POST /risk-assessments` | Current policy version, application progress and eligibility. |
| Paper accounts | `GET /accounts`, `GET /accounts/{id}/cash`, `POST /accounts/{id}/runs` | Accounts, run selector, cash and all dependent views. |
| Virtual funding | `GET/POST /accounts/{id}/transfers` | Transfer history, cash, buying power and portfolio. |
| Market | `GET /instruments`, `/instruments/{id}`, `/instruments/{id}/quote`, `/instruments/{id}/bars`, `/market/indices`, `/market/sessions/today` | Visible instrument, chart, session and review rules. |
| Watchlists | `GET/POST /watchlists`, `POST /watchlists/{id}/items`, `DELETE /watchlists/{id}/items/{instrumentId}` | List membership and instrument favourite state. |
| Order lifecycle | `GET/POST /orders`, `GET /orders/{id}`, `POST /orders/{id}/cancel` | Order list, detail, events, cash, holdings and subsequent fills. |
| Request outcomes | `GET /requests/{key}`. Confirm whether `operation` is required. | Original receipt, then current resource. |
| Portfolio | `GET /accounts/{id}/positions`, `GET /accounts/{id}/performance` | Positions, equity and performance at a consistent as-of time. |
| Documents | `GET /accounts/{id}/documents`, `GET /documents/{id}/file` | Generation state and permission to open a clean file. |
| Research | `GET /research`, `/research/{id}`, `/research/{id}/versions/{version}` | Published, permitted version and attachments. |
| Community | `GET /feed`, `POST /posts`, `PUT /posts/{id}`. Verify reactions, blocks and report paths. | Affected feed, post and revision visibility. |
| Notices and preferences | `GET /notifications`, `POST /notifications/{id}/read`, `PUT /me/notification-preferences`, `PUT /me/preferences` | Unread count and actual saved preferences. |
| Support | `GET/POST /support/cases`, `POST /support/cases/{id}/messages` | Case list and owned thread. |

**Course mock separation.** For wondr Mini use `POST /api/auth/login`, `GET /api/dashboard` and `POST /api/transfers` against the classroom server. With a base ending in `/api`, pass `/auth/login`, `/dashboard` and `/transfers`. A BIONS dashboard may combine account, cash and order reads. A BIONS funding operation carries account and run context. Swapping the base URL alone cannot make the mock contract compatible.

### 7.3 Transport responsibilities

Use a common call shape such as `send({ method, path, headers, body, signal })`. Each platform provides its trusted base, credentials and request cancellation. A domain service creates a validated relative path and body. The adapter returns a checked domain object or throws a JavaScript error with a safe error code.

1. Get the base from validated configuration. Allow only known operations, path patterns and trusted origins. Reject absolute, protocol-relative, traversal and unexpected redirect targets. Join the prefix exactly once. Encode query parameters.
2. Attach `Authorization: Bearer …` only for the intended protected API. Keep base URL, authentication and cookie policy under transport control. For JSON requests serialize once. For multipart data let the runtime add the boundary. Handle authenticated binary downloads separately.
3. Pass the caller's `AbortSignal` into `fetch` for reads and impose a documented timeout. A cancelled read can be ignored. Aborting a submitted write does not undo server work.
4. Inspect `response.ok` and status. HTTP error statuses can resolve a fetch promise. Accept an empty body only for operations that allow one, such as a documented 204. Check content type before interpreting JSON. A success response with missing required fields is a contract error.
5. Normalize server error code, safe field issues, HTTP status, `Retry-After` and `X-Request-Id` or documented error request ID. Allowlist messages and handle both object and array details. Discard raw SQL, stack traces, cookies and provider data. A non-JSON proxy error still needs a useful screen.
6. Check the session and workspace that requested the result before accepting it into the UI. Stop a late response from the previous customer, run, filter or request from replacing current results.

| Outcome | What the user sees | Client response |
| --- | --- | --- |
| 400 or documented field error | A short message next to the field | Preserve safe input. Correct it before resubmitting. |
| 401 | Login error, verification step or expired session according to context | Handle login separately. For a protected operation follow section 8. |
| 403 | Action unavailable | Recheck capability. The server decides. |
| 404 | Resource unavailable | Return to an allowed page. Avoid revealing who owns it. |
| 409 | Current conflict, stale version, insufficient cash, closed run or key conflict | Read the exact code. Reload facts and review changes. Never issue a new key automatically. |
| 413 or 415 | File too large or unsupported format | Let the user choose a valid file. |
| 429 | Too many requests | Respect `Retry-After` and avoid retry loops. |
| 500, 503 or network loss | Temporary service issue with safe request reference | Bound safe read retries. Reconcile ambiguous writes, including `OUTCOME_UNCONFIRMED`. |
| Successful HTTP status with invalid content | Information could not be verified | Keep a qualified last good read if safe. Treat a financial write as uncertain. |

### 7.4 Shared data rules

- **Money.** Use canonical two-decimal IDR strings such as `"5000.00"`. Convert to integer sen with `moneyToMinor` only where exact manipulation is needed. Convert back with `minorToMoney` before JSON. A BigInt cannot go directly into JSON. Test these helpers on the selected native JavaScript engine. Avoid `parseFloat`, floating-point fee calculations and truncation.
- **Input.** Maintain the user's draft as text. Specify one locale, accepted separators, scale and amount limits. Parse the entire string and reject ambiguous values. For example, a validated Indonesian `5.000,00` becomes `"5000.00"`. Never send display formatting or silently round extra digits.
- **IDs.** The planning contract uses positive safe-integer JSON numbers. Parse browser route strings strictly. Reject fractions, exponents, zero, negatives and unsafe integers. A future string-ID contract needs an explicit and tested change in both clients.
- **Dates.** UTC instants use `Z`. Label exchange events in `Asia/Jakarta` or WIB. Keep `YYYY-MM-DD` business dates as dates. Avoid converting a date to midnight in a device timezone. The server decides market days, cutoffs and settlement.
- **Pages.** The guide proposes one-based `page=1&pageSize=20`, maximum 100, with `{ data, page, pageSize, total }`. Verify per operation. Use a stable sort and ID tie-breaker. A page describes only its included records.
- **Missing values.** Show `Belum tersedia` for unknown metrics. Show `Rp 0,00` only for a genuine zero. Unknown enum values need a safe fallback and a contract check. Validate domain lengths, byte limits and allowed values on the server too.

## 8. Sessions and secure storage

### 8.1 Use the same identity with independent sessions

| Question | React web | React Native |
| --- | --- | --- |
| Where is the current access token? | In memory. | In memory after verification. |
| How does a user return? | Proposed refresh via an HttpOnly, Secure cookie with agreed SameSite, path, CSRF protection and explicit allowed origins. Verify the actual response. | Use only a verified native refresh mechanism. If available, keep the minimal rotating credential in protected storage. Otherwise ask for sign-in after restart. |
| What persists outside protected storage? | Public display choices only. | Theme and language can use AsyncStorage. Exclude credentials and private server data. |
| What is device-specific? | Browser session, cookie settings and coordination between tabs. | Approved installation identity, OS secure storage and background lifecycle. |
| Who decides access? | Express verifies the current principal, scope and permission. | The same Express checks apply even when a link or screen is opened directly. |

Do not copy browser cookies to a phone or exchange tokens between clients. Never put private session values in browser localStorage, route parameters, alerts, analytics, notifications or crash reports. Browser CORS settings do not grant API authorisation.

**Resolve the native contract before enabling persistent sign-in.** Record how the server recognises an installation, delivers a challenge, verifies it, issues or rotates a credential and revokes it. Confirm replay handling and whether logout is device-only or global. A documented native adapter may require a change to an authentication operation. Keep the same session service, user records and permission checks. No duplicate order endpoints are needed.

### 8.2 Login and boot sequence

1. Start in `checking` with sensitive values hidden. Hydrate only approved saved fields. While storage is being read, render the gate with an accessible loading state.
2. For no usable credential, show `anonymous`. For storage failure, stop the spinner and offer secure reset or sign-in. For a temporary network outage, show `temporarilyUnavailable` and Retry. Never open private pages from a persisted boolean.
3. Run login through `useMutation`. Validate required fields and any required consent. Use `secureTextEntry`, block repeat submissions and clear secret inputs. Exclude credentials from mutation persistence, logs and development inspectors. Clear completed sensitive mutation state promptly.
4. If verification is required, enter `verificationRequired`. Keep challenge context in memory. Show server-provided expiry and resend rules. The reports describe e-mail verification on new customer devices and on every staff login. Never bypass it because a mock returns a JWT immediately.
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

Keep the gate, action functions, balance visibility and server responses outside the saved payload. On BIONS replace the mock persistence choice with the approved native credential policy. Use distinct lab and product keys. Never silently fall back to AsyncStorage. Test missing values, invalid JSON, locked storage, oversized writes and deletion failures. Serialize writes and deletions so an old pending write cannot restore a removed secret.

### 8.4 Expiry, logout and workspace switches

**One refresh at a time.** When an eligible protected read gets a 401, share one in-flight refresh promise per session generation. Replay the safe read at most once after a successful refresh. Recheck the generation before applying a result. A repeated 401 or revoked credential ends that session. Treat a temporary unavailable server separately. With the lab API a protected 401 clears the session and cache directly. An invalid login should display its own error.

**Logout procedure**

1. Capture the old session context for the authorised logout call. Immediately invalidate its generation, block protected actions and mask sensitive values.
2. Stop polling and subscriptions, cancel pending reads, call `clearSession()` and `queryClient.clear()`, and discard private drafts, selections, files and in-memory credentials. Check that no pending callback can repopulate them.
3. Delete the persisted credential and any private caches. Verify deletion or block automatic restoration until the failure is resolved. Attempt the documented server revocation with the captured context and a bounded timeout. Always complete local sign-out even if offline.
4. Replace the protected navigator with the auth stack. Press Back, reopen the app and try a private link. None may show the former user's data. When offline, describe server revocation as unconfirmed.
5. Keep any authorised pending-request recovery reference isolated by owner. Reconcile only after the same user is verified again. If local retention is disallowed, use authenticated server history and support.

**Account or run switch.** Increase a workspace generation, mask values, cancel old reads, remove old private cache entries, reset draft and navigation state and load the selected run. A response arriving from an older generation must be ignored even if the user has switched back to the same run. A switch cannot cancel an order already received by Express.

### 8.5 Classroom security topics in practice

Session 4 covers OWASP MASVS-STORAGE-1 and STORAGE-2, POJK 11/2022, SEOJK 29/2022, UU PDP and BI SNAP. Practise minimal storage, leak prevention, explicit consent where required, protected transport, redacted evidence and auditable versioned decisions. Keep the lab consent checkbox separate from BIONS server-side consent records. These practices and the mobile rubric do not establish legal compliance, production certification or live payment integration.

## 9. State and network

### 9.1 Give each value one owner

| Value | Owner | Reset or refresh |
| --- | --- | --- |
| Field text, validation, current sheet | Local `useState` or form hook | On success, dismissal or owner switch as appropriate. |
| Text input reference, list reference, immediate confirmation guard | `useRef` or a longer-lived operation coordinator | Reset when a reviewed intent is safely replaced. |
| Visibility, theme, compact rows, selected workspace | Zustand v5 with Immer | Hide on background. Reset private state on identity change. |
| Current session state | Small auth store and session adapter | Verify on boot and clear on terminal 401 or logout. |
| Cash, quotes, positions, lists, notifications | TanStack Query v5 on mobile, current web read hooks on browser | Refetch on agreed invalidation, focus, refresh or age. |
| Final business result, permissions, fees, balances, run status | Express and Oracle | Read the latest authorised result. |

```js
import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'

export const useUiStore = create(immer(set => ({
  balanceVisible: false,
  prefs: { theme: 'system', compactRows: false },
  toggleBalance: () => set(s => { s.balanceVisible = !s.balanceVisible }),
  hideBalance: () => set(s => { s.balanceVisible = false }),
  setCompact: value => set(s => { s.prefs.compactRows = value })
})))
```

Select individual values with `useUiStore(s => s.balanceVisible)`. Immer lets the updater express a nested change while publishing a new immutable state. Avoid subscribing every row to the whole store. Server data belongs in the request cache.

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
- The backend summary names `GET /requests/{key}`. The earlier guide includes `?operation=...`. The offline fixture chooses `?operation=PLACE_ORDER` for illustration. Verify the actual operation code, parameter, pending and rejection shapes, key lifetime and ownership query. Never guess by sending another order.
- Check status with a small bounded number of reads. Respect server timing and backoff. If unresolved, offer manual status checking, history and support. A missing receipt may mean processing is still in progress.
- If a receipt is found, validate the owner, operation and run through the agreed contract. Fetch the current order. The stored original reply may still say `PENDING_ACK` after a fill.
- Replay only when the documented policy permits it, using the exact same key and frozen body. Changing amount, side, quantity, price, account or run requires new review and a new key. Resolve the earlier outcome first.
- Before enabling restart recovery, agree where a minimal reference can be stored, for how long and how it is deleted. Keep no credentials or unnecessary financial data with it. With no approved storage, recover from authenticated history or support. Do not promise automatic recovery across restarts.
- Two independent actions deliberately confirmed on two devices normally have two keys. The server cannot infer that two similar trades represent one intent. If cross-device resume is required, agree on a server-owned pending intent and resume operation.

The companion covers a single in-memory review and lookup. Its mock increments to WORKING and never contacts Express. An Oracle test of a reply lost during commit is a separate backend task, tracked as D04.

### 10.4 Status and cancellation

| State | Display and next check |
| --- | --- |
| `QUEUED` | Waiting for a configured session. Check allowed actions. |
| `PENDING_ACK` | Accepted and awaiting acknowledgement. Display actual holds. Confirm deployed cancellation and expiry rules. |
| `WORKING` | Active order. Show remaining shares and permitted actions. |
| `PARTIALLY_FILLED` | Show each fill, its price and fee, filled and remaining quantity and supported settlement dates. |
| `FILLED` | Execution is complete. Check settlement separately. |
| `CANCELED` or `EXPIRED` | Only the unfilled remainder ended. Keep prior fills and their settlement. |
| `REJECTED` | Explain the safe reason and reload holds from the server. |
| `UNKNOWN` or an unfamiliar value | Preserve known facts, restrict unsafe actions and request reconciliation. |

A local uncertain **request** and a server order whose status is **UNKNOWN** are separate conditions. The former may have no known order ID yet. Keep the current version, event sequence, real charges, execution time and settlement time on detail.

Cancellation is a separate action. Check the latest permission, send `expectedVersion` and its own key where required. If another device or the worker wins the race, handle `VERSION_CONFLICT` by reloading and explaining what changed. Do not cancel the revised version without review. A missing audit event belongs with the backend team. Do not synthesize one in the view.

## 11. Feature rules

### 11.1 Account, funding and market

- **Onboarding.** Respect the active policy version, eligibility, risk assessment and application state. A device preference such as “onboarding seen” cannot grant access. Use synthetic identities only.
- **Virtual cash.** Offer only supported `TOP_UP` and `WITHDRAW` operations. Show amount, account, run, available amount and review. Use section 10's confirmation and recovery process with the correct operation. A lab QRIS or transfer button is a classroom exercise.
- **Reset a simulation.** Show the affected account and run, outstanding blockers and consequences. Require explicit confirmation. On `PAPER_RUN_CLOSED` reload context on both clients. Discard drafts tied to the closed run.
- **Market.** Show synthetic source, symbol, time, phase, suspension and quote state. The report describes a five-second feed. A missing or delayed update still needs a freshness check. Block unsafe reviews when facts are unavailable. Never manufacture a zero quote.
- **Tickets.** Use BUY or SELL, LIMIT and DAY for this MVP. Send a whole share count, applying only the current server lot conversion. Use server tick, daily bounds and current fee rules. The web guide flags a fee schedule change for 1 January 2027. Avoid hardcoding its sample 0.15%. Label any supported estimate and display the final returned reservation.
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

1. Show three labelled KPI cards, for example settled cash, buying power and held cash. They overlap in meaning. Never add the three together.
2. For a genuine price series, use a high-contrast primary line, quiet grid, clearly spaced dates, a visible point selection and exact value beside it. Preserve gaps. Include period, timezone and quote source.
3. If only order pages exist, chart counts by status with horizontal bars. Label the scope, for example “12 orders on this page · run 901”. A status filter must affect the stated results. Do not create an equity history out of a single snapshot.
4. Map gain and loss to the same signed labels on both platforms. Pair colour with shape, text or a pattern. On mobile use tap selection and accessible next/previous controls. Keep values out of chart labels while masked.
5. Use numeric projections for plotting only after range checks. Preserve exact strings for tooltip, table, CSV and review. Never feed a chart coordinate back into a trade.
6. For the web assessment keep the responsive chart, filter and CSV export. For mobile implement export only with approved file handling. Include headings, run, date, simulation marker and coverage. Quote commas, quotes and newlines. Protect untrusted text against spreadsheet formulas, including leading whitespace and control characters. Keep validated negative monetary values numeric. Remove temporary private files after use.

### 11.4 Other customer features

| Area | Mobile implementation rule |
| --- | --- |
| Published research | Show the authorised version, publication time and clean attachments. Label keyword search honestly. |
| Community | Respect blocks, visibility, held content and restrictions. Bind reports to the exact revision. After an edit, refresh the post and affected feed. |
| Documents and uploads | Check ownership, supported type and size, generation state and scanner result. Only open authorised clean files. Use private temporary storage, require deliberate sharing and clean up afterwards. Handle a missing scanner as a failure. |
| Notifications | Refetch unread state and preferences. Keep sensitive details out of previews. Check access again when opening a notice. Do not display delivery success for a logging-only push sender. |
| Support and settings | Show only owned cases, versions and supported channels. Confirm actual saved switches, session revocation and device removal. |
| Staff and AI | Keep staff operations behind specific server permissions. An assistant requires a verified capability, consent, source evidence and evaluation. Never let a generated suggestion bypass trade review. |


## 12. Course labs and marking sheets

The four supplied sessions each cover 3½ hours. They form the first two days of the eight-session roadmap. Keep the synthetic **wondr Mini** exercises in a separate project or build configuration. Use fictional customers, accounts, payments and balances. Never use real NIK, PIN, OTP, bank credentials or private data in an exercise. A mock route must never be selected as a fallback in a BIONS release.

### 12.1 Topic index by slide

Page numbers follow the printed slide numbers. The breaks on S1 p. 17 and S2–S4 p. 16 are checkpoints for connectivity, layout, navigation and API setup. The final six pages of every deck contain quiz, recap, references and next steps.

| Session and pages | What to learn | Where to apply or prove it |
| --- | --- | --- |
| 1 pp. 1–5 | Programme, synthetic banking data, React web to Snack to local Expo, props and hooks | Sections 1–3 and earlier Snack evidence below |
| 1 pp. 6–12 | New Architecture, managed and bare workflows, tooling, scaffold, entry files, assets, Metro and Fast Refresh | Section 3, run a cold launch |
| 1 pp. 13–16 | View, Text, Image, SafeArea, StatusBar, Pressable, input and loading | Sections 4.1–4.2, visible touch feedback |
| 1 pp. 18–20 | Mount, cleanup, OS lifecycle and automatic balance masking | Section 4.3, background and return recording |
| 1 pp. 21–24 | Six common setup faults, naked text and component habits | Section 13.4, clean development console |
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
| All four pp. 28–33 | Knowledge checks, recap and next topics | Sections 12.4 and 14 |

### 12.2 Keep the earlier React web Session 11 exercise

Frontend Section 21.1 refers to the separate Expo Snack exercise on pp. 24–26 of React JS Session 11. Retain its safe area, synthetic balance toggle, **three** horizontal touch actions (Transfer, QRIS and E-Wallet), press feedback, at least 48 units of height and **six or more** synthetic activities with signed amounts, status, stable keys and FlatList. Show StyleSheet, default column and explicit row. Keep the Snack link, preview capture and actual platform in `docs/course-evidence.md`. Mobile Lab 2 increases these counts and changes the action labels.

### 12.3 Four practical labs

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
| Lokasi | Labelled placeholder for the later BNI Agen46 map. |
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

### 12.7 What comes later

The roadmap on p. 2 of the decks names four additional sessions. Only the first four lesson decks were supplied. Reserve space for the following work without assigning extra marks or claiming it has been taught in full.

- **S5** — Google Maps or Mapbox, GPS and BNI locations. Prepare the Lokasi placeholder and consider denied permission behaviour.
- **S6** — Firebase and Firestore real-time CRUD. Isolate the learning exercise. Keep BIONS accounts, orders and the ledger in the Express and Oracle system.
- **S7** — DevTools, jest-expo, EAS Build and Play Store delivery. Plan a test APK and a store AAB when that scope is confirmed.
- **S8** — ALP backend integration and MVP review. Reuse the contract and device evidence in section 13. Check the actual submission sheet when supplied.


## 13. Testing and release

### 13.1 Test in layers

| Layer | Run | Expected proof |
| --- | --- | --- |
| Shared JavaScript | `npm test` and `npm run demo` in the companion | Exact money, strict IDs, key isolation, duplicate guard, late replies, lost receipt recovery and two consumers of a synthetic server. |
| Contract | Replay approved success, error, missing-field and empty fixtures through the two adapters | Both clients interpret the same status, price, permissions and missing values. |
| Web | Existing browser unit, component and end-to-end tests | React routes, refresh, keyboard access, charts, export and authentication work after extraction. |
| Mobile | SDK-compatible native test setup, component tests, emulator and device checks | Press, focus, OS lifecycle, accessibility, keyboard, secure storage, gesture cancellation and Back. |
| Backend | Existing lint, specification checks, unit and API suites, integration tests against the isolated Oracle test schema and worker, data checks and HTTP contract collection | No required integration check silently skipped. Confirm scanner-dependent cases run where applicable. |
| Two clients | One identified test deployment, two independent sessions, same customer and run | Read and mutation parity, recovery, separate logout, privacy and worker transitions. |

Record automated results separately from observations on actual devices. A passing Node test does not verify Hermes, Metro, Expo, Express or Oracle. A device screen does not demonstrate durable bookkeeping without corresponding server evidence.

### 13.2 Run the two-client acceptance test

Use two synthetic customers A and B, one run with known test cash, one instrument, a controlled worker and an approved way to interrupt a test reply. Record versions before comparing values, since the worker can change an order between reads.

| ID | Steps | Pass condition |
| --- | --- | --- |
| P01 | Open the same test deployment on a browser and phone. Sign in as A independently. Complete the new-device challenge. | Same user, account and run. Different valid device sessions. No bypass. |
| P02 | Compare cash, a quote and an existing order. Change a filter and clear it. | Same meaning, exact price, status and order ID for the same snapshot. Source time and filters are visible. |
| P03 | Place an eligible BUY on mobile and quickly press the confirmation control twice. Refresh web Orders. | One accepted intent produces one order and one appropriate financial effect. Both views can open its ID. |
| P04 | In the test harness lose the reply after a committed write. Recover from mobile and check the website. | Original receipt recovered with no new order. Current resource may have advanced. Record server evidence of the commit. |
| P05 | In a separate test leave the outcome unresolved, close and reopen the app. | No automatic repeat. Recovery uses the approved same-owner record, history or support. An unknown result remains visible. |
| P06 | Start a web order, open it on the phone, then advance it on the worker before trying to cancel with the old version. | Conflict reloads the latest order. No silent retry or invented cancellation. Existing fills remain visible. |
| P07 | Test one virtual funding action on web. Refresh mobile, then repeat with a mobile action and web refresh. | Same receipt and cash effect, correctly labelled. A top-up is excluded from trading profit. |
| P08 | Switch run while a slow request is pending. Return to the previous run. Sign out during a refresh. | Late results cannot overwrite the new screen or resurrect the old session. |
| P09 | Log A out locally. Press Back. Sign in as B on the same phone. Open a saved link to A's order. | No A data, including cached or accessible labels. Server refuses access. A's other session follows the documented logout scope. |
| P10 | Go offline before confirming. Reconnect, foreground and switch tabs. | No mutation runs on reconnect. Stale reads are labelled and successful refresh is possible. |
| P11 | Use a test order with partial fill and settlement. Compare the values in section 11.2 where the fixture applies. | Both views distinguish reserved, payable, filled, sellable and settled amounts. |
| P12 | Run the previous supported mobile build and the new web build against the same API. Omit an optional field and return an unfamiliar status in a fixture. | Old client still reads safely. Missing evidence becomes unavailable. Unknown state cannot appear filled. |

**Evidence record** — For every test capture the date, test ID, result (pass, fail, blocked or not run), web and mobile commits, backend commit, API version, device and OS, build profile, synthetic setup, expected result, actual result and redacted evidence link. Include only permitted request references. Remove tokens, cookies, QR access links, OTPs and private data from all recordings.

### 13.3 Device and visual checks

- [ ] Test a small Android phone and an iPhone or clearly record any platform still untested. Include rotation, large text, safe areas, keyboard, hardware Back and interactive dismissal.
- [ ] Test light, dark and System while switching themes with an open list, chart and modal. Check contrast and status bar visibility.
- [ ] Use TalkBack or VoiceOver. Check accessible names, logical order, visible button alternatives, masked values and error announcements.
- [ ] Repeat with reduced motion and with a slow connection. A spinner must lead to completion, failure or a visible next action.
- [ ] Check Home, app switcher, incoming interruption, Android notification shade, screen lock, restart and logout. Record the limits of any privacy protection.
- [ ] Verify a fresh install and an upgrade with existing stored state. Check that incompatible storage versions fall back safely.
- [ ] Test crash or dismissal while confirming. A repeated render, focus event or navigation action must never start a financial submission.
- [ ] Review a release build for smooth scrolling, long strings, chart overlap, stale labels, warning-free lists and absence of sensitive logs.

### 13.4 Troubleshooting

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

### 13.5 Keep both clients maintainable as releases diverge

A website can change immediately. A phone may keep an older build for weeks. Design the API so both can continue to work during that period.

1. **Describe the change.** Record the affected operations, old behaviour, new behaviour, units, permissions and supported app versions. Document optional fields and enum additions.
2. **Update the server contract and fixtures together.** Prefer an additive field. For a breaking change, support the previous contract through an agreed transition or new endpoint version.
3. **Update one shared mapper.** Include old, new and malformed fixtures. For example, when settlement dates become available, map an absent date to unavailable. Never invent a date.
4. **Update the views independently.** Web adds a table cell. Mobile adds a labelled line on each fill. Neither calculates a new settlement date. Keep the old fallback until old server versions are retired.
5. **Test compatibility.** Run old mobile with the updated API, new mobile with the intended API, and web with both supported response shapes. Verify mixed-client writes and account isolation.
6. **Release and observe.** Deploy compatible backend support first. Roll out the clients with a way to disable an unsupported action. Record build identity, failure rates and redacted request IDs. Roll back the affected view or switch off a capability without corrupting existing trades.

### 13.6 Handoff and checkpoint evidence

**Mobile README** should include the JavaScript stack, Node and SDK versions, supported OS versions, install commands, environment example, networking table, emulator and device steps, mock versus BIONS mode, development build requirements, tests, known limits, build steps and recovery scenarios. Keep a reproducible lockfile. Add identifiers and signing settings through the team's release process.

**CP3 remains a React Web MVP.** The supplied checkpoint asks for a web app based on the prototype, the primary business flow and core features, REST API integration with login, tests of the main flow and a demo or deployment. Submit the React source repository with README, a working web demo or deployment URL, and screenshots or a recording showing the primary flow and real API integration. Retain the web guide's prototype evidence and analytics requirements. Mobile lab results are supplementary.

**Suggested demonstration** — Start with the web login and an owned paper account. Show the same run after mobile device verification. Submit a mobile BUY and refresh web Orders. Show the matching ID and status. Demonstrate a lost reply in the controlled test environment, then verify a single order. Finish with masking, logout and safe Back. Clearly label any part shown with the offline fixture.

## 14. Source notes

### 14.1 Project references

| Source | Sections used |
| --- | --- |
| `session-1-mobile.pdf` to `session-4-mobile.pdf`, 33 pages each | Course orientation, lessons, worked examples, hands-on labs, two audits, quiz answers and future roadmap. See Section 12 for exact pages. |
| `BIONS-Frontend-Developer-Guide.md` v1.4 | Sections 1–6 scope, stack and screen map. Sections 7–12 lifecycle, contracts and money. Sections 13–20 feature rules. Sections 21–28 mobile, setup, evidence, CP3 and open decisions. |
| `BIONS-Web-Motion-Guide.md` v1.2, `BIONS-Theme.css` and the FigCraft visual brief | Atomic components, timing, themes, sign and tone conventions, graph presentation and reduced motion. |
| `BIONS-Developer-Guide-withNodeandExpress.md` | Section 9.3 accounting fixture, Section 11 API planning and examples, Section 13.3 earlier mobile approach. |
| `backend-summary.md` and `guide-check.md` for `f4406e0` and `62fc226` | Reported implementation, worker responsibilities, unmerged changes, residual risks and unresolved decisions. |
| CP3 React Web MVP checkpoint image | Web tasks, submission items and evidence boundaries. |

**Evidence priority.** The classroom sheets define the exercises. The later project decision defines the JavaScript stack. The reviewed API specification and matching implementation tests on the deployed build define the actual integration. If the last two disagree, document the mismatch and obtain a contract decision before enabling the affected action.

### 14.2 Decisions still open

| Owner to consult | Decision | Safe interim behaviour |
| --- | --- | --- |
| Backend and both client leads | Confirm deployed contract, native verification and refresh, receipt lookup and cancellation states. | Use fixtures for uncertain operations. Require sign-in when restoration is unsupported. |
| Backend and QA | D04 uncertain-commit test and branch-specific fixes, worker and scanner evidence. | Mark live recovery unverified until an integration test proves it. |
| Identity and product | D05 external sign-in and recovery. | Show implemented sign-in and support only. |
| AI and product | D13 assistant, retrieval and evidence. | Keep unavailable. |
| API maintainers | D14 generated frontend client and contract drift checks. | Keep handwritten adapters traced to reviewed operations and tests. |
| Operations and privacy | D15 hosting, TLS, backups and D16 retention, support access and recovery references. | Use isolated test environments and minimal temporary data. |
| Product and accounting | D19 percentage return methodology. | Use absolute values and an unavailable percentage label. |
| Mobile and design | FE-D15 workflow, native session transport, target devices, dark theme, font approval, accepted feature scope and release evidence. | Treat Expo, the proposed tabs and dark overrides as working recommendations. |

### 14.3 Technical references

Check the installed package versions when using these references. The examples in the slides are teaching material and the project lockfile determines which APIs are available.

- **Expo setup** — [Create Expo App](https://docs.expo.dev/more/create-expo/), [Expo CLI](https://docs.expo.dev/more/expo-cli/), [monorepos](https://docs.expo.dev/guides/monorepos/) and [environment variables](https://docs.expo.dev/guides/environment-variables/).
- **Native components** — [AppState](https://reactnative.dev/docs/appstate), [FlatList](https://reactnative.dev/docs/flatlist), [networking](https://reactnative.dev/docs/network) and [React Native security](https://reactnative.dev/docs/security).
- **Navigation** — [Authentication flows](https://reactnavigation.org/docs/auth-flow/), [route parameters](https://reactnavigation.org/docs/params/) and [useFocusEffect](https://reactnavigation.org/docs/use-focus-effect/).
- **Gesture versions** — [Gesture Handler 3 migration](https://docs.swmansion.com/react-native-gesture-handler/docs/guides/upgrading-to-3/) and [scheduleOnRN](https://docs.swmansion.com/react-native-worklets/docs/threading/scheduleOnRN/).
- **Session and storage** — [Zustand persist](https://zustand.docs.pmnd.rs/reference/middlewares/persist), [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/), [Expo Crypto](https://docs.expo.dev/versions/latest/sdk/crypto/) and [OWASP MASVS storage leakage control](https://mas.owasp.org/MASVS/controls/MASVS-STORAGE-2/).
- **Query behaviour** — [React Native integration](https://tanstack.com/query/latest/docs/framework/react/react-native), [network modes](https://tanstack.com/query/latest/docs/framework/react/guides/network-mode) and [useMutation](https://tanstack.com/query/latest/docs/framework/react/reference/useMutation).

**Definition of done for a shared feature** — A developer can identify one verified operation, one shared interpretation of the data, two usable interfaces and a recorded test proving that the same customer sees the same server outcome. The test must also prove that a different customer cannot see it.

