# FlowLock React Syllabus Mapping

This document maps the React syllabus to the actual implementation inside `FE/src`.

| Syllabus topic | Status | FlowLock implementation | Practical example |
|---|---|---|---|
| Introduction to React and why React | Implemented | Component-based Vite application with reusable UI in `src/components`. | `TaskCard` is rendered repeatedly for every task instead of rewriting task markup. |
| Single Page Applications | Implemented | `BrowserRouter` keeps navigation inside one page in `src/App.jsx`. | Opening `/tasks` changes the view without a full browser reload. |
| Vite setup and project structure | Implemented | `FE/package.json`, `vite.config.js`, `src/main.jsx`, and feature folders. | `npm run build` creates the production bundle in `FE/dist`. |
| JSX | Implemented | JSX is used in all `src/**/*.jsx` components and pages. | `<TaskModal ... />` declares the modal as JSX and passes props. |
| Functional components | Implemented | All pages and shared UI use function components. | `DashboardPage`, `TasksPage`, and `KanbanBoard` are functional components. |
| Component reusability and organization | Implemented | Components are separated under `src/components`. | `TaskModal`, `DeleteConfirmModal`, and `DependencyInspectorModal` are shared across multiple pages. |
| Props and parent-to-child communication | Implemented | Event and data props connect pages to components. | `KanbanBoard` receives `filteredTasks` and calls `onMoveTask(taskId, status)`. |
| `useState` and multiple state variables | Implemented | Controlled UI state is in pages and components. | `LoginPage` stores email, password, remember-me, errors, and submitting state. |
| Event handling | Implemented | JSX handlers handle submit, click, and drag/drop events. | `KanbanBoard.handleDrop` receives a dropped task and target column. |
| Controlled forms | Implemented | Authentication and task forms use state-bound inputs. | `TaskModal` controls title, description, status, priority, assignee, date, and dependencies. |
| Conditional rendering | Implemented | Loading, errors, empty states, and role/content states are conditionally rendered. | The task details page shows loading, not-found, or task information as separate states. |
| Rendering lists and keys | Implemented | Lists use `map()` and stable `task.id` or `act.id` keys. | `KanbanBoard` maps tasks into Backlog, Todo, In Progress, and Done columns. |
| `useEffect` and dependency arrays | Implemented | Effects load workspace data, synchronize session users, and update document theme. | `DashboardPage` loads tasks and activities when its workspace loader changes. |
| Side effects | Implemented | API calls and browser storage are managed outside rendering. | `AuthContext` verifies the stored JWT with `/auth/me` in an effect. |
| API calls and loading/error states | Implemented | Axios services, context state, and page retry/loading UI are provided. | `WorkspaceContext.loadWorkspace` displays `loading`, `lastError`, and offline state. |
| Axios integration | Implemented | `src/services/axiosClient.js` configures timeout, JWT bearer headers, and unified errors. | `getTasksAPI()` sends a protected request to `/tasks`. |
| Custom hooks | Implemented | `src/hooks/useDebounce.js` centralizes debounced search state. | Dashboard and task search wait 200 ms before recalculating filtered tasks. |
| BrowserRouter, Routes, and Route | Implemented | `App.jsx` defines public, guest, protected, layout, and not-found routes. | `/tasks/:id` uses a dynamic route. |
| Navigation and `useNavigate` | Implemented | `Link`, `NavLink`, and `useNavigate` perform SPA navigation. | Login returns to the original protected route; logout opens `/login`. |
| `useParams` | Implemented | `TaskDetailsPage` reads the dynamic task ID. | `/tasks/task-123` renders the details for `task-123`. |
| Nested routes/shared layout | Implemented | Protected routes render `AuthenticatedLayout` and nested `Outlet` pages. | The sidebar and header remain shared while the dashboard or task page changes. |
| Protected routes | Implemented | `ProtectedRoute` waits for verification, then redirects unauthenticated users. | Directly opening `/profile` while signed out redirects to `/login`. |
| Context API: createContext and Provider | Implemented | Auth, theme, toast, and workspace contexts use providers. | `AuthProvider` exposes user and login/logout methods to descendant components. |
| `useContext` global state | Implemented | Custom hooks consume global state. | `useWorkspace()` supplies tasks, metrics, CRUD operations, and loading state. |
| Tailwind CSS | Implemented | Tailwind is configured and utility classes are combined with the existing CSS design system. | Utility utilities handle responsive grids while `styles.css` preserves the established visual system. |
| Theme context | Implemented | `ThemeContext` stores the theme preference and changes `data-theme`. | The sidebar theme toggle switches dark/light mode. |
| Login and registration | Implemented | `LoginPage` and `SignupPage` call backend auth APIs. | Signup validates name, email, password complexity, and matching confirmation. |
| JWT authentication | Implemented | Axios stores the token in the session and optional local persistence and sends it as Bearer auth. | `/auth/me` verifies the token after page refresh. |
| Logout and auth persistence | Implemented | `AuthContext.logout` clears session/local storage and redirects. | `rememberMe` chooses session-only or local persistence. |
| React/Express integration | Implemented | Frontend API functions match existing Express `/api` routes. | Task CRUD calls `/api/tasks`; activity calls `/api/activity`. |
| CORS awareness and API error handling | Implemented | Backend permits cross-origin requests; Axios normalizes network, timeout, and HTTP errors. | If the backend is offline, the layout shows a retry banner and connection message. |

