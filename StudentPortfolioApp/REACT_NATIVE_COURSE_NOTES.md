# React Native Short Course Notes

## StudentPortfolioApp: from fundamentals to exam and industry readiness

These notes teach React Native from the foundations through the patterns used in this project. The project is an Expo-managed app with student portfolio, career, equipment, messaging, and admin features. The notes distinguish **what the app currently does** from **recommended production practice** so you can explain the implementation honestly.

### How to use this guide

1. Study sections 1–8 in order to build the concepts.
2. Open the linked project examples and trace the code while reading.
3. Use the exam questions in section 12 for recall practice.
4. Complete the practical improvement checklist in section 13 before presenting.

---

## 1. React Native at a glance

**React Native (RN)** is a framework for building mobile user interfaces with React. You write components in JavaScript or TypeScript; React Native renders native platform UI rather than placing a website inside a WebView. Expo builds on React Native with tooling and APIs for common device capabilities.

### Important vocabulary

- **Component:** a reusable function that returns UI. Examples: a screen, project card, button, or loading indicator.
- **JSX:** JavaScript syntax that looks like markup, such as `<Text>Hello</Text>`. It is transformed into JavaScript calls; it is not HTML.
- **Props:** read-only inputs passed from a parent component to a child.
- **State:** data that belongs to a component and can change over time. Updating state requests a re-render.
- **Render:** React calculates what the UI should look like from the current props and state.
- **Native module/API:** code that exposes device or operating-system capabilities to JavaScript, for example camera access.
- **Expo managed workflow:** Expo provides commands, configuration, and supported packages to develop/build the native app without manually maintaining every native project file.

### React Native versus web React

| Web React | React Native equivalent |
|---|---|
| `div` | `View` |
| `p`, `span`, heading tags | `Text` |
| `input` | `TextInput` |
| CSS file / CSS classes | JS style objects, often `StyleSheet.create` |
| browser navigation | a navigation library such as React Navigation |
| browser DOM | native view hierarchy |

Do not use HTML elements such as `div` or `button` in a native screen. `react-native-web` is included in this project for web support, but native components and platform constraints remain important.

### App startup in this project

The package entry is configured to use Expo's app entry in [package.json](package.json#L1-L10). The root UI and navigators are defined in [App.js](App.js#L63-L84). Know the difference between the package entry configuration and the root component: the entry point loads/registers the app, while `App` composes its UI.

---

## 2. JavaScript and JSX essentials

A React Native student should be comfortable with:

- `const` and `let`, template strings, arrow functions, object/array literals.
- Destructuring: `const { navigation } = props` or `({ item }) => ...`.
- Array methods: `map` transforms arrays; `filter` selects items; `find` looks for one item; `reduce` aggregates values.
- Modules: `import` brings in code; `export` makes it available elsewhere.
- Promises and `async`/`await` for network and storage operations.
- Optional chaining (`item.id?.toString()`), nullish checks, and fallback values.

### JSX rules to remember

- Return one parent element (or a fragment) from a component.
- Put JavaScript expressions inside `{}`.
- Use `onPress` for RN touch interaction, not browser `onClick`.
- Text content should be inside a `Text` component.
- Use `key` on elements generated from arrays so React can track them.
- A conditional can render an element: `{isLoading ? <ActivityIndicator /> : <Text>Ready</Text>}`.

