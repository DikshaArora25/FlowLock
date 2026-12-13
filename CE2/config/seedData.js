import Task from '../models/Task.js';
import Activity from '../models/Activity.js';
import { recalculateLocks } from '../services/dependencyEngine.js';

export const INITIAL_DEMO_TASKS = [
  {
    id: 'task-1',
    title: 'Project Requirements & Planning',
    description: 'Define the technical scope, system architecture, and data schema for the workspace platform.',
    status: 'Done',
    priority: 'High',
    assignee: 'Diksha',
    dueDate: '2026-08-10',
    dependsOn: [],
    locked: false,
    createdAt: '2026-08-01T10:00:00.000Z',
    updatedAt: '2026-08-05T14:00:00.000Z'
  },
  {
    id: 'task-2',
    title: 'Database Schema Design',
    description: 'Structure the data model for tasks, dependency relations, and status state machines.',
    status: 'Done',
    priority: 'High',
    assignee: 'Diksha',
    dueDate: '2026-08-12',
    dependsOn: ['task-1'],
    locked: false,
    createdAt: '2026-08-02T10:00:00.000Z',
    updatedAt: '2026-08-08T16:00:00.000Z'
  },
  {
    id: 'task-3',
    title: 'User Authentication Service',
    description: 'Design and implement the session management system with route protection guards.',
    status: 'Done',
    priority: 'Medium',
    assignee: 'Diksha',
    dueDate: '2026-08-14',
    dependsOn: ['task-2'],
    locked: false,
    createdAt: '2026-08-03T10:00:00.000Z',
    updatedAt: '2026-08-10T12:00:00.000Z'
  },
  {
    id: 'task-4',
    title: 'Core API & Business Logic',
    description: 'Build the core business logic modules for task management and state validation.',
    status: 'Done',
    priority: 'High',
    assignee: 'Diksha',
    dueDate: '2026-08-15',
    dependsOn: ['task-2'],
    locked: false,
    createdAt: '2026-08-04T10:00:00.000Z',
    updatedAt: '2026-08-12T11:00:00.000Z'
  },
  {
    id: 'task-5',
    title: 'Dependency Graph Engine',
    description: 'Implement DFS cycle detection and topological lock propagation algorithms.',
    status: 'In Progress',
    priority: 'High',
    assignee: 'Diksha',
    dueDate: '2026-08-17',
    dependsOn: ['task-4'],
    locked: false,
    createdAt: '2026-08-05T10:00:00.000Z',
    updatedAt: '2026-08-14T09:00:00.000Z'
  },
  {
    id: 'task-6',
    title: 'Authentication Integration',
    description: 'Wire auth service into the main application flow with session persistence.',
    status: 'Todo',
    priority: 'High',
    assignee: 'Diksha',
    dueDate: '2026-08-18',
    dependsOn: ['task-3'],
    locked: false,
    createdAt: '2026-08-06T10:00:00.000Z',
    updatedAt: '2026-08-15T15:00:00.000Z'
  },
  {
    id: 'task-7',
    title: 'Kanban Dashboard UI',
    description: 'Build the drag-and-drop Kanban board with status columns, task cards, and lock indicators.',
    status: 'Todo',
    priority: 'High',
    assignee: 'Diksha',
    dueDate: '2026-08-20',
    dependsOn: ['task-5', 'task-6'],
    locked: true,
    createdAt: '2026-08-07T10:00:00.000Z',
    updatedAt: '2026-08-15T15:00:00.000Z'
  },
  {
    id: 'task-8',
    title: 'End-to-End Integration Testing',
    description: 'Verify cycle detection, lock propagation, drag-and-drop, and storage across all edge cases.',
    status: 'Todo',
    priority: 'Medium',
    assignee: 'Diksha',
    dueDate: '2026-08-22',
    dependsOn: ['task-7'],
    locked: true,
    createdAt: '2026-08-08T10:00:00.000Z',
    updatedAt: '2026-08-15T15:00:00.000Z'
  },
  {
    id: 'task-9',
    title: 'Production Deployment',
    description: 'Configure production hosting, environment setup, and static build delivery pipeline.',
    status: 'Backlog',
    priority: 'High',
    assignee: 'Diksha',
    dueDate: '2026-08-25',
    dependsOn: ['task-8'],
    locked: true,
    createdAt: '2026-08-09T10:00:00.000Z',
    updatedAt: '2026-08-15T15:00:00.000Z'
  },
  {
    id: 'task-10',
    title: 'Documentation & README',
    description: 'Write comprehensive documentation covering architecture, setup, and technical decisions.',
    status: 'Backlog',
    priority: 'Low',
    assignee: 'Diksha',
    dueDate: '2026-08-28',
    dependsOn: ['task-9'],
    locked: true,
    createdAt: '2026-08-10T10:00:00.000Z',
    updatedAt: '2026-08-15T15:00:00.000Z'
  }
];

export const seedDemoTasksForUser = async (userId, activityMessage = 'Workspace initialized with demo project in MongoDB') => {
  const lockedDemoTasks = recalculateLocks(INITIAL_DEMO_TASKS).map(task => ({
    ...task,
    userId
  }));
  await Task.insertMany(lockedDemoTasks);

  if (activityMessage) {
    const activityId = `act-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 7)}`;
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    await Activity.create({
      userId,
      id: activityId,
      text: activityMessage,
      type: 'system',
      timestamp
    });
  }

  return lockedDemoTasks;
};
