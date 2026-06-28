import { create } from 'zustand';

export interface ConnectedUser {
  id: string;
  name: string;
  avatarUrl?: string;
  color: string;
}

interface CursorPosition {
  x: number;
  y: number;
}

interface CollaborationState {
  connectedUsers: ConnectedUser[];
  cursors: Record<string, CursorPosition>;
  activeUsers: string[];
  lastUpdate: Record<string, unknown> | null;
  setConnectedUsers: (users: ConnectedUser[]) => void;
  addConnectedUser: (user: ConnectedUser) => void;
  removeConnectedUser: (userId: string) => void;
  clearConnectedUsers: () => void;
  updateCursor: (userId: string, position: CursorPosition) => void;
  addActiveUser: (userId: string, data?: unknown) => void;
  removeActiveUser: (userId: string) => void;
  setLastUpdate: (data: Record<string, unknown>) => void;
}

const USER_COLORS = [
  '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6',
  '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1',
];

let colorIndex = 0;

function nextColor(): string {
  const color = USER_COLORS[colorIndex % USER_COLORS.length];
  colorIndex++;
  return color;
}

export const useCollaborationStore = create<CollaborationState>()((set) => ({
  connectedUsers: [],
  cursors: {},
  activeUsers: [],
  lastUpdate: null,

  setConnectedUsers: (users) => set({ connectedUsers: users }),

  addConnectedUser: (user) =>
    set((s) => {
      if (s.connectedUsers.find((u) => u.id === user.id)) return s;
      return { connectedUsers: [...s.connectedUsers, { ...user, color: nextColor() }] };
    }),

  removeConnectedUser: (userId) =>
    set((s) => ({
      connectedUsers: s.connectedUsers.filter((u) => u.id !== userId),
      cursors: Object.fromEntries(Object.entries(s.cursors).filter(([k]) => k !== userId)),
    })),

  clearConnectedUsers: () => set({ connectedUsers: [], cursors: {} }),

  updateCursor: (userId, position) =>
    set((s) => ({
      cursors: { ...s.cursors, [userId]: position },
    })),

  addActiveUser: (userId) =>
    set((s) => ({
      activeUsers: s.activeUsers.includes(userId) ? s.activeUsers : [...s.activeUsers, userId],
    })),

  removeActiveUser: (userId) =>
    set((s) => ({
      activeUsers: s.activeUsers.filter((id) => id !== userId),
    })),

  setLastUpdate: (data) => set({ lastUpdate: data }),
}));
