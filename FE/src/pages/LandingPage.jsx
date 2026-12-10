import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { isTaskLocked, recalculateLocks } from '../utils/dependencyEngine.js';
import { useToast } from '../context/ToastContext.jsx';

const DEMO_CHAIN_INITIAL = [
  {
    id: 'dep-1',
    title: 'Database Schema',
    status: 'Done',
    priority: 'High',
    dependsOn: [],
    locked: false,
    description: 'Data model & tables created'
  },
  {
    id: 'dep-2',
    title: 'Authentication',
    status: 'Todo',
    priority: 'High',
    dependsOn: ['dep-1'],
    locked: false,
    description: 'OAuth & JWT session system'
  },
  {
    id: 'dep-3',
    title: 'Dashboard Integration',
    status: 'Todo',
    priority: 'High',
    dependsOn: ['dep-2'],
    locked: true,
    description: 'Wire API endpoints into UI'
  },
  {
    id: 'dep-4',
    title: 'E2E Testing',
    status: 'Backlog',
    priority: 'Medium',
    dependsOn: ['dep-3'],
    locked: true,
    description: 'Automated test suite execution'
  },
  {
    id: 'dep-5',
    title: 'Production Deployment',
    status: 'Backlog',
    priority: 'High',
    dependsOn: ['dep-4'],
    locked: true,
    description: 'CI/CD release to production'
  }
];

const GRAPH_NODES = [
  { id: 'g1', title: 'Project Planning', status: 'Done', dependsOn: [], desc: 'Define tech stack & architecture' },
  { id: 'g2', title: 'Database Design', status: 'Done', dependsOn: ['g1'], desc: 'Schema & migrations' },
  { id: 'g3', title: 'Authentication', status: 'Done', dependsOn: ['g2'], desc: 'JWT session management' },
  { id: 'g4', title: 'Core API', status: 'In Progress', dependsOn: ['g2'], desc: 'REST endpoints' },
  { id: 'g5', title: 'Dashboard UI', status: 'Todo', dependsOn: ['g3', 'g4'], desc: 'Kanban interface' },
  { id: 'g6', title: 'E2E Testing', status: 'Backlog', dependsOn: ['g5'], desc: 'Automated test suites' },
  { id: 'g7', title: 'Deployment', status: 'Backlog', dependsOn: ['g6'], desc: 'Production release' }
];

const KANBAN_PREVIEW_TASKS = [
  { id: 'kb-1', title: 'Database Schema', status: 'Done', priority: 'High', locked: false },
  { id: 'kb-2', title: 'Authentication Service', status: 'In Progress', priority: 'High', locked: false },
  { id: 'kb-3', title: 'Dashboard Integration', status: 'Todo', priority: 'High', locked: true, blocking: 'Authentication Service' },
  { id: 'kb-4', title: 'Production Deployment', status: 'Backlog', priority: 'Medium', locked: true, blocking: 'Dashboard Integration' }
];

const FEATURES = [
  { icon: '🔗', title: 'Dependency-Aware Tasks', desc: 'Link tasks to required prerequisites. FlowLock ensures work only begins when dependencies are 100% complete.' },
  { icon: '⚡', title: 'Automatic Lock Propagation', desc: 'Completing a prerequisite automatically evaluates the graph and unlocks downstream dependent tasks in real time.' },
  { icon: '🔄', title: 'Cycle Detection', desc: 'Depth-First Search (DFS) validation blocks circular dependency chains before they can corrupt your workflow.' },
  { icon: '🖐️', title: 'Drag-and-Drop Kanban', desc: 'Intuitive 4-column drag-and-drop board with anti-cheat state validation rules built into column moves.' },
  { icon: '🕸️', title: 'Dependency Graph Inspection', desc: 'Visual inspector to map out your project\'s Directed Acyclic Graph (DAG) and spot upcoming bottlenecks.' },
  { icon: '🔍', title: 'Task Search & Filtering', desc: 'Instant filter by status, priority, locked state, or keyword search across assignees and descriptions.' },
  { icon: '📥', title: 'Import & Export', desc: 'Export entire project board states to JSON for backup or share workspace schemas across engineering teams.' },
  { icon: '💾', title: 'Workspace Persistence', desc: 'Automatic MongoDB synchronization ensures your workspace state is preserved seamlessly across sessions.' },
  { icon: '📜', title: 'Activity Tracking', desc: 'Real-time audit log tracking task creation, edits, state moves, blocked attempts, and lock unlocks.' },
  { icon: '📊', title: 'Workspace Insights', desc: 'At-a-glance metrics cards displaying total completion rate, unblocked workspace health, and active bottlenecks.' }
];

