#!/usr/bin/env node
// BIONS mobile guide v1.3. Local review aid, no network or third-party packages.
// Generate the template once, then keep the filled evidence JSON with your project.
import { readFileSync, writeFileSync, realpathSync, statSync } from 'node:fs'
import { isAbsolute, relative, resolve, sep } from 'node:path'

const cases = [
  {"id": "S1.01", "pages": "7–12, 22", "track": "Proof", "target": "Expo project · §3.1", "names": [], "steps": "Record the Node, npm, Git and Expo checks. Scaffold blank JS only once. Show Metro, Fast Refresh, full reload and a cold start. Explain how JSI, Fabric and TurboModules reach native views. Resolve a QR or package fault with §17.4."},
  {"id": "S1.02", "pages": "11, 14–15", "track": "App", "target": "App.js and SafeScreen", "names": ["SafeAreaProvider", "SafeAreaView", "StatusBar", "barStyle", "View", "Text"], "steps": "Open Welcome and Orders in both themes. One root provider, readable status icons, no clipped heading and no duplicate padding. Check the bottom gesture area."},
  {"id": "S1.03", "pages": "11, 14, 22", "track": "App", "target": "Research detail header", "names": ["Image", "source", "require", "uri", "width", "height"], "steps": "Load a local cover and an approved remote image at a fixed size. Switch the remote source to an unavailable URL. Keep the layout stable and show the local fallback."},
  {"id": "S1.04", "pages": "14–16", "track": "App", "target": "LoginScreen and AmountField", "names": ["TextInput", "value", "onChangeText", "keyboardType", "secureTextEntry", "placeholder"], "steps": "Keep drafts as strings. Try pasting non-digits into the numeric field and verify a useful error. Mask password input, keep its label visible and clear the value on exit."},
  {"id": "S1.05", "pages": "14–16, 23", "track": "App", "target": "ActionButton and OrderRow", "names": ["Pressable", "onPress", "pressed", "disabled", "ActivityIndicator", "opacity", "numberOfLines"], "steps": "Show press feedback and busy state. Rapidly press twice and observe only one action. A long title truncates while the price stays legible. Render zero and positive counts without stray text."},
  {"id": "S1.06", "pages": "16, 24", "track": "Lab", "target": "QuickNoteBox", "names": ["useState", "setNote", "setSaving", "handleSave", "trim", "setTimeout", "clearTimeout", "useEffect"], "steps": "Enter spaces, then “Bayar Kopi”. A 600 ms simulated save disables the button and shows a spinner. Leave during the delay and verify cleanup. Never time a real success message this way."},
  {"id": "S1.07", "pages": "18–20, 26–27", "track": "App", "target": "usePrivacyGuard · §4.3", "names": ["usePrivacyGuard", "AppState", "currentState", "addEventListener", "useEffect", "remove"], "steps": "Reveal a simulated balance. Send the app to the background and return. It stays masked through navigation. Test inactive, background and active states. Remount and count one live guard."},
  {"id": "S1.08", "pages": "26–27", "track": "Lab", "target": "Welcome card", "names": ["formatIDR", "toLocaleString", "useState", "setShowBalance", "setAppState"], "steps": "Use id-ID to show Rp 15.750.000 and the OS label. Toggle, leave and return masked. Capture the synthetic TAPLUS example. BIONS keeps its exact decimal formatter."},
  {"id": "S2.01", "pages": "4, 6–10", "track": "App", "target": "Theme and ActionButton", "names": ["StyleSheet", "create", "backgroundColor", "fontSize", "fontWeight", "paddingHorizontal", "paddingVertical", "borderRadius", "borderWidth", "borderColor"], "steps": "Change a theme token and check every consumer. Use unitless numbers, direct Text styles and a style array. Show that selected and disabled overrides work in both themes."},
  {"id": "S2.02", "pages": "7–9, 23", "track": "App", "target": "Home shortcuts", "names": ["flex", "flexDirection", "gap", "alignItems", "justifyContent", "minHeight"], "steps": "Place a row in a column. Use flex 1 for the parent and equal children. Check four actions at 48 × 48 or larger with 16–20 side spacing. Enlarge text and verify a readable wrap."},
  {"id": "S2.03", "pages": "9–10, 18, 22, 26", "track": "Lab", "target": "QuickActionGrid / QuickActionRow", "names": ["COLORS", "SPACING", "map", "key", "onSelect", "setLastAction"], "steps": "Map four synthetic actions to stable keys. Show Transfer, QRIS, Agen46 and Top-Up. Press each and check the last-action label. Use the course colours and spacing in this build."},
  {"id": "S2.04", "pages": "13–15, 27", "track": "App", "target": "Card and sheet styles", "names": ["Platform", "OS", "select", "shadowColor", "shadowOffset", "shadowOpacity", "shadowRadius", "elevation", "android_ripple"], "steps": "Compare a physical or simulated iOS card with Android. Check shadows, Android ripple and iOS feedback. Check corners and overlays at large font sizes."},
  {"id": "S2.05", "pages": "13–15", "track": "App", "target": "Order entry and sheet footer", "names": ["KeyboardAvoidingView", "behavior", "useSafeAreaInsets", "useWindowDimensions"], "steps": "Move focus to the bottom input and rotate. Record padding on iOS and the Android resize result. Keep the action above keyboard and system controls."},
  {"id": "S2.06", "pages": "15, 22, 26", "track": "App", "target": "Beranda research carousel", "names": ["ScrollView", "horizontal", "showsHorizontalScrollIndicator", "useWindowDimensions", "Math", "min", "marginRight"], "steps": "Show short research cards in the list header. Recalculate width with Math.min and the available space. Scroll horizontally without taking over the vertical list."},
  {"id": "S2.07", "pages": "18–20", "track": "App", "target": "BalanceCard and OrderRow", "names": ["BalanceCard", "visible", "onToggle", "StatusBadge", "onPress", "numberOfLines"], "steps": "Pass props down and events up. Show only the account suffix and hide the amount in visible and accessible text. Verify that one tap opens the intended detail, even with a long symbol label."},
  {"id": "S2.08", "pages": "18–20, 22", "track": "Lab", "target": "TransactionItem and CurrencyText", "names": ["TransactionItem", "formatIDR", "Math", "abs", "merchant", "channel", "date", "amount"], "steps": "Render positive and negative whole-rupiah fixtures with sign and colour. Use Math.abs only after deciding direction. Keep long merchant text on one line. Display zero without a false debit."},
  {"id": "S2.09", "pages": "21–22, 26–27", "track": "App", "target": "RecentOrdersList · §4.4", "names": ["FlatList", "data", "keyExtractor", "renderItem", "ListHeaderComponent", "ItemSeparatorComponent", "ListEmptyComponent", "contentContainerStyle"], "steps": "Show a genuine empty list, then 100 simulated rows. Scroll, update and filter. Confirm stable IDs, bottom padding and no vertical nesting warnings."},
  {"id": "S2.10", "pages": "22, 26–27", "track": "Lab", "target": "HomeScreen and PromoCarousel", "names": ["HomeScreen", "FlatList", "ScrollView", "horizontal", "map"], "steps": "Capture the full 15+ history before Lab 3. Include all four channels, a promo carousel and the card above the fold. Compare the eight Day 1 checks in §12.5."},
  {"id": "S2.11", "pages": "11", "track": "Option", "target": "NativeWind comparison", "names": ["className"], "steps": "In a disposable variant, style the same ActionButton using utility classes and compare layout with StyleSheet. Keep one styling system in the main app."},
  {"id": "S3.01", "pages": "6–7", "track": "App", "target": "Order form and Orders tab", "names": ["useRef", "current", "focus", "returnKeyType", "onSubmitEditing", "scrollToOffset", "useCallback"], "steps": "Next focuses the quantity input. Provide a visible Next action too. Reselect Orders to return to offset zero. Keep the item handler stable across unrelated edits."},
  {"id": "S3.02", "pages": "8, 13–14, 18", "track": "App", "target": "App.js and RootNavigator", "names": ["GestureHandlerRootView", "SafeAreaProvider", "NavigationContainer", "createNativeStackNavigator", "Navigator", "Screen", "screenOptions", "headerShown"], "steps": "Use one gesture root and a single navigation container. Open order details above MainTabs. Returning preserves the selected tab with no second header."},
  {"id": "S3.03", "pages": "14–15, 18", "track": "App", "target": "MainTabs and headers", "names": ["createBottomTabNavigator", "tabBarIcon", "tabBarActiveTintColor", "tabBarInactiveTintColor", "Ionicons", "focused", "size", "color", "headerStyle", "headerTintColor", "headerTitleStyle"], "steps": "Change tabs in light and dark themes. Check title contrast, active and inactive icons, visible labels and the correct route name."},
  {"id": "S3.04", "pages": "18–20, 26–27", "track": "Lab", "target": "MainTabs and TransactionDetail", "names": ["navigate", "params", "tx", "channel", "goBack", "presentation", "TransactionDetailScreen"], "steps": "Reach Beranda, Mutasi, Lokasi and Profil. Show five recent rows and a full filterable 15+ list. Open a synthetic receipt from either list. Test missing tx, dynamic title, modal Transfer and Back."},
  {"id": "S3.05", "pages": "19–21", "track": "App", "target": "OrderDetailScreen and review sheet", "names": ["navigate", "params", "goBack", "options", "presentation", "useFocusEffect", "useCallback"], "steps": "Send an ID only. Reject malformed IDs before fetching. Open and dismiss a modal. Refresh stale data once on return, detach on blur and test hardware Back. Never submit from a deep link."},
  {"id": "S3.06", "pages": "9", "track": "App", "target": "BalanceCard gesture", "names": ["GestureDetector", "useTapGesture", "numberOfTaps", "runOnJS", "onActivate", "onToggle"], "steps": "Double tap the card surface to toggle once. A single tap there does nothing. Test the separate visible button and verify that the gesture cannot fire twice through nested targets."},
  {"id": "S3.07", "pages": "9–10, 23", "track": "App", "target": "SlideToConfirm · §6.4", "names": ["GestureDetector", "usePanGesture", "onUpdate", "translationX", "onDeactivate", "canceled", "useSharedValue", "useAnimatedStyle", "transform", "translateX", "withSpring", "Animated", "scheduleOnRN"], "steps": "Use the measured rail and one guarded handler for accessible button and slide. Below, exactly at and above 80 percent yield zero, zero and one confirmation. Interruption or backgrounding yields zero. Check reduced motion."},
  {"id": "S3.08", "pages": "7, 10, 21, 26", "track": "Lab", "target": "QuickTransferInputs and TransferModal", "names": ["useRef", "focus", "setAccountNo", "setAmount", "GestureDetector", "useFocusEffect", "scheduleOnRN"], "steps": "Fill destination and amount. Cancel once and finish once. Capture one simulated action and one safe Beranda focus event per return. The modal remains separate from the BIONS order service."},
  {"id": "S3.09", "pages": "9, 22–24", "track": "Option", "target": "Gesture practice on a chart", "names": ["GestureDetector"], "steps": "Exercise the long press and pinch concepts on synthetic data. Show a value and adjust zoom. Provide equivalent controls. Keep all gestures away from financial submission."},
  {"id": "S4.01", "pages": "5–6, 25", "track": "App", "target": "useUiStore · §9.1", "names": ["create", "immer", "set", "useUiStore", "balanceVisible", "toggleBalance", "hideBalance"], "steps": "Observe individual selectors. Change a nested compact-row preference and toggle visibility. Backgrounding hides amounts and leaves saved server preferences unchanged."},
  {"id": "S4.02", "pages": "6–8", "track": "Lab", "target": "useUiStore and useAuthStore", "names": ["setCurrency", "prefs", "currency", "compactRows", "setSession", "clearSession", "hasHydrated", "setHasHydrated"], "steps": "Change the nested mock currency from USD back to IDR on a settings-only fixture and toggle compact rows. Log in, reload and sign out. Keep the user summary in memory and avoid changing the currency of BIONS amounts."},
  {"id": "S4.03", "pages": "7–8, 18–20", "track": "Lab", "target": "secureStorage and HydrationGate", "names": ["persist", "createJSONStorage", "partialize", "onRehydrateStorage", "expoSecureAdapter", "getItem", "setItem", "removeItem", "getItemAsync", "setItemAsync", "deleteItemAsync"], "steps": "Persist only the mock token under the lab key. Confirm the course size budget, no login flash and recovery from a failed read, write or delete. Inspect sizes and outcomes only."},
  {"id": "S4.04", "pages": "10–11", "track": "App", "target": "AppQueryProvider · §9.2", "names": ["QueryClient", "QueryClientProvider", "defaultOptions", "staleTime", "gcTime", "retry", "focusManager", "setFocused", "onlineManager", "setEventListener", "NetInfo", "addEventListener", "setOnline"], "steps": "Test an old and a fresh read across loss of signal, reconnection and foreground. Count network calls and listener removals. Never replay a simulated order automatically."},
  {"id": "S4.05", "pages": "12–13", "track": "App", "target": "Mobile transport · §7.3", "names": ["EXPO_PUBLIC_API_URL", "fetch", "headers", "status", "ok", "json", "JSON", "stringify"], "steps": "Read the configured host from a phone. Send the authorised JSON request, handle success, empty body, malformed body and a server error safely. Send file bytes through the separate upload path."},
  {"id": "S4.06", "pages": "12, 14–15, 20–21", "track": "Lab", "target": "apiClient and AppRouter", "names": ["request", "useAuthStore", "getState", "get", "post", "performSafeLogout", "clearSession", "clear", "AuthStack", "RootNavigator"], "steps": "Send a mock bearer token through the shared lab client. Terminal 401 and explicit logout each remove private state and cached responses. Back cannot reopen the dashboard."},
  {"id": "S4.07", "pages": "14, 25–27", "track": "App", "target": "Orders read · §9.4", "names": ["useQuery", "queryKey", "queryFn", "isPending", "isError", "error", "isRefetching", "refetch", "RefreshControl", "refreshing", "onRefresh"], "steps": "Show loading, stop the test server, recover with Coba Lagi, trigger an empty result and pull to refresh. Keep old rows visible during a same-owner refresh."},
  {"id": "S4.08", "pages": "15, 25–26", "track": "Lab", "target": "useLoginAndTransfer.js", "names": ["useLoginMutation", "useTransferMutation", "useQueryClient", "useMutation", "mutationFn", "mutate", "isPending", "onSuccess", "invalidateQueries"], "steps": "Require consent, mask the password and sign in. Submit one mock transfer. Capture a fresh dashboard GET after success and no transfer on cancellation."},
  {"id": "S4.09", "pages": "15, 18–23", "track": "App", "target": "Login, verification and sign-out · §§8–10", "names": ["useMutation", "mutate", "isPending", "invalidateQueries", "clear", "getItemAsync", "setItemAsync", "deleteItemAsync"], "steps": "Test MOBILE login, device challenge, cold boot, guarded confirmation and user change. Show scoped invalidation, cleared cache and Back after terminal expiry. Run P13–P20 as applicable."},
  {"id": "S5.01", "pages": "6–7, 10–14, 25", "track": "App", "target": "LocationScreen and useUserLocation", "names": ["useUserLocation", "requestLocation", "useCallback", "useState", "setCoords", "setStatus", "requestForegroundPermissionsAsync", "getCurrentPositionAsync", "Accuracy", "Balanced", "latitude", "longitude"], "steps": "Open Help → Lokasi simulasi. Show the explanation first. Test Allow, Deny, timeout, services off and rapid exit with synthetic coordinates. Keep the Jakarta fallback useful and labelled."},
  {"id": "S5.02", "pages": "12–14, 27", "track": "App", "target": "Permission recovery", "names": ["Linking", "openSettings"], "steps": "When permission is blocked, open Settings only on a tap. Recheck on return. Revocation clears the old location and the user dot. Never ask for background access."},
  {"id": "S5.03", "pages": "18–20, 25", "track": "App", "target": "geoDistance.js and category chips", "names": ["useMemo", "getDistanceKm", "filterAndSortLocations", "PI", "sin", "cos", "atan2", "sqrt", "filter", "map", "sort"], "steps": "Use one result for pins and rows. From Jakarta, check 8, 2, 3 and 3 points for Semua, Cabang, ATM and Agen46. A1 is first overall at 0,0 km. Hide the card when filtered out."},
  {"id": "S5.04", "pages": "6, 9, 19, 25", "track": "App", "target": "BranchMap with the Leaflet adapter", "names": ["WebView", "useMemo", "source", "html", "JSON", "stringify", "map", "setView", "tileLayer", "forEach", "circleMarker", "addTo", "on", "postMessage", "onMessage", "nativeEvent", "data", "find", "setSelected"], "steps": "Use a reviewed local map with fictional points. Select a visible pin, forge an unknown ID in a test and try an old filtered ID. Only the valid selection opens a native card. A tile failure leaves the list usable."},
  {"id": "S5.05", "pages": "18, 21, 25–27", "track": "App", "target": "Branch card and openDirections.js", "names": ["openExternalDirections", "encodeURIComponent", "Platform", "select", "Linking", "canOpenURL", "openURL", "Alert", "alert"], "steps": "Display category, hours, origin and distance. Tap Buka Rute with a label containing spaces. Test native handoff, HTTPS fallback and no handler. Keep the destination synthetic."},
  {"id": "S5.06", "pages": "7, 10, 15, 18", "track": "Option", "target": "NativeBranchMap and BranchMarkers", "names": ["MapView", "recenter", "initialRegion", "latitudeDelta", "longitudeDelta", "showsUserLocation", "absoluteFillObject", "animateToRegion", "Marker", "coordinate", "title", "description", "pinColor", "onPress", "tracksViewChanges", "onRegionChangeComplete"], "steps": "In a development build, recenter the map, select a marker and compare the card with the default adapter. Check permission-gated user dot, explicit map size and one debounced update after panning."},
  {"id": "S5.07", "pages": "8–10", "track": "Option", "target": "MapboxBranchScreen", "names": ["Mapbox", "setAccessToken", "MapView", "Camera", "centerCoordinate", "zoomLevel", "PointAnnotation", "coordinate"], "steps": "In a separate custom build, use the scoped public token, longitude first and one synthetic annotation. Show the selected ID and verify no secret download token reaches the phone."},
  {"id": "S5.08", "pages": "7–10, 22–27", "track": "Proof", "target": "Map configuration · §§13.1 and 13.6", "names": [], "steps": "Check build settings, provider limits, visible attribution and fictional data. Record Allow and Deny on a phone or emulator. Compare the six map criteria and identify the actual renderer tested."},
  {"id": "S6.01", "pages": "5–9, 25", "track": "Lab", "target": "firebaseConfig.js", "names": ["initializeApp", "getApps", "getApp", "getFirestore", "getAuth", "ensureAnonymousSession", "currentUser", "signInAnonymously"], "steps": "Use a training Firebase project. Open Goals twice and Fast Refresh. Confirm one default app and one in-flight sign-in. Reload with a different UID and demonstrate isolation."},
  {"id": "S6.02", "pages": "9", "track": "Option", "target": "Persistence comparison", "names": ["initializeAuth", "getReactNativePersistence", "AsyncStorage"], "steps": "In a disposable Firebase-only exercise compare reload identity with the in-memory path. Choose one auth setup per build. Use the SDK-supported adapter and synthetic learners only. Keep BIONS credentials out of this exercise."},
  {"id": "S6.03", "pages": "11–12, 19", "track": "Lab", "target": "Create goal modal", "names": ["createGoal", "trim", "Number", "isNaN", "isSafeInteger", "collection", "addDoc", "serverTimestamp"], "steps": "Reject blank text, NaN, decimal, zero, scientific notation and unsafe inputs. Create one goal and check its generated ID, owner, initial zero and server time."},
  {"id": "S6.04", "pages": "13, 18–19", "track": "Lab", "target": "Goals summary and filter", "names": ["buildUserGoalsQuery", "query", "where", "orderBy", "limit", "fetchGoalsOnce", "getDocs", "docs", "data", "map"], "steps": "Open a read-once summary while live mode is closed. Compare all and category results. Verify owner filter, newest-first order and a limit of 25. Distinguish missing index from denied permission."},
  {"id": "S6.05", "pages": "13–14, 19, 25–27", "track": "Lab", "target": "GoalsScreen and useGoalRows", "names": ["subscribeUserGoals", "onSnapshot", "onData", "onError", "useEffect", "unsubscribe", "setView"], "steps": "Edit a permitted synthetic document from the Console. Record actual screen latency against the under-one-second target. Switch category, leave and re-enter ten times. Count one active listener and zero after exit."},
  {"id": "S6.06", "pages": "15, 19", "track": "Lab", "target": "Rename and progress actions", "names": ["renameGoal", "topUpGoal", "doc", "updateDoc", "increment"], "steps": "Rename one goal without changing progress. Add Rp 500.000 exactly once, check the bar and reject a blank rename. Verify the Rules deny a combined rename and top-up."},
  {"id": "S6.07", "pages": "15, 19, 25", "track": "Lab", "target": "Delete confirmation", "names": ["confirmDeleteGoal", "Alert", "alert", "onPress", "removeGoal", "deleteDoc"], "steps": "Cancel Hapus once. The row remains. Confirm once. Exactly one document disappears. Simulate denial and display a safe error. Keep CRUD calls inside goalService.js."},
  {"id": "S6.08", "pages": "18–21, 25–27", "track": "Proof", "target": "Firestore Rules and UI · §§14.4–14.6", "names": [], "steps": "Record the two-learner permission tests, invalid fields, modified owner, broad list, missing login, empty, loading, error and recovery. Demonstrate phone-to-Console and Console-to-phone changes. Review all six checks."},
  {"id": "S7.01", "pages": "4–7, 25–27", "track": "Proof", "target": "DevTools and defect log · §15.1", "names": [], "steps": "Locate and fix the missing 401 handling, list overflow or missing key, and listener leak. For each attach cause, file, reproduction and passing regression. Check all tabs, Hermes, source maps, Network and native log triage."},
  {"id": "S7.02", "pages": "9–10, 25", "track": "Proof", "target": "BalanceCard.test.jsx", "names": ["test", "userEvent", "setup", "render", "screen", "getByText", "getByLabelText", "press", "expect", "toBeOnTheScreen"], "steps": "Run the controlled balance test. Show Rp 12.500.000, press Sembunyikan saldo and check that both the visual and accessible amount disappear."},
  {"id": "S7.03", "pages": "9–10, 25", "track": "Proof", "target": "TransferScreen.test.jsx", "names": ["render", "getByPlaceholderText", "type", "press", "getByText", "toHaveBeenCalled"], "steps": "Enter 900000 against 500000. Check the local rejection and prove zero API calls. Use both a visible label and the classroom placeholder."},
  {"id": "S7.04", "pages": "9–10, 25", "track": "Proof", "target": "Transfer error test", "names": ["jest", "spyOn", "mockRejectedValueOnce", "findByText", "toBeOnTheScreen", "restoreAllMocks"], "steps": "Enter 100000 against 5000000. Reject the first mock request and verify the banner and recovery control. Count one failed call. Restore the mock and run the suite again."},
  {"id": "S7.05", "pages": "9, 11–15, 25–27", "track": "Proof", "target": "Mobile package and build config", "names": ["jest-expo", "versionCode", "adaptiveIcon", "development", "preview", "production", "buildType", "autoIncrement"], "steps": "Check test scripts, name, slug, icon, splash, unique package and actual version code. Verify all three build profiles, npm tests, Expo dependency check and Doctor on the same commit."},
  {"id": "S7.06", "pages": "13–15, 24–27", "track": "Proof", "target": "QA build and release log", "names": [], "steps": "Install a preview APK and cold-start it with Metro stopped, or label the mentor-approved fallback and its limitations. Record the build and API revision. Recheck readiness before the capstone."},
  {"id": "S7.07", "pages": "17–23", "track": "Proof", "target": "Play readiness exercise", "names": [], "steps": "Explain APK versus AAB, upload versus app signing, account verification, target SDK, permissions, privacy disclosures and staged rollout. Record what still needs approval. No public release is needed for the course."},
  {"id": "S8.01", "pages": "4–8, 11, 17", "track": "App", "target": "Session and two data operations", "names": ["useMutation", "useQuery", "RefreshControl"], "steps": "From a phone reach one agreed Express build. Verify login and two distinct authenticated reads, Accounts and Orders. Check DTO units, nulls and IDs against the contract. Record gateway mode separately."},
  {"id": "S8.02", "pages": "9–10, 17, 20", "track": "App", "target": "Full phone and browser journey", "names": ["useQuery", "onRefresh", "clear"], "steps": "Sign in, refresh, open an order, compare the same ID and version on web, try the locator with GPS denied, sign out and press Back. Repeat with a failed read and empty results. Demonstrate a guarded paper action on a supported build."},
  {"id": "S8.03", "pages": "9–12, 15–17", "track": "Proof", "target": "Sprint 1 and both readiness audits", "names": [], "steps": "Record the 75-minute integration tasks, owners and mentor intervention. Score the two readiness audits once. Check offline recovery, terminal 401, synthetic data and redacted logs."},
  {"id": "S8.04", "pages": "18–22", "track": "Proof", "target": "Sprint 2 and rehearsal", "names": [], "steps": "Check mirroring and complete the 35-minute sprint. Freeze at minute 20, rerun tests and Doctor, prepare a 60-second backup and rehearse the five-minute demo. Keep the recording separate from live proof."},
  {"id": "S8.05", "pages": "23–26", "track": "Proof", "target": "Live review and feedback · §§16.5–16.6", "names": [], "steps": "Record the five rubric scores, two minutes of questions and three real follow-ups with owners and dates. Keep this score distinct from the implementation checklist and the CP3 web submission."},
  {"id": "S8.06", "pages": "27–30", "track": "Proof", "target": "Roadmap review · §16.6", "names": [], "steps": "Walk through the eight follow-up study areas. Record the JavaScript decision, what to defer and the reasons. No architecture migration is required to complete this review."}
]
const file = 'mobile-session-evidence.json'
const version = '1.3'
const root = realpathSync(process.cwd())
const [command, ...args] = process.argv.slice(2)
const flags = args.filter(value => value.startsWith('--'))
const scope = args.filter(value => !value.startsWith('--'))
const all = flags.includes('--all')
const only = scope[0]
const hasText = x => typeof x === 'string' && x.trim().length > 0
const template = () => Object.fromEntries(cases.map(({id,pages,track,target,steps,names}) => [id, {
  pages, track, target, steps, names, status: 'open', source: [], evidence: [], observed: '',
  reviewer: '', build: '', adaptation: ''
}]))
function safe(path) {
  if (!hasText(path) || isAbsolute(path)) throw Error('use a relative path')
  const real = realpathSync(resolve(root, path))
  const rel = relative(root, real)
  if (isAbsolute(rel) || rel === '..' || rel.startsWith('..' + sep)) throw Error('outside project')
  if (real === resolve(root, file) || real === realpathSync(process.argv[1])) throw Error('tracker file')
  if (rel.split(sep).some(s => /^(?:node_modules|\.git|\.env(?:\..*)?|.*\.(?:pem|key|p12|jks))$/i.test(s))) throw Error('excluded file')
  const stat = statSync(real)
  if (!stat.isFile() || !stat.size) throw Error('empty or missing file')
  return real
}
function readSources(paths) {
  return paths.map(name => {
    const path = safe(name)
    if (!/\.(?:js|jsx|mjs|cjs|html|json|rules)$/i.test(path) || statSync(path).size > 2000000)
      throw Error('use a small JS, JSON, HTML or Rules file')
    return readFileSync(path, 'utf8')
  }).join('\n')
}
function inspect(c, r) {
  if (!r || r.status !== 'reviewed') return r?.status === 'blocked' ? 'blocked' : 'open'
  if (![r.observed, r.build, r.reviewer].every(hasText)) return 'missing observation, build or reviewer'
  if (!Array.isArray(r.evidence) || !r.evidence.length) return 'missing evidence'
  if (!Array.isArray(r.source) || (c.names.length && !r.source.length)) return 'missing source'
  try {
    const evidence = r.evidence.map(safe)
    if (r.source.some(p => evidence.includes(safe(p)))) return 'use separate source and evidence'
    const text = readSources(r.source)
    const words = new Set(text.match(/[\w$-]+/g) ?? [])
    const missing = c.names.filter(t => !words.has(t))
    if (missing.length) {
      if (hasText(r.adaptation)) return 'adapted — review separately (' + missing.join(', ') + ')'
      return 'missing names — ' + missing.join(', ')
    }
  } catch (error) {
    return 'check local files (' + (error.code || error.message) + ')'
  }
  return 'recorded'
}
function run(){
  if (command === 'init' && !args.length) {
    writeFileSync(file, JSON.stringify({version, rows:template()}, null, 2) + '\n',{flag:'wx'})
    console.log('Created ' + file + ' with ' + cases.length + ' open rows. See guide §12.9.')
    return
  }
  if (!['check','list'].includes(command) || scope.length > 1 ||
      (only && !/^[1-8]$/.test(only)) || flags.some(f=>f!=='--all')) {
    console.log('Run in the project root with Node 24.\n  node BIONS-Mobile-Session-Check.mjs init\n  node BIONS-Mobile-Session-Check.mjs list [1-8] [--all]\n  node BIONS-Mobile-Session-Check.mjs check [1-8] [--all]')
    process.exitCode=2
    return
  }
  const selected=cases.filter(c=>(all || c.track!=='Option') && (!only || c.id.startsWith('S'+only+'.')))
  if (command==='list') {
    for(const c of selected) console.log(c.id + ' · pp. ' + c.pages + ' · ' + c.track + ' · ' + c.target + '\n  ' + c.steps)
    return
  }
  const input = JSON.parse(readFileSync(file,'utf8'))
  if (input.version !== version || !input.rows) throw Error('Expected evidence format v' + version)
  let total=0
  for (let i=1;i<=8;i++) {
    const batch = selected.filter(c=>c.id.startsWith('S'+i+'.'))
    if (!batch.length) continue
    let count=0
    for (const c of batch) {
      const result=inspect(c,input.rows[c.id])
      if (result==='recorded') count++
      else console.log(c.id+' · '+c.target+' · '+result)
    }
    total+=count
    console.log('Session ' + i + ' — ' + count + '/' + batch.length + ' recorded')
  }
  console.log(total+'/'+selected.length+' evidence records complete. Scope — '+(all?'including alternatives':'excluding five alternatives')+'.')
  console.log('Presence checks only. Read the code and witness the behaviour. This is neither a test run nor a grade.')
  if (total!==selected.length) process.exitCode=1
}
try {run()} catch(error) {
  console.error(error.code==='EEXIST'?'Existing evidence kept. No changes made.':
    error.code==='ENOENT'?'Missing file. Run init once from the project root.':
    error instanceof SyntaxError?'Invalid evidence JSON. Check its syntax.':error.message)
  process.exitCode=2
}
