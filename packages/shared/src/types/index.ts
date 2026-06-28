import {
  AuthProvider,
  CollaboratorRole,
  ConditionOperator,
  VariableType,
  ExportFormat,
  ExportJobStatus,
  NotificationType,
  CollaborationEventType,
} from '../constants';

export interface User {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  authProvider: AuthProvider;
  authProviderId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  ownerId: string;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectCollaborator {
  projectId: string;
  userId: string;
  role: CollaboratorRole;
  joinedAt: string;
}

export interface Scene {
  id: string;
  projectId: string;
  title: string;
  content: any;
  positionX: number;
  positionY: number;
  isStart: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Branch {
  id: string;
  sceneId: string;
  targetSceneId: string;
  label?: string;
  priority: number;
  createdAt: string;
}

export interface Condition {
  id: string;
  branchId?: string;
  sceneId?: string;
  variableName: string;
  operator: ConditionOperator;
  value: any;
  createdAt: string;
}

export interface Variable {
  id: string;
  projectId: string;
  name: string;
  type: VariableType;
  defaultValue: any;
  createdAt: string;
}

export interface MediaAsset {
  id: string;
  projectId: string;
  uploadedBy: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  s3Key: string;
  url: string;
  createdAt: string;
}

export interface Version {
  id: string;
  projectId: string;
  snapshot: any;
  message: string;
  createdBy: string;
  createdAt: string;
}

export interface Comment {
  id: string;
  projectId: string;
  sceneId?: string;
  authorId: string;
  body: string;
  createdAt: string;
}

export interface AuthPayload {
  token: string;
  refreshToken: string;
  user: User;
}

export type ExportFormatType = ExportFormat;

export interface ExportJob {
  id: string;
  projectId: string;
  format: ExportFormat;
  status: ExportJobStatus;
  downloadUrl?: string;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Plugin {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  entryPoint: string;
  permissions: string[];
  isEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: any;
  read: boolean;
  createdAt: string;
}

export interface CollaborationEvent {
  type: CollaborationEventType;
  userId: string;
  projectId: string;
  data: any;
  timestamp: number;
}

export interface StoryJSON {
  version: string;
  metadata: any;
  scenes: Scene[];
  branches: Branch[];
  conditions: Condition[];
  variables: Variable[];
  startSceneId: string;
}

export interface GraphQLContext {
  user?: User;
  req: any;
  res: any;
}
