import { Request, Response } from 'express';
import { query } from '../models/database';
import { buildStoryJSON, StoryJSON } from '../services/jsonGenerator';
import { evaluateAllBranches, evaluateSceneEntryConditions, Condition, Branch, Scene } from '../services/conditionEvaluator';
import { validateStoryJSON, ValidationError } from '../services/validator';
import { getInitialVariables, VariableState, VariableDefinition } from '../services/variableManager';

export async function generateJSON(req: Request, res: Response): Promise<void> {
  try {
    const { projectId } = req.body;

    if (!projectId) {
      res.status(400).json({ error: 'projectId is required' });
      return;
    }

    const projectResult = await query(
      'SELECT id, title, description FROM projects WHERE id = $1',
      [projectId]
    );

    if (projectResult.rows.length === 0) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    const project = projectResult.rows[0];

    const scenesResult = await query(
      'SELECT id, project_id, title, content, is_start, position_x, position_y FROM scenes WHERE project_id = $1',
      [projectId]
    );

    const branchesResult = await query(
      'SELECT id, project_id, scene_id, target_scene_id, label, priority FROM branches WHERE project_id = $1',
      [projectId]
    );

    const conditionsResult = await query(
      'SELECT id, project_id, branch_id, scene_id, variable_name, operator, value FROM conditions WHERE project_id = $1',
      [projectId]
    );

    const variablesResult = await query(
      'SELECT id, project_id, name, type, default_value FROM variables WHERE project_id = $1',
      [projectId]
    );

    const storyJSON = buildStoryJSON(
      projectId,
      scenesResult.rows,
      branchesResult.rows,
      conditionsResult.rows,
      variablesResult.rows,
      project.title,
      project.description
    );

    res.json(storyJSON);
  } catch (err) {
    console.error('Error generating JSON:', err);
    res.status(500).json({ error: 'Failed to generate story JSON' });
  }
}

export async function evaluate(req: Request, res: Response): Promise<void> {
  try {
    const { projectId, currentSceneId, variables } = req.body;

    if (!projectId || !currentSceneId) {
      res.status(400).json({ error: 'projectId and currentSceneId are required' });
      return;
    }

    const scenesResult = await query<Scene>(
      'SELECT id, project_id, title, content, is_start, position_x, position_y FROM scenes WHERE project_id = $1',
      [projectId]
    );

    const branchesResult = await query<Branch>(
      'SELECT id, project_id, scene_id, target_scene_id, label, priority FROM branches WHERE project_id = $1',
      [projectId]
    );

    const conditionsResult = await query<Condition>(
      'SELECT id, project_id, branch_id, scene_id, variable_name, operator, value FROM conditions WHERE project_id = $1',
      [projectId]
    );

    const variablesResult = await query<VariableDefinition>(
      'SELECT id, project_id, name, type, default_value FROM variables WHERE project_id = $1',
      [projectId]
    );

    const currentScene = scenesResult.rows.find((s) => s.id === currentSceneId);
    if (!currentScene) {
      res.status(404).json({ error: `Scene "${currentSceneId}" not found in project` });
      return;
    }

    const initialVariables = getInitialVariables(variablesResult.rows);
    const mergedVariables: VariableState = { ...initialVariables, ...(variables || {}) };

    const entryValid = evaluateSceneEntryConditions(
      currentScene,
      conditionsResult.rows,
      mergedVariables
    );

    if (!entryValid) {
      res.json({
        canEnter: false,
        reason: 'Scene entry conditions not met',
        nextSceneId: null,
      });
      return;
    }

    const matchingBranch = evaluateAllBranches(
      currentScene,
      branchesResult.rows,
      conditionsResult.rows,
      mergedVariables
    );

    if (!matchingBranch) {
      res.json({
        canEnter: true,
        nextSceneId: null,
        reason: 'No matching branch found',
      });
      return;
    }

    res.json({
      canEnter: true,
      nextSceneId: matchingBranch.target_scene_id,
      branchId: matchingBranch.id,
      branchLabel: matchingBranch.label,
    });
  } catch (err) {
    console.error('Error evaluating:', err);
    res.status(500).json({ error: 'Failed to evaluate story state' });
  }
}

export async function validate(req: Request, res: Response): Promise<void> {
  try {
    const { storyJSON } = req.body;

    if (!storyJSON) {
      res.status(400).json({ error: 'storyJSON is required' });
      return;
    }

    const errors: ValidationError[] = validateStoryJSON(storyJSON as StoryJSON);

    res.json({
      valid: errors.length === 0,
      errors,
    });
  } catch (err) {
    console.error('Error validating:', err);
    res.status(500).json({ error: 'Failed to validate story JSON' });
  }
}

export async function preview(req: Request, res: Response): Promise<void> {
  try {
    const { projectId } = req.params;

    if (!projectId) {
      res.status(400).json({ error: 'projectId is required' });
      return;
    }

    const projectResult = await query(
      'SELECT id, title, description FROM projects WHERE id = $1',
      [projectId]
    );

    if (projectResult.rows.length === 0) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    const project = projectResult.rows[0];

    const scenesResult = await query(
      'SELECT id, project_id, title, content, is_start, position_x, position_y FROM scenes WHERE project_id = $1',
      [projectId]
    );

    const branchesResult = await query(
      'SELECT id, project_id, scene_id, target_scene_id, label, priority FROM branches WHERE project_id = $1',
      [projectId]
    );

    const conditionsResult = await query(
      'SELECT id, project_id, branch_id, scene_id, variable_name, operator, value FROM conditions WHERE project_id = $1',
      [projectId]
    );

    const variablesResult = await query(
      'SELECT id, project_id, name, type, default_value FROM variables WHERE project_id = $1',
      [projectId]
    );

    const storyJSON = buildStoryJSON(
      projectId,
      scenesResult.rows,
      branchesResult.rows,
      conditionsResult.rows,
      variablesResult.rows,
      project.title,
      project.description
    );

    res.json(storyJSON);
  } catch (err) {
    console.error('Error generating preview:', err);
    res.status(500).json({ error: 'Failed to generate preview' });
  }
}
