# FlowLock React Viva Guide

## 1. React fundamentals

React is a JavaScript library for building component-based user interfaces. FlowLock uses functional components. A component is a reusable JavaScript function that returns JSX. The Vite app in `src/main.jsx` creates the React root and renders `App`.

React is useful for FlowLock because task cards, modals, filters, metrics, and navigation are reused and updated from state instead of manually editing DOM elements.

## 2. JSX

JSX is HTML-like syntax compiled to JavaScript. In FlowLock, `<TaskCard task={task} />` creates a `TaskCard` component and passes a task object as a prop.

## 3. Props vs state

Props pass data and callback functions from a parent to a child. State stores data that can change and cause a re-render.

- Props: `DashboardPage` passes `filteredTasks` to `KanbanBoard`.
- State: `TaskModal` stores `title`, `description`, and `dependsOn`.

State belongs where it is needed. Shared state belongs in Context, such as the authenticated user and task workspace.

## 4. `useState`

`useState(initialValue)` creates state and a setter. `LoginPage` uses separate state variables for email, password, remember-me, error, and submit status. `setEmail` updates the controlled input.

## 5. `useEffect`

`useEffect(callback, dependencies)` runs side effects after rendering. FlowLock uses it for API loading and browser document attributes.

- `DashboardPage` loads workspace data.
- `AuthContext` verifies the session once.
- `ThemeContext` adds `data-theme` to the document.

The dependency array controls reruns. An empty array means run after the initial mount.

## 6. Context API

Context shares global values without passing props through many levels.

- `createContext` creates `AuthContext`, `ThemeContext`, `ToastContext`, or `WorkspaceContext`.
- A Provider supplies values.
- `useContext` or a custom hook such as `useAuth()` consumes the value.

## 7. React Router

`BrowserRouter` enables SPA navigation. `Routes` chooses a matching `Route`. FlowLock has public, guest, protected, and layout routes in `src/App.jsx`.

`useParams()` reads `:id` from `/tasks/:id`. `useNavigate()` performs navigation after login, logout, deletion, or a back action. `Outlet` renders child routes inside `AuthenticatedLayout`.

## 8. Protected routes

`ProtectedRoute` checks `isAuthenticated`. It first shows a verification screen while `isVerifying` is true. If not authenticated, it redirects to `/login` and stores the requested location for return after login.

`GuestRoute` prevents authenticated users from viewing login or signup again.

## 9. Axios and API integration

Axios is a promise-based HTTP client. `axiosClient.js` defines the backend URL, timeout, Bearer token interceptor, and response/error interception.

`api.js` is the service layer. It maps frontend actions to existing Express routes such as `/api/auth/login`, `/api/tasks`, and `/api/activity`.

The backend and frontend do not share JavaScript objects. They communicate through JSON over HTTP.

## 10. Authentication and JWT

Login sends email and password. The Express backend returns a JWT. The frontend stores the JWT with user session data and sends `Authorization: Bearer <token>` to protected APIs.

`/auth/me` verifies the session after reload. Logout removes session/local storage and redirects. A JWT is not encrypted; it is signed and must be protected and sent over HTTPS in production.

## 11. Forms and validation

FlowLock validates inputs using controlled components and shared utility functions. Signup validates email, password complexity, and confirmation. Task forms validate title, description, duplicates, due dates, cycles, and incomplete dependencies.

Server validation is still required because frontend validation can be bypassed.

## 12. Tailwind CSS

FlowLock uses Tailwind utility classes and keeps `src/styles/styles.css` for its established design system. Tailwind theme colors reference CSS variables, so dark/light themes work consistently.

Tailwind is suitable here because utility classes provide responsive layouts without replacing the existing CSS.

## 13. React vs vanilla JavaScript

Vanilla JavaScript manually selects and updates DOM elements. React declaratively rerenders components from state. FlowLock would require much more manual DOM synchronization in vanilla JavaScript because it has task cards, filters, modals, theme, authentication, and shared workspace state.

## 14. FlowLock code-based viva questions

**Where is the main router?** `src/App.jsx`.

**Where is global authentication state?** `src/context/AuthContext.jsx`.

**Where are tasks stored globally?** `src/context/WorkspaceContext.jsx`.

**How does drag-and-drop work?** `KanbanBoard` stores a dragged task ID and calls `onMoveTask(taskId, targetStatus)` on drop.

**How are dependency moves validated?** `src/utils/dependencyEngine.js` calculates locks and `canMoveTask()` checks whether prerequisites are complete.

**How are dependencies recalculated?** `recalculateLocks()` reads each task's `dependsOn` array and marks the task locked if a dependency is not Done.

**How is a custom task route implemented?** `TaskDetailsPage` uses `useParams()` and displays `/tasks/:id`.

**How are loading and error states handled?** Workspace loading state disables/replaces content, while Axios error normalization supplies readable messages and retry UI.

**How does theme switching work?** `ThemeContext` updates state and `document.documentElement.dataset.theme`; storage saves the preference.

**How is searching optimized?** `useDebounce` delays the search state update by 200 ms.

**What happens if React renders an unexpected error?** `AppErrorBoundary` provides an accessible fallback and reload button.

## 15. Common viva questions

**What is a SPA?** A single HTML page whose JavaScript dynamically displays different routes.

**What is a controlled component?** A form input whose value comes from React state and changes through `onChange`.

**What is re-rendering?** React runs components again after state or prop changes and updates the DOM where needed.

**What is the Virtual DOM?** React's in-memory representation used to calculate DOM changes efficiently.

**What is an effect dependency array?** The values React watches to decide whether an effect should rerun.

**What is lifting state up?** Moving shared state to a common parent or Context provider.

**What is a REST API?** A resource-based HTTP interface using methods such as GET, POST, PATCH, and DELETE.

**What is CORS?** A browser security mechanism that controls which origins may call an API. The Express backend enables CORS for the frontend.

**Why not trust frontend validation only?** Users can bypass browser code. The backend also validates authentication and task rules.

**What happens on refresh?** `AuthContext` reads stored session data and verifies it with `/auth/me`; theme state is read from preferences.
