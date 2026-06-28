import { create } from 'zustand';
import { generateId } from '../lib/utils';

export interface Scene {
  id: string;
  projectId: string;
  title: string;
  content: string;
  isStart: boolean;
  position: { x: number; y: number };
  media?: { type: 'image' | 'audio' | 'video'; url: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface Branch {
  id: string;
  projectId: string;
  sourceSceneId: string;
  targetSceneId: string;
  label: string;
  condition?: BranchCondition;
  order: number;
}

export interface BranchCondition {
  variable: string;
  operator: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'contains' | 'not_contains';
  value: string | number | boolean;
}

export interface Variable {
  id: string;
  projectId: string;
  name: string;
  type: 'string' | 'number' | 'boolean';
  defaultValue: string | number | boolean;
}

interface ProjectState {
  project: Record<string, unknown> | null;
  scenes: Scene[];
  branches: Branch[];
  conditions: BranchCondition[];
  variables: Variable[];
  selectedSceneId: string | null;
  setProject: (project: Record<string, unknown>) => void;
  setScenes: (scenes: Scene[]) => void;
  setBranches: (branches: Branch[]) => void;
  setVariables: (variables: Variable[]) => void;
  addScene: (scene?: Partial<Scene>) => Scene;
  updateScene: (id: string, data: Partial<Scene>) => void;
  removeScene: (id: string) => void;
  addBranch: (branch: Partial<Branch>) => Branch;
  updateBranch: (id: string, data: Partial<Branch>) => void;
  removeBranch: (id: string) => void;
  addVariable: (variable: Partial<Variable>) => Variable;
  updateVariable: (id: string, data: Partial<Variable>) => void;
  removeVariable: (id: string) => void;
  selectScene: (id: string | null) => void;
  reset: () => void;
}

const now = () => new Date().toISOString();

export const useProjectStore = create<ProjectState>()((set, get) => ({
  project: null,
  scenes: [],
  branches: [],
  conditions: [],
  variables: [],
  selectedSceneId: null,

  setProject: (project) => set({ project }),

  setScenes: (scenes) => set({ scenes }),

  setBranches: (branches) => set({ branches }),

  setVariables: (variables) => set({ variables }),

  addScene: (scene) => {
    const newScene: Scene = {
      id: generateId(),
      projectId: scene?.projectId ?? '',
      title: scene?.title ?? 'New Scene',
      content: scene?.content ?? '',
      isStart: scene?.isStart ?? false,
      position: scene?.position ?? { x: 250, y: 250 },
      createdAt: now(),
      updatedAt: now(),
    };
    set((s) => ({ scenes: [...s.scenes, newScene] }));
    return newScene;
  },

  updateScene: (id, data) =>
    set((s) => ({
      scenes: s.scenes.map((sc) => (sc.id === id ? { ...sc, ...data, updatedAt: now() } : sc)),
    })),

  removeScene: (id) =>
    set((s) => ({
      scenes: s.scenes.filter((sc) => sc.id !== id),
      branches: s.branches.filter((b) => b.sourceSceneId !== id && b.targetSceneId !== id),
    })),

  addBranch: (branch) => {
    const newBranch: Branch = {
      id: generateId(),
      projectId: branch.projectId ?? '',
      sourceSceneId: branch.sourceSceneId ?? '',
      targetSceneId: branch.targetSceneId ?? '',
      label: branch.label ?? 'Continue',
      order: branch.order ?? 0,
    };
    set((s) => ({ branches: [...s.branches, newBranch] }));
    return newBranch;
  },

  updateBranch: (id, data) =>
    set((s) => ({
      branches: s.branches.map((b) => (b.id === id ? { ...b, ...data } : b)),
    })),

  removeBranch: (id) =>
    set((s) => ({
      branches: s.branches.filter((b) => b.id !== id),
    })),

  addVariable: (variable) => {
    const newVar: Variable = {
      id: generateId(),
      projectId: variable.projectId ?? '',
      name: variable.name ?? 'new_variable',
      type: variable.type ?? 'string',
      defaultValue: variable.defaultValue ?? '',
    };
    set((s) => ({ variables: [...s.variables, newVar] }));
    return newVar;
  },

  updateVariable: (id, data) =>
    set((s) => ({
      variables: s.variables.map((v) => (v.id === id ? { ...v, ...data } : v)),
    })),

  removeVariable: (id) =>
    set((s) => ({
      variables: s.variables.filter((v) => v.id !== id),
    })),

  selectScene: (id) => set({ selectedSceneId: id }),

  reset: () =>
    set({
      project: null,
      scenes: [],
      branches: [],
      conditions: [],
      variables: [],
      selectedSceneId: null,
    }),
}));
