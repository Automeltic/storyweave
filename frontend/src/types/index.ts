export interface Project {
  id: string;
  title: string;
  description: string;
  visibility: 'private' | 'public' | 'unlisted';
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Scene {
  id: string;
  projectId: string;
  title: string;
  content: string;
  isStart: boolean;
  position: { x: number; y: number };
  media?: MediaEmbed[];
  createdAt: string;
  updatedAt: string;
}

export interface MediaEmbed {
  type: 'image' | 'audio' | 'video';
  url: string;
  alt?: string;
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
  operator: ComparisonOperator;
  value: string | number | boolean;
}

export type ComparisonOperator =
  | 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'contains' | 'not_contains';

export interface Variable {
  id: string;
  projectId: string;
  name: string;
  type: 'string' | 'number' | 'boolean';
  defaultValue: string | number | boolean;
}

export interface Collaborator {
  id: string;
  userId: string;
  projectId: string;
  role: 'owner' | 'editor' | 'viewer';
  user: { id: string; name: string; email: string; avatarUrl?: string };
}

export interface Version {
  id: string;
  projectId: string;
  version: number;
  label: string;
  snapshot: Record<string, unknown>;
  createdBy: string;
  createdAt: string;
}

export interface ExportFormat {
  id: string;
  label: string;
  description: string;
}

export const EXPORT_FORMATS: ExportFormat[] = [
  { id: 'epub', label: 'EPUB', description: 'Standard ebook format' },
  { id: 'twine', label: 'Twine', description: 'Twine HTML format' },
  { id: 'ink', label: 'Ink', description: 'Inklewriter format' },
  { id: 'html', label: 'HTML', description: 'Standalone web page' },
  { id: 'json', label: 'JSON', description: 'Raw project data' },
];

export interface Plugin {
  id: string;
  name: string;
  description: string;
  version: string;
  author: string;
  enabled: boolean;
  installed: boolean;
}

export interface AnalyticsData {
  totalReads: number;
  completionRate: number;
  popularBranches: { branchId: string; label: string; count: number }[];
  averageSessionDuration: number;
  readsOverTime: { date: string; count: number }[];
}