export const LandingPage = () => {
  const { showToast } = useToast();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [demoChain, setDemoChain] = useState(() =>
    recalculateLocks(DEMO_CHAIN_INITIAL.map((t) => ({ ...t, dependsOn: [...t.dependsOn] })))
  );
  const [selectedGraphNodeId, setSelectedGraphNodeId] = useState('g5');
  const [shakingMiniId, setShakingMiniId] = useState(null);

  useEffect(() => {
    document.body.classList.add('landing-body');
    return () => {
      document.body.classList.remove('landing-body');
    };
  }, []);

  const notifyLanding = (msg, type = 'info') => {
    showToast(msg, type, 3500, 'landing');
  };

  const completeNextPrerequisite = () => {
    const readyTask = demoChain.find((t) => !t.locked && t.status !== 'Done');
    if (readyTask) {
      const updated = recalculateLocks(
        demoChain.map((t) =>
          t.id === readyTask.id ? { ...t, status: 'Done' } : { ...t }
        )
      );
      setDemoChain(updated);
      notifyLanding(
        `✓ "${readyTask.title}" marked DONE! Downstream locks recalculated.`,
        'success'
      );
    } else {
      notifyLanding('All demo tasks are already completed! Reset to try again.', 'info');
    }
  };

  const moveTaskForward = () => {
    const inProgressTask = demoChain.find((t) => t.status === 'In Progress');
    const readyTask = demoChain.find((t) => !t.locked && t.status === 'Todo');

    if (inProgressTask) {
      const updated = recalculateLocks(
        demoChain.map((t) =>
          t.id === inProgressTask.id ? { ...t, status: 'Done' } : { ...t }
        )
      );
      setDemoChain(updated);
      notifyLanding(`✓ "${inProgressTask.title}" moved to DONE.`, 'success');
    } else if (readyTask) {
      const updated = recalculateLocks(
        demoChain.map((t) =>
          t.id === readyTask.id ? { ...t, status: 'In Progress' } : { ...t }
        )
      );
      setDemoChain(updated);
      notifyLanding(`⚡ "${readyTask.title}" moved to IN PROGRESS.`, 'info');
    } else {
      const lockedTask = demoChain.find((t) => t.locked);
      if (lockedTask) {
        notifyLanding(
          `🔒 Action Blocked! "${lockedTask.title}" is locked until prerequisites complete.`,
          'error'
        );
      } else {
        notifyLanding('No tasks left to move!', 'info');
      }
    }
  };

  const resetDemoChain = () => {
    setDemoChain(
      recalculateLocks(DEMO_CHAIN_INITIAL.map((t) => ({ ...t, dependsOn: [...t.dependsOn] })))
    );
    notifyLanding('Demo reset to initial state.', 'info');
  };

  const lockedDemoTask = demoChain.find((t) => t.locked);
  const readyDemoTask = demoChain.find((t) => !t.locked && t.status !== 'Done');

  const selectedGraphNode =
    GRAPH_NODES.find((n) => n.id === selectedGraphNodeId) || GRAPH_NODES[4];
  const selectedGraphLocked = isTaskLocked(selectedGraphNode, GRAPH_NODES);
  const selectedGraphPrereqs = selectedGraphNode.dependsOn.map((depId) => {
    const dep = GRAPH_NODES.find((n) => n.id === depId);
    return dep ? dep.title : depId;
  });

  const handleMiniCardClick = (task) => {
    if (task.locked) {
      setShakingMiniId(task.id);
      setTimeout(() => setShakingMiniId(null), 600);
      notifyLanding(
        `🔒 Cannot move "${task.title}": Blocked by ${task.blocking}`,
        'error'
      );
    } else {
      notifyLanding(
        `⚡ "${task.title}" is ready! Move it forward in FlowLock Workspace.`,
        'info'
      );
    }
  };

  const miniColumns = ['Backlog', 'Todo', 'In Progress', 'Done'];

  return (
    <div>
      {/* NAVBAR */}
      <header className="landing-nav-header">
        <div className="landing-nav-container">
          <Link to="/" className="landing-logo">
            <span className="landing-logo-icon">🔒</span>
            <span className="landing-logo-text">FlowLock</span>
          </Link>

          <nav
            id="navLinksMenu"
            className={`landing-nav-links${mobileNavOpen ? ' mobile-open' : ''}`}
          >
            <a href="#product" className="nav-link" onClick={() => setMobileNavOpen(false)}>Product</a>
            <a href="#demo" className="nav-link" onClick={() => setMobileNavOpen(false)}>See Demo</a>
            <a href="#why-flowlock" className="nav-link" onClick={() => setMobileNavOpen(false)}>Why FlowLock</a>
            <a href="#features" className="nav-link" onClick={() => setMobileNavOpen(false)}>Features</a>
            <a href="#graph" className="nav-link" onClick={() => setMobileNavOpen(false)}>Graph</a>
            <a href="#how-it-works" className="nav-link" onClick={() => setMobileNavOpen(false)}>How It Works</a>
          </nav>

          <div className="landing-nav-actions">
            <Link to="/login" className="btn btn-secondary nav-btn-signin">
              Sign In
            </Link>
            <Link to="/signup" className="btn btn-primary nav-btn-getstarted">
              Get Started →
            </Link>
            <button
              type="button"
              id="mobileNavToggle"
              className="landing-mobile-toggle"
              aria-label="Toggle Navigation"
              onClick={() => setMobileNavOpen((prev) => !prev)}
            >
              ☰
            </button>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section id="product" className="landing-hero-section">
        <div className="landing-container hero-grid">
          <div className="hero-content">
            <div className="hero-badge">
              <span className="hero-badge-dot" />
              <span>Dependency-Aware Project Workspace</span>
            </div>

            <h1 className="hero-title">
              Your Tasks Move Forward.
              <br />
              <span className="gradient-text">Your Dependencies Decide When.</span>
            </h1>

            <p className="hero-subtitle">
              FlowLock is a dependency-aware Kanban workspace that helps teams
              understand what can move forward, what is blocked, and why.
            </p>

            <div className="hero-ctas">
              <Link to="/signup" className="btn btn-primary hero-btn-main">
                Create Your Workspace ➔
              </Link>
              <a href="#demo" className="btn btn-secondary hero-btn-sub">
                Explore FlowLock
              </a>
            </div>

            <div className="hero-stats-row">
              <div className="hero-stat">
                <span className="stat-value">100%</span>
                <span className="stat-label">Constraint Safe</span>
              </div>
              <div className="hero-stat">
                <span className="stat-value">0</span>
                <span className="stat-label">Circular Dependencies</span>
              </div>
              <div className="hero-stat">
                <span className="stat-value">Real-Time</span>
                <span className="stat-label">Lock Propagation</span>
              </div>
            </div>
          </div>

          <div className="hero-preview-container">
            <div className="hero-preview-card">
              <div className="preview-header">
                <div className="preview-dots">
                  <span className="dot red" />
                  <span className="dot yellow" />
                  <span className="dot green" />
                </div>
                <span className="preview-title">FlowLock Workspace Demo</span>
                <span className="preview-status-tag">Live Engine</span>
              </div>

              <div className="hero-kanban-mini">
                <div className="mini-col">
                  <div className="mini-col-header">
                    <span className="dot backlog" /> BACKLOG
                  </div>
                  <div className="mini-card-item card-locked">
                    <div className="mini-item-title">Production Deployment</div>
                    <div className="mini-item-tag tag-locked">🔒 LOCKED</div>
                  </div>
                </div>

                <div className="mini-col">
                  <div className="mini-col-header">
                    <span className="dot todo" /> TODO
                  </div>
                  <div className="mini-card-item card-locked">
                    <div className="mini-item-title">Dashboard Integration</div>
                    <div className="mini-item-tag tag-locked">🔒 LOCKED</div>
                  </div>
                </div>

                <div className="mini-col">
                  <div className="mini-col-header">
                    <span className="dot in-progress" /> IN PROGRESS
                  </div>
                  <div className="mini-card-item card-ready">
                    <div className="mini-item-title">Authentication Service</div>
                    <div className="mini-item-tag tag-ready">⚡ READY</div>
                  </div>
                </div>

                <div className="mini-col">
                  <div className="mini-col-header">
                    <span className="dot done" /> DONE
                  </div>
                  <div className="mini-card-item card-done">
                    <div className="mini-item-title">Database Schema</div>
                    <div className="mini-item-tag tag-done">✓ DONE</div>
                  </div>
                </div>
              </div>

              <div className="hero-preview-footer">
                <span>
                  🔒 FlowLock prevents starting blocked work before dependencies finish.
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE DEPENDENCY DEMO */}
      <section id="demo" className="landing-section demo-section">
        <div className="landing-container">
          <div className="section-header text-center">
            <span className="section-eyebrow">CORE DIFFERENTIATOR</span>
            <h2 className="section-title">See Dependencies In Action</h2>
            <p className="section-desc">
              Complete a prerequisite and watch FlowLock automatically recalculate
              which downstream tasks are ready to move.
            </p>
          </div>

          <div className="interactive-demo-wrapper">
            <div className="demo-toolbar">
              <div className="demo-toolbar-left">
                <span className="demo-pulse">●</span>
                <span style={{ fontWeight: 600, fontSize: '13px' }}>
                  Live Algorithmic State Machine
                </span>
              </div>
              <div className="demo-toolbar-controls">
                <button
                  type="button"
                  id="btnCompletePrereq"
                  className="btn btn-secondary demo-control-btn btn-success"
                  onClick={completeNextPrerequisite}
                >
                  ✓ Complete Prerequisite
                </button>
                <button
                  type="button"
                  id="btnMoveForward"
                  className="btn btn-secondary demo-control-btn"
                  onClick={moveTaskForward}
                >
                  ⚡ Move Task Forward
                </button>
                <button
                  type="button"
                  id="btnResetDemo"
                  className="btn btn-secondary demo-control-btn"
                  onClick={resetDemoChain}
                >
                  🔄 Reset Demo
                </button>
              </div>
            </div>

            <div id="interactiveDemoChain" className="demo-chain-grid">
              {demoChain.map((task, index) => {
                const isDone = task.status === 'Done';
                const isLocked = task.locked && !isDone;
                const parentTask =
                  task.dependsOn.length > 0
                    ? demoChain.find((t) => t.id === task.dependsOn[0])
                    : null;

                return (
                  <div key={task.id} style={{ display: 'contents' }}>
                    <div
                      className={`demo-chain-card ${
                        isDone
                          ? 'state-done'
                          : isLocked
                          ? 'state-locked'
                          : 'state-ready'
                      }`}
                    >
                      <div className="demo-card-header">
                        <span className="demo-card-step">Task 0{index + 1}</span>
                        {isDone ? (
                          <span className="badge badge-done">✓ DONE</span>
                        ) : isLocked ? (
                          <span className="badge badge-locked">🔒 LOCKED</span>
                        ) : (
                          <span className="badge badge-ready">⚡ READY</span>
                        )}
                      </div>
                      <h4 className="demo-card-title">{task.title}</h4>
                      <p className="demo-card-desc">{task.description}</p>
                      <div className="demo-card-dep">
                        Prerequisite:{' '}
                        {parentTask ? (
                          <strong>{parentTask.title}</strong>
                        ) : (
                          <em>None (Root Task)</em>
                        )}
                      </div>
                    </div>

                    {index < demoChain.length - 1 && (
                      <div
                        className={`demo-chain-arrow${
                          isDone ? ' active' : ''
                        }`}
                      >
                        ➔
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div id="demoActionLog" className="demo-log-banner">
              {readyDemoTask ? (
                <>
                  💡 <strong>FlowLock Engine:</strong> Task &ldquo;
                  <strong>{readyDemoTask.title}</strong>&rdquo; is READY to move!{' '}
                  {lockedDemoTask ? (
                    <>
                      Task &ldquo;<strong>{lockedDemoTask.title}</strong>&rdquo; is
                      currently LOCKED until prerequisites complete.
                    </>
                  ) : (
                    'All tasks unblocked!'
                  )}
                </>
              ) : !lockedDemoTask ? (
                <>
                  🎉 <strong>FlowLock Engine:</strong> All tasks in the pipeline have
                  been completed! Workspace unblocked.
                </>
              ) : (
                <>
                  🔒 <strong>FlowLock Engine:</strong> Dependent tasks are LOCKED
                  waiting on incomplete prerequisites.
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* WHY FLOWLOCK COMPARISON */}
      <section id="why-flowlock" className="landing-section why-section">
        <div className="landing-container">
          <div className="section-header text-center">
            <span className="section-eyebrow">THE FLOWLOCK ADVANTAGE</span>
            <h2 className="section-title">
              Why Traditional Kanban Fails Software Teams
            </h2>
            <p className="section-desc">
              Standard Kanban boards track column status, but fail to explain
              workflow blockages. FlowLock provides complete context.
            </p>
          </div>

          <div className="uvp-quote-card">
            <div className="uvp-quote-text">
              &ldquo;Kanban shows where work is.
              <br />
              <span className="gradient-text">
                FlowLock explains why work can&apos;t move.
              </span>
              &rdquo;
            </div>
          </div>

          <div className="comparison-grid">
            <div className="comparison-card traditional-card">
              <div className="comparison-header">
                <span className="comparison-icon">❌</span>
                <h3>Traditional Kanban</h3>
              </div>
              <div className="comparison-body">
                <div className="comparison-box">
                  <span className="comp-label">Board State:</span>
                  <div className="comp-value error">Task → Blocked</div>
                </div>
                <ul className="comparison-list">
                  <li>⚠️ No explanation for why task is stuck</li>
                  <li>⚠️ Engineers start work on blocked dependencies</li>
                  <li>⚠️ Manual effort spent untangling prerequisites</li>
                  <li>⚠️ Circular dependencies go undetected</li>
                </ul>
              </div>
            </div>

            <div className="comparison-card flowlock-card">
              <div className="comparison-header">
                <span className="comparison-icon">🔒</span>
                <h3>FlowLock Workspace</h3>
              </div>
              <div className="comparison-body">
                <div className="comparison-box flowlock-box">
                  <span className="comp-label">Board State:</span>
                  <div className="comp-value success">
                    Task → Blocked
                    <br />
                    <span className="comp-arrow">↓</span>
                    <br />
                    Missing prerequisite: Authentication
                    <br />
                    <span className="comp-arrow">↓</span>
                    <br />
                    <strong>Complete this first</strong>
                  </div>
                </div>
                <ul className="comparison-list">
                  <li>✓ Clear algorithmic explanation for blocked state</li>
                  <li>✓ Automatic lock propagation downstream</li>
                  <li>✓ DFS cycle detection prevents circular loops</li>
                  <li>✓ Single-click graph inspection &amp; bottleneck discovery</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORE FEATURES GRID */}
      <section id="features" className="landing-section features-section">
        <div className="landing-container">
          <div className="section-header text-center">
            <span className="section-eyebrow">PRODUCT CAPABILITIES</span>
            <h2 className="section-title">Built for Engineering Rigor</h2>
            <p className="section-desc">
              Every tool software teams need to maintain clear dependency
              pipelines and eliminate blocked work.
            </p>
          </div>

          <div className="features-grid">
            {FEATURES.map((feat) => (
              <div key={feat.title} className="feature-card">
                <div className="feature-icon">{feat.icon}</div>
                <h3 className="feature-title">{feat.title}</h3>
                <p className="feature-desc">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DEPENDENCY GRAPH INSPECTION */}
      <section id="graph" className="landing-section graph-section">
        <div className="landing-container">
          <div className="section-header text-center">
            <span className="section-eyebrow">GRAPH VISUALIZATION</span>
            <h2 className="section-title">
              Understand Your Project Before It Becomes a Bottleneck
            </h2>
            <p className="section-desc">
              Click or hover any node in the dependency graph to inspect
              prerequisites, current lock state, and next available actions.
            </p>
          </div>

          <div className="graph-interactive-card">
            <div className="graph-layout">
              <div className="graph-nodes-wrapper">
                <h4
                  style={{
                    fontSize: '13px',
                    textTransform: 'uppercase',
                    color: 'var(--text-dim)',
                    letterSpacing: '0.05em',
                    marginBottom: '16px'
                  }}
                >
                  Project Directed Acyclic Graph (DAG)
                </h4>
                <div id="graphNodesContainer" className="graph-nodes-grid">
                  {GRAPH_NODES.map((node) => {
                    const isDone = node.status === 'Done';
                    const locked = isTaskLocked(node, GRAPH_NODES);
                    const isActive = selectedGraphNodeId === node.id;

                    return (
                      <div
                        key={node.id}
                        data-node-id={node.id}
                        className={`graph-node ${
                          isDone
                            ? 'node-done'
                            : locked
                            ? 'node-locked'
                            : 'node-ready'
                        }${isActive ? ' active' : ''}`}
                        onClick={() => setSelectedGraphNodeId(node.id)}
                      >
                        <div className="graph-node-status">
                          {isDone ? '✓' : locked ? '🔒' : '⚡'}
                        </div>
                        <div className="graph-node-title">{node.title}</div>
                        <div className="graph-node-state">
                          {isDone ? 'Done' : locked ? 'Locked' : 'Ready'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div id="graphNodeDetail" className="graph-inspector-panel">
                <div className="graph-detail-header">
                  <h4
                    style={{
                      fontSize: '16px',
                      fontWeight: 700,
                      color: 'var(--text-main)'
                    }}
                  >
                    {selectedGraphNode.title}
                  </h4>
                  <span
                    className={`badge ${
                      selectedGraphNode.status === 'Done'
                        ? 'badge-done'
                        : selectedGraphLocked
                        ? 'badge-locked'
                        : 'badge-ready'
                    }`}
                  >
                    {selectedGraphNode.status === 'Done'
                      ? '✓ DONE'
                      : selectedGraphLocked
                      ? '🔒 LOCKED'
                      : '⚡ READY'}
                  </span>
                </div>
                <p
                  style={{
                    fontSize: '13px',
                    color: 'var(--text-muted)',
                    margin: '8px 0 12px 0'
                  }}
                >
                  {selectedGraphNode.desc}
                </p>
                <div className="graph-detail-field">
                  <strong>Prerequisites:</strong>{' '}
                  {selectedGraphPrereqs.length > 0
                    ? selectedGraphPrereqs.join(', ')
                    : 'None (Root Node)'}
                </div>
                <div className="graph-detail-field" style={{ marginTop: '6px' }}>
                  <strong>FlowLock Decision:</strong>{' '}
                  {selectedGraphNode.status === 'Done' ? (
                    'Completed. Downstream dependents unblocked.'
                  ) : selectedGraphLocked ? (
                    <span style={{ color: 'var(--status-locked)' }}>
                      Blocked because prerequisites [
                      {selectedGraphPrereqs.join(', ')}] are incomplete.
                    </span>
                  ) : (
                    <span style={{ color: 'var(--status-done)' }}>
                      Ready to move to In Progress or Done.
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MINI KANBAN PREVIEW DEMO */}
      <section className="landing-section mini-kanban-section">
        <div className="landing-container">
          <div className="section-header text-center">
            <span className="section-eyebrow">LIVE WORKFLOW</span>
            <h2 className="section-title">Interactive Kanban Board Preview</h2>
            <p className="section-desc">
              Try clicking locked tasks vs ready tasks to see how FlowLock
              enforces workflow rules.
            </p>
          </div>

          <div className="mini-board-card">
            <div className="mini-board-grid">
              {miniColumns.map((status) => {
                const dotClass =
                  status === 'In Progress'
                    ? 'in-progress'
                    : status.toLowerCase();
                const colTasks = KANBAN_PREVIEW_TASKS.filter(
                  (t) => t.status === status
                );

                return (
                  <div key={status} className="mini-column">
                    <div className="mini-column-header">
                      <span className={`column-dot ${dotClass}`} />
                      <span>{status}</span>
                    </div>
                    <div className="mini-task-list">
                      {colTasks.map((task) => (
                        <div
                          key={task.id}
                          className={`mini-task-card${
                            task.locked ? ' card-locked' : ''
                          }${shakingMiniId === task.id ? ' shake' : ''}`}
                          onClick={() => handleMiniCardClick(task)}
                        >
                          <div className="mini-card-header">
                            <span
                              className={`mini-card-priority priority-${task.priority.toLowerCase()}`}
                            >
                              {task.priority}
                            </span>
                            <span
                              className={`badge ${
                                task.status === 'Done'
                                  ? 'badge-done'
                                  : task.locked
                                  ? 'badge-locked'
                                  : 'badge-ready'
                              }`}
                            >
                              {task.status === 'Done'
                                ? '✓ DONE'
                                : task.locked
                                ? '🔒 LOCKED'
                                : '⚡ READY'}
                            </span>
                          </div>
                          <div className="mini-card-title">{task.title}</div>
                          {task.locked && (
                            <div className="mini-card-lock-reason">
                              Blocked by: {task.blocking}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SMART PROJECT INSIGHTS */}
      <section className="landing-section insights-section">
        <div className="landing-container">
          <div className="section-header text-center">
            <span className="section-eyebrow">METRICS &amp; HEALTH</span>
            <h2 className="section-title">Smart Project Insights</h2>
            <p className="section-desc">
              Real-time status overview giving lead engineers immediate visibility
              into project health.
            </p>
          </div>

          <div className="insights-grid">
            <div className="insight-card">
              <span className="insight-number">10</span>
              <span className="insight-label">Total Tasks</span>
            </div>
            <div className="insight-card">
              <span className="insight-number text-done">4</span>
              <span className="insight-label">Completed</span>
            </div>
            <div className="insight-card">
              <span className="insight-number text-in-progress">1</span>
              <span className="insight-label">In Progress</span>
            </div>
            <div className="insight-card">
              <span className="insight-number text-locked">4</span>
              <span className="insight-label">Blocked</span>
            </div>
            <div className="insight-card">
              <span className="insight-number text-accent">40%</span>
              <span className="insight-label">Completion Rate</span>
            </div>
            <div className="insight-card">
              <span className="insight-number">9</span>
              <span className="insight-label">Dependencies</span>
            </div>
          </div>

          <div className="insights-health-bar-container">
            <div className="health-bar-label">
              <span>Workspace Task Distribution</span>
              <span>4 Done · 1 In Progress · 4 Blocked · 1 Backlog</span>
            </div>
            <div className="health-progress-track">
              <div
                className="progress-segment done"
                style={{ width: '40%' }}
                title="Done: 40%"
              />
              <div
                className="progress-segment in-progress"
                style={{ width: '10%' }}
                title="In Progress: 10%"
              />
              <div
                className="progress-segment locked"
                style={{ width: '40%' }}
                title="Blocked: 40%"
              />
              <div
                className="progress-segment backlog"
                style={{ width: '10%' }}
                title="Backlog: 10%"
              />
            </div>
          </div>
        </div>
      </section>

      {/* HOW FLOWLOCK WORKS */}
      <section id="how-it-works" className="landing-section how-section">
        <div className="landing-container">
          <div className="section-header text-center">
            <span className="section-eyebrow">FOUR SIMPLE STEPS</span>
            <h2 className="section-title">How FlowLock Works</h2>
            <p className="section-desc">
              From initial requirement definition to production release without
              starting blocked work.
            </p>
          </div>

          <div className="steps-grid">
            <div className="step-card">
              <div className="step-number">01</div>
              <h3 className="step-title">Create Tasks</h3>
              <p className="step-desc">
                Define tasks with technical scope, priority level, assignee, and
                target due date.
              </p>
            </div>
            <div className="step-card">
              <div className="step-number">02</div>
              <h3 className="step-title">Connect Dependencies</h3>
              <p className="step-desc">
                Select prerequisite tasks required before a task can safely begin
                execution.
              </p>
            </div>
            <div className="step-card">
              <div className="step-number">03</div>
              <h3 className="step-title">FlowLock Detects Constraints</h3>
              <p className="step-desc">
                The algorithmic engine computes lock states and screens for
                circular dependency loops.
              </p>
            </div>
            <div className="step-card">
              <div className="step-number">04</div>
              <h3 className="step-title">Move Work Forward</h3>
              <p className="step-desc">
                Drag unblocked tasks into In Progress and Done. Upstream
                completion unlocks downstream work automatically.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="landing-section final-cta-section">
        <div className="landing-container text-center">
          <div className="final-cta-card">
            <h2 className="final-cta-title">
              Know what is blocking your project.
            </h2>
            <p className="final-cta-subtitle">
              Create tasks, connect dependencies, and move the work that is
              actually ready.
            </p>
            <div className="final-cta-actions">
              <Link to="/signup" className="btn btn-primary btn-large">
                Open FlowLock Workspace ➔
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="landing-footer">
        <div className="landing-container footer-content">
          <div className="footer-brand">
            <div className="landing-logo">
              <span className="landing-logo-icon">🔒</span>
              <span className="landing-logo-text">FlowLock</span>
            </div>
            <p className="footer-tagline">
              Dependencies decide what moves next. Designed for software
              engineering teams.
            </p>
          </div>

          <div className="footer-links-group">
            <div className="footer-col">
              <h4>Product</h4>
              <a href="#product">Workspace</a>
              <a href="#demo">Interactive Demo</a>
              <a href="#graph">Graph Engine</a>
            </div>
            <div className="footer-col">
              <h4>Features</h4>
              <a href="#features">Dependency Engine</a>
              <a href="#features">Cycle Detection</a>
              <a href="#features">Import &amp; Export</a>
            </div>
            <div className="footer-col">
              <h4>Account</h4>
              <Link to="/login">Sign In</Link>
              <Link to="/signup">Get Started</Link>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="landing-container footer-bottom-inner">
            <span>© 2026 FlowLock Task Workspace. All rights reserved.</span>
            <span>Personal Dependency-Aware Project Management System</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