The `ProjectsScreen` uses these patterns for optional image rendering, conditional project badges, and mapping technology tags: [ProjectsScreen.js](src/screens/ProjectsScreen.js#L94-L174).

---

## 3. Core React Native components and useful props

### Layout and content

- **`View`**: general-purpose layout container. Common styles: `flex`, `flexDirection`, `alignItems`, `justifyContent`, `gap`, `padding`, and `margin`.
- **`Text`**: text display. Useful props include `numberOfLines`, `ellipsizeMode`, `selectable`, and `accessibilityRole`.
- **`Image`**: images. A remote image commonly uses `source={{ uri: url }}` and an explicit size. Project cards use a remote image or placeholder: [ProjectsScreen.js](src/screens/ProjectsScreen.js#L108-L119).
- **`SafeAreaView` / safe-area context**: protects content from notches and system bars; this project includes `react-native-safe-area-context`.

### Input and actions

- **`TextInput`**: text entry. Know `value`, `onChangeText`, `placeholder`, `keyboardType`, `secureTextEntry`, `autoCapitalize`, `returnKeyType`, and `editable`.
- **`Pressable`**: flexible press interaction with pressed-state styling and accessibility. Many existing screens use **`TouchableOpacity`**, which offers opacity feedback.
- **`Button`**: simple platform button, but custom app controls often use a pressable component for styling.
- **`Switch`**: boolean toggle.
- **`KeyboardAvoidingView`**: helps keep fields visible when the keyboard opens; behavior needs platform testing.
- **`Alert`**: native alert/confirmation. Projects uses it to confirm deletion: [ProjectsScreen.js](src/screens/ProjectsScreen.js#L62-L80).

### Lists and loading

- **`FlatList`**: virtualized list for potentially long data. Key props: `data`, `renderItem`, `keyExtractor`, `ListEmptyComponent`, `ItemSeparatorComponent`, `onEndReached`, `refreshing`, and `onRefresh`.
- **`ScrollView`**: scroll container for a small amount of content. It renders all children, so avoid using it as a long-data list.
- **`SectionList`**: virtualized grouped list.
- **`ActivityIndicator`**: native spinner. Keep the loading state separate from empty and error states.
- **`RefreshControl`**: pull-to-refresh control; requires a `refreshing` boolean and `onRefresh` callback.

Projects has stats, filters, cards, and refresh. Its `FlatList` is nested inside a `ScrollView` and has `scrollEnabled={false}`: [ProjectsScreen.js](src/screens/ProjectsScreen.js#L213-L300). This can be acceptable for small content, but for a larger dataset restructure to one virtualized list with header components so virtualization works well.

### What is a prop?

A prop is a component input. For example, `numberOfLines={2}` tells a `Text` component how many lines to show. A callback such as `onPress={() => handleDelete(item)}` passes behavior to a touchable. Props flow downward; events/callbacks can flow upward by invoking a callback supplied by the parent.

---

## 4. React fundamentals: state, hooks, and rendering

### Props versus state

| Props | State |
|---|---|
| Supplied by a parent | Owned by a component or state manager |
| Read-only to the child | Updated with a setter or state action |
| Used to configure/reuse a component | Used for data that changes during interaction |

Do not mutate state directly. For arrays and objects, create a new value when updating. Example: `setItems(previous => [...previous, newItem])`.

### `useState`

`useState(initialValue)` returns the current value and a setter. In Projects, state includes `projects`, `loading`, `refreshing`, and `activeFilter`: [ProjectsScreen.js](src/screens/ProjectsScreen.js#L27-L31). Those values drive loading UI, displayed cards, and filters.

### `useEffect`

`useEffect` performs a side effect after rendering—for example loading data, subscribing to an event, or synchronizing with an external system. It takes an effect function and dependency array. An empty dependency array means the effect is intended to run on mount (and in development may run more than once under some React configurations). Include every reactive value used by the effect, or restructure the code to avoid stale values. Return a cleanup function for subscriptions/timers.

### `useCallback` and memoization

`useCallback` memoizes a function identity between renders while dependencies remain unchanged. It can help when a callback is passed to memoized children or used by an API that tracks callback identity; it is not automatically a performance improvement. Projects wraps the callback used with `useFocusEffect`: [ProjectsScreen.js](src/screens/ProjectsScreen.js#L43-L47).

Other hooks to recognize:

- `useMemo`: caches a computed value when recalculating it is expensive.
- `useRef`: stores a mutable value that does not cause a render, often a native reference or timer ID.
- Custom hook: a reusable function whose name starts with `use`, e.g. a future `useProjects()` data hook.

### Derived values

Do not store data in state when it can be calculated from existing state. Projects computes filtered projects and counts from the projects and active filter: [ProjectsScreen.js](src/screens/ProjectsScreen.js#L84-L104). This avoids synchronization bugs. For very large data, memoization may be justified after measurement.

### Async UI states

A robust screen accounts for at least:

1. Initial loading.
2. Success with results.
3. Success with no results.
4. Error, with retry.
5. Refreshing existing results.

Projects already shows a spinner, a no-projects state, and a filter-no-match state; it reports load errors with an alert: [ProjectsScreen.js](src/screens/ProjectsScreen.js#L33-L41), [ProjectsScreen.js](src/screens/ProjectsScreen.js#L220-L302). Industry-ready screens often render a persistent inline error/retry state rather than relying only on an alert.

---

## 5. Styling, layout, and accessibility

### Flexbox

React Native layout is primarily Flexbox. Common defaults and properties to know:

- `flex: 1`: occupy available space.
- `flexDirection: 'row'` or `'column'`: main axis direction (column is the usual default).
- `justifyContent`: distribution on the main axis.
- `alignItems`: alignment on the cross axis.
- `flexWrap: 'wrap'`: allow items to move to another row.
- `gap`, `padding`, `margin`, `borderRadius`, `borderWidth`, `width`, `height`.

Projects styles use card layouts, row alignment, wrapping, and Android `elevation`: [ProjectsScreen.js](src/screens/ProjectsScreen.js#L345-L383). RN styles are JavaScript objects, not CSS strings: `fontSize: 16`, not `font-size: 16px`.

### `StyleSheet.create`

`StyleSheet.create({...})` organizes styles and catches some invalid style values with tooling. A component can combine styles with an array, e.g. `style={[styles.button, isActive && styles.activeButton]}`; later styles override earlier ones. Dynamic values can be inline, but shared design tokens/theme values reduce duplication.

### Responsive and platform-aware UI

- Test on at least one small and one large screen, and on both Android/iOS when possible.
- Account for status bar, safe area, keyboard, text scaling, and long translations/content.
- Use `Platform.select` or platform-specific files only when behavior genuinely differs.
- Avoid hard-coded sizes where flexible layout can adapt; test orientation and font scaling as appropriate.

### Accessibility essentials

- Give controls meaningful labels, roles, and states (`accessibilityLabel`, `accessibilityRole`, `accessibilityState`).
- Ensure touch targets are large enough, controls have visible feedback, and color is not the only signal.
- Support screen readers, dynamic text sizing, and adequate contrast.
- Use `Text` semantics thoughtfully; emojis/icons alone may not convey meaning.

Accessibility is a production quality area to audit; the app's visual UI should not be assumed accessible merely because it renders.

---

## 6. Navigation and screen architecture

This app uses React Navigation with a root stack, bottom tabs, and nested career/admin stacks. The navigator composition is visible in [App.js](App.js#L63-L84), [App.js](App.js#L87-L148), and [App.js](App.js#L157-L236).

### Navigation concepts

- **Stack navigator:** push detail/form screens and go back.
- **Tab navigator:** switch between top-level destinations.
- **Nested navigator:** a tab can contain its own stack, such as Career → listings → detail → apply.
- **Route params:** data passed to a destination, e.g. `navigation.navigate('AddProject', { project: item })`: [ProjectsScreen.js](src/screens/ProjectsScreen.js#L185-L193).
- **Screen options:** headers, titles, icons, tab colors, and gestures.

Pass identifiers or minimal route data when possible, and reload authoritative data if it may have changed. Avoid passing large or non-serializable objects through navigation state unless a design specifically calls for it.

### Authentication and authorization

The login flow stores tokens and user information, then navigates based on role: [LoginScreen.js](src/screens/LoginScreen.js#L64-L112). The app's route configuration starts at Login and contains student and admin destinations: [App.js](App.js#L189-L206).

Security distinction to explain in an exam:

- **Authentication:** who is the user?
- **Authorization:** what is the authenticated user allowed to do?

Hiding admin screens in the UI is not a security boundary. The backend must enforce permissions for every protected request. A production app should restore/check session state at startup and handle expiry consistently.

---

## 7. Forms, validation, and CRUD

**CRUD** means Create, Read, Update, Delete. Project management demonstrates all four operations: load projects, add/edit via a form, and delete after confirmation. The API methods are grouped in [apiService.js](src/api/apiService.js#L247-L265); screen behavior and add/edit form are in [ProjectsScreen.js](src/screens/ProjectsScreen.js#L62-L80) and [AddProjectScreen.js](src/screens/AddProjectScreen.js#L34-L88), [AddProjectScreen.js](src/screens/AddProjectScreen.js#L91-L220).

### Form building blocks

- Store field values in state (or a form library for complex forms).
- Validate required fields and formats before submission.
- Show field-specific errors next to the relevant controls.
- Disable duplicate submissions while loading.
- Preserve user input after recoverable failures.
- Normalize data (trim whitespace, normalize URLs) before sending.
- Give accessible labels and appropriate keyboard types.

This app implements forms directly with React state and `TextInput`; it does not list a form library in [package.json](package.json#L13-L35). Login/registration include validation and feedback: [LoginScreen.js](src/screens/LoginScreen.js#L24-L60) and [RegisterScreen.js](src/screens/RegisterScreen.js#L13-L110).

Client validation improves user experience, but the server must validate again because clients can be modified or bypassed. Also be aware of inconsistent password minimums between login and registration as a quality issue to review.

### Deletion flow

A destructive operation should clearly identify what will be removed, offer cancel, and handle request failure. Projects uses an `Alert` confirmation then calls the delete method and reloads the list: [ProjectsScreen.js](src/screens/ProjectsScreen.js#L62-L80). Consider optimistic updates only when rollback/error handling is designed.

---

## 8. Networking, API design, and persistence

### Client/server model

The mobile app is a client. It makes HTTP requests to a backend API, receives JSON, and renders the result. The backend owns persistent data and must make final authorization/validation decisions. This project centralizes requests and feature methods in [apiService.js](src/api/apiService.js#L5-L69), with project methods in [apiService.js](src/api/apiService.js#L247-L265).

### HTTP concepts to know

- `GET`: retrieve data.
- `POST`: create or trigger an operation.
- `PUT`/`PATCH`: update data (the exact semantics depend on API design).
- `DELETE`: remove a resource.
- Status codes: `2xx` success, `4xx` client/request/auth problems, `5xx` server problems.
- Headers carry metadata such as content type and authorization.
- JSON is a common request/response format.

The shared request function reads a token, sets headers, serializes request data, applies a timeout, parses JSON, and throws for unsuccessful responses: [apiService.js](src/api/apiService.js#L5-L69). It handles an HTTP 401 by clearing stored session keys.

### Reliability and errors

- Treat network errors, timeouts, invalid JSON, and server errors as separate cases when useful.
- Use `try/catch/finally` so loading state always resets.
- Avoid showing raw server internals to users; log useful diagnostics only in development.
- Consider retry carefully: do not blindly retry non-idempotent operations such as payment or create requests.
- Consider cancellation or stale-response protection when screens unmount or requests overlap.

Projects uses `finally` to reset loading/refresh flags even after failure: [ProjectsScreen.js](src/screens/ProjectsScreen.js#L33-L41). The service uses `AbortController` for a 30-second timeout: [apiService.js](src/api/apiService.js#L35-L45).

### AsyncStorage

AsyncStorage is asynchronous, persistent, key-value storage. The app uses it for tokens and cached user/admin objects: see [LoginScreen.js](src/screens/LoginScreen.js#L100-L111) and [EditProfileScreen.js](src/screens/EditProfileScreen.js#L100-L120).

It is suitable for non-secret preferences/cache, but it is not encrypted secure credential storage. For production authentication tokens, evaluate an OS-backed secure-storage solution supported by the chosen Expo/RN version. Never store plaintext passwords. Always plan for expiry, logout, and invalid/partial cache contents.

### Development API URL caveat

The service currently hard-codes an HTTP loopback URL in [apiService.js](src/api/apiService.js#L1-L12), while Expo configuration has a separate API URL value in [app.json](app.json#L27-L28). A phone's `127.0.0.1` refers to the phone itself, not the developer's computer. Configure a reachable development server address per environment, and use HTTPS in production. Keep secrets out of client-side configuration: app bundles can be inspected.

---

## 9. Expo and device capabilities

Expo packages in [package.json](package.json#L13-L35) support icons, storage, navigation dependencies, image picker, file uploads, printing, and sharing.

### Photo selection and upload

Profile editing requests permission, invokes photo selection/camera functionality, and uploads an image: [EditProfileScreen.js](src/screens/EditProfileScreen.js#L45-L120). The service uses an Expo FileSystem multipart uploader: [apiService.js](src/api/apiService.js#L85-L118). Permissions and plugin configuration belong in Expo configuration: [app.json](app.json#L30-L38).

Presentation points:

- Ask only for permissions when the feature needs them.
- Explain why permission is needed and handle denial gracefully.
- Validate selected file type/size and show upload progress/failure where appropriate.
- Do not assume a local image URI is a publicly accessible URL.

### Linking, printing, and sharing

Projects uses `Linking.openURL` to open project links: [ProjectsScreen.js](src/screens/ProjectsScreen.js#L82-L89). Share functionality generates and shares portfolio output: [ShareScreen.js](src/screens/ShareScreen.js#L45-L78) and [ShareScreen.js](src/screens/ShareScreen.js#L94-L109).

Validate external URLs and handle unavailable apps or malformed links. For generated documents, escape user-provided content before inserting it into HTML and test special characters. This is both a correctness and security concern.

---

## 10. State management choices and architecture maturity

Most state in this app is local to screens (`useState`) and data access is centralized in the API service. That is a reasonable starting approach for a student application.

As the app grows, consider:

- Extracting repeated loading/error/refresh logic into custom hooks.
- Creating shared components and a design system (buttons, fields, cards, colors, spacing).
- Introducing context or a state library only when several distant screens need the same changing state.
- Separating presentation components from data-fetching/business logic.
- Defining typed API response models with TypeScript (TypeScript is a dev dependency, but the current screens are JavaScript).
- Adding a consistent API client, environment configuration, schemas, and service tests.

Do not add a state library just because an app uses React. Explain the problem it would solve first: duplicated state, complex shared updates, or predictable cross-screen flows.

---

## 11. Testing, debugging, and release awareness

The project includes a Jest Expo preset and TypeScript tooling in [package.json](package.json#L37-L45), but the package scripts do not declare a test command. Be transparent about that in a presentation.

### Testing layers

1. **Unit tests:** pure validation, formatting, and utility functions.
2. **Component tests:** input interactions, state changes, accessible labels, error and empty states.
3. **Integration tests:** screen and API interactions with a mocked service.
4. **End-to-end tests:** login and major workflows on a device/emulator.
5. **Manual device tests:** permissions, keyboard, navigation, network configuration, and platform-specific UI.

### Debugging checklist

- Read the first meaningful stack trace, not just the final error line.
- Confirm which emulator/device is running and whether the API server is reachable from it.
- Check Metro/Expo logs, native logs, request URL/status, and response format.
- Reproduce with both empty and populated data; test slow/offline network.
- Test permission granted, denied, and revoked cases.
- Check Android and iOS separately where platform-specific features are involved.

### Release checklist

- Use production API configuration and HTTPS.
- Remove or redact sensitive logging.
- Confirm backend authorization and validation.
- Test app lifecycle, expired sessions, and logout.
- Review permissions, accessibility, privacy, and data retention.
- Build and test a release build, not only the development server.

---

## 12. Exam and lecturer questions with model answers

### Q1. What is React Native?
A framework for creating native mobile interfaces using React and JavaScript/TypeScript. It uses native platform views rather than HTML DOM elements.

### Q2. What is the difference between props and state?
Props are inputs supplied by a parent and are read-only to the receiving component. State is component-owned changing data; updating it requests a re-render.

### Q3. What is a hook? Name the hooks used here.
A hook lets a function component use React features. This app uses `useState` for screen state and `useCallback` with React Navigation's `useFocusEffect` to reload when the Projects screen is focused.

### Q4. Why use `FlatList` instead of mapping a large array inside a `ScrollView`?
`FlatList` virtualizes rendering so only the relevant visible items (plus a window) need to be mounted. This helps memory and scrolling performance for long lists. It also provides list-specific features such as refresh and end-reached callbacks.

### Q5. What does `keyExtractor` do?
It supplies a stable unique key per list item so React can identify items across insertions, deletions, and reordering. IDs from the backend are preferred; random keys are unstable and should not be used as a fallback for rendered list identity.

### Q6. How does project loading work?
The screen sets/starts in a loading state, calls `api.getProjects()`, stores an array response in state, catches failures, and uses `finally` to clear loading/refreshing. State changes cause the UI to render loading, empty, or list content.

### Q7. How does navigation work?
React Navigation's root stack contains major flows; the student area uses bottom tabs, and Career uses a nested stack. `navigation.navigate` moves to a registered route and can pass route parameters.

### Q8. What is CRUD? Give this app's example.
Create, Read, Update, Delete. Project screens read and list projects, add/edit them via a form, and delete after a confirmation prompt.

### Q9. How are API requests authenticated?
The API service reads the stored admin/student token and places it in the authorization header. The server must validate the token and authorize each operation. Client-side checks alone do not secure data.

### Q10. Why is AsyncStorage not ideal for production tokens?
It is persistent key-value storage but not an encrypted secure credential vault. A secure-storage option backed by platform security is more appropriate for sensitive tokens.

### Q11. What happens when the project API returns 401?
The shared API service removes stored student/admin session values and throws an error. The UI should then consistently route the user to re-authenticate and explain the expired session.

### Q12. What is one issue you would improve in this app?
Examples: configure an environment-specific reachable API URL instead of hard-coding loopback; use secure token storage; replace nested `ScrollView`/`FlatList` and random keys with a single virtualized list and stable IDs; add tests; improve accessibility; or use a consistent reusable theme.

### Q13. What is the difference between authentication and authorization?
Authentication establishes identity. Authorization determines what that identity may do. The backend needs to enforce authorization even if the mobile UI hides admin controls.

### Q14. What does `finally` do in an async request flow?
It runs whether the promise succeeds or throws, so it is useful for resetting a spinner or cleaning up a timer.

### Q15. What is Expo's role here?
Expo provides a managed development/build ecosystem and APIs/packages for device capabilities such as image picking, file handling, printing, and sharing.

---

## 13. Practical study plan and exercises

### Beginner foundations

- Explain `View`, `Text`, `TextInput`, `Image`, and `TouchableOpacity` without calling them HTML tags.
- Trace a value from a `TextInput` `onChangeText` handler into state and back to the `value` prop.
- Change a project filter and explain why React re-renders.
- Explain the purpose of `StyleSheet.create` and the Flexbox styles in a project card.

### Intermediate app skills

- Trace a project from backend response to `projects` state to `renderItem`.
- Trace add, edit, and delete through screen → service method → API endpoint.
- Add an explicit retryable error state to a data screen.
- Add a stable key strategy and remove random key generation.
- Rework a list so long content uses one virtualized list with header content.
- Audit every form for labels, validation, keyboard types, disabled/loading behavior, and server errors.

### Industry-oriented improvements

- Move the API base URL to environment-specific configuration and verify Android emulator, physical device, and production networking.
- Add secure token storage, startup session restoration, and a consistent logout/401 flow.
- Add typed API models and centralize error/result conventions.
- Add tests for validation, service methods, loading/empty/error UI, and a critical end-to-end user journey.
- Add accessibility labels/roles, test font scaling, and verify screen-reader navigation.
- Add analytics only with appropriate privacy notice and consent; avoid logging credentials or personal data.
- Review links and generated HTML for validation/escaping.

---

## 14. Presentation-ready summary

> “StudentPortfolioApp is an Expo-managed React Native application. The UI is organized into function components and screens. React state controls form values, loading, refresh, and selected filters; React Navigation composes authentication, student tabs, career flows, and admin screens. Screens call a centralized API service that sends HTTP requests and uses AsyncStorage for session/cache values. Expo packages provide device features such as image picking and document sharing. A key next step is improving production configuration and security—for example using an environment-specific HTTPS API URL, secure token storage, stable virtualized lists, and automated tests.”

### Final self-check before presenting

- [ ] I can explain a component, JSX, props, state, and re-rendering.
- [ ] I can distinguish `ScrollView` from `FlatList` and explain list keys.
- [ ] I can describe the loading/success/empty/error states of a feature.
- [ ] I can trace one action from user tap through navigation/API and back to the UI.
- [ ] I can explain authentication versus authorization and AsyncStorage limitations.
- [ ] I can identify at least two real improvements without claiming the app already has them.
- [ ] I have tested the demo path and backend connectivity on the actual device/emulator.
