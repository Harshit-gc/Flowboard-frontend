export const PRIORITY = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
};

export const STATUS = {
  TO_DO: 'TO_DO',
  IN_PROGRESS: 'IN_PROGRESS',
  IN_REVIEW: 'IN_REVIEW',
  DONE: 'DONE',
};

export const ROLE = {
  MEMBER: 'MEMBER',
  BOARD_OWNER: 'BOARD_OWNER',
  PLATFORM_ADMIN: 'PLATFORM_ADMIN',
};

export const NOTIFICATION_TYPE = {
  ASSIGNMENT: 'ASSIGNMENT',
  MENTION: 'MENTION',
  DUE_DATE: 'DUE_DATE',
  COMMENT: 'COMMENT',
  MOVE: 'MOVE',
};

export const TYPE_META = {
  ASSIGNMENT: { emoji: '👤', label: 'Assignment', color: '#6366f1', bg: '#eef2ff', border: '#c7d2fe' },
  MENTION:    { emoji: '📣', label: 'Mention',    color: '#0ea5e9', bg: '#f0f9ff', border: '#bae6fd' },
  DUE_DATE:   { emoji: '🗓', label: 'Due Date',   color: '#ca8a04', bg: '#fefce8', border: '#fde68a' },
  COMMENT:    { emoji: '💬', label: 'Comment',    color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0' },
  MOVE:       { emoji: '↗️', label: 'Move',       color: '#ea580c', bg: '#fff7ed', border: '#fed7aa' },
};

export const VISIBILITY = {
  PUBLIC: 'PUBLIC',
  PRIVATE: 'PRIVATE',
};

export const GATEWAY_URL = 'http://localhost:8080';

export const PRIORITY_COLORS = {
  LOW:      { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
  MEDIUM:   { bg: '#fefce8', color: '#ca8a04', border: '#fde68a' },
  HIGH:     { bg: '#fff7ed', color: '#ea580c', border: '#fed7aa' },
  CRITICAL: { bg: '#fef2f2', color: '#dc2626', border: '#fecaca' },
};

export const STATUS_COLORS = {
  TO_DO:       { bg: '#f3f4f6', color: '#6b7280', border: '#e5e7eb' },
  IN_PROGRESS: { bg: '#eef2ff', color: '#6366f1', border: '#c7d2fe' },
  IN_REVIEW:   { bg: '#fef9c3', color: '#ca8a04', border: '#fde68a' },
  DONE:        { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
};

export const SECURITY_QUESTIONS = [
  "What was the name of your first pet?",
  "What is your mother's name?",
  "What was the name of your first school?",
  "What is the name of the city where you were born?",
  "What was your childhood nickname?",
];