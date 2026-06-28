export enum AuthProvider {
  LOCAL = 'local',
  GOOGLE = 'google',
  GITHUB = 'github',
}

export enum CollaboratorRole {
  OWNER = 'owner',
  EDITOR = 'editor',
  VIEWER = 'viewer',
}

export enum ConditionOperator {
  EQ = 'eq',
  NEQ = 'neq',
  GT = 'gt',
  GTE = 'gte',
  LT = 'lt',
  LTE = 'lte',
  IN = 'in',
  CONTAINS = 'contains',
}

export enum VariableType {
  NUMBER = 'number',
  STRING = 'string',
  BOOLEAN = 'boolean',
  LIST = 'list',
}

export enum ExportFormat {
  EPUB = 'epub',
  TWINE = 'twine',
  INK = 'ink',
  HTML = 'html',
  JSON = 'json',
}

export enum ExportJobStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export enum NotificationType {
  INVITE = 'invite',
  COMMENT = 'comment',
  EXPORT_READY = 'export_ready',
  COLLABORATOR_JOINED = 'collaborator_joined',
  PROJECT_UPDATED = 'project_updated',
}

export enum CollaborationEventType {
  SCENE_UPDATE = 'scene-update',
  CURSOR_MOVE = 'cursor-move',
  USER_JOIN = 'user-join',
  USER_LEAVE = 'user-leave',
  BRANCH_UPDATE = 'branch-update',
  CONDITION_UPDATE = 'condition-update',
}

export const STORY_JSON_VERSION = '1.0.0';

export const MAX_SCENE_TITLE_LENGTH = 255;
export const MAX_PROJECT_TITLE_LENGTH = 255;
export const MAX_COMMENT_BODY_LENGTH = 10000;
export const PAGINATION_DEFAULT_LIMIT = 20;
export const PAGINATION_MAX_LIMIT = 100;
