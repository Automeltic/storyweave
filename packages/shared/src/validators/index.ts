import { z } from 'zod';
import { ExportFormat, ConditionOperator, VariableType } from '../constants';

export const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  displayName: z.string().min(2).max(100),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export const createProjectSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().optional(),
});

export const updateProjectSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  isPublic: z.boolean().optional(),
});

export const createSceneSchema = z.object({
  projectId: z.string().uuid(),
  title: z.string().min(1).max(255),
  positionX: z.number().optional(),
  positionY: z.number().optional(),
});

export const updateSceneSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  content: z.any().optional(),
  positionX: z.number().optional(),
  positionY: z.number().optional(),
  isStart: z.boolean().optional(),
});

export const createBranchSchema = z.object({
  sceneId: z.string().uuid(),
  targetSceneId: z.string().uuid(),
  label: z.string().optional(),
  priority: z.number().optional(),
});

export const updateBranchSchema = z.object({
  label: z.string().optional(),
  priority: z.number().optional(),
});

export const createConditionSchema = z.object({
  branchId: z.string().uuid().optional(),
  sceneId: z.string().uuid().optional(),
  variableName: z.string().min(1),
  operator: z.nativeEnum(ConditionOperator),
  value: z.any(),
});

export const updateConditionSchema = z.object({
  variableName: z.string().min(1).optional(),
  operator: z.nativeEnum(ConditionOperator).optional(),
  value: z.any().optional(),
});

export const createVariableSchema = z.object({
  projectId: z.string().uuid(),
  name: z.string().min(1),
  type: z.nativeEnum(VariableType),
  defaultValue: z.any().optional(),
});

export const createVersionSchema = z.object({
  projectId: z.string().uuid(),
  message: z.string().min(1).max(500),
});

export const createCommentSchema = z.object({
  projectId: z.string().uuid(),
  sceneId: z.string().uuid().optional(),
  body: z.string().min(1).max(10000),
});

export const exportProjectSchema = z.object({
  projectId: z.string().uuid(),
  format: z.nativeEnum(ExportFormat),
});

export const paginationSchema = z.object({
  page: z.number().int().min(1).optional(),
  limit: z.number().int().min(1).max(100).optional(),
});
