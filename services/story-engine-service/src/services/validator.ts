export interface ValidationError {
  path: string;
  message: string;
}

export interface StoryJSONScene {
  id: string;
  title: string;
  content: string;
  is_start: boolean;
  position_x: number;
  position_y: number;
}

export interface StoryJSONBranch {
  id: string;
  scene_id: string;
  target_scene_id: string;
  label: string;
  priority: number;
  conditions: StoryJSONCondition[];
}

export interface StoryJSONCondition {
  id: string;
  variable_name: string;
  operator: string;
  value: string;
}

export interface StoryJSONVariable {
  id: string;
  name: string;
  type: string;
  default_value: string;
}

export interface StoryJSON {
  version: string;
  metadata: {
    title: string;
    description: string;
    generatedAt: string;
  };
  scenes: StoryJSONScene[];
  branches: StoryJSONBranch[];
  conditions: StoryJSONCondition[];
  variables: StoryJSONVariable[];
  startSceneId: string;
}

export function validateStoryJSON(storyJSON: StoryJSON): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!storyJSON.version) {
    errors.push({ path: 'version', message: 'Version is required' });
  }

  if (!storyJSON.metadata) {
    errors.push({ path: 'metadata', message: 'Metadata is required' });
  }

  if (!storyJSON.scenes || !Array.isArray(storyJSON.scenes)) {
    errors.push({ path: 'scenes', message: 'Scenes must be an array' });
    return errors;
  }

  if (storyJSON.scenes.length === 0) {
    errors.push({ path: 'scenes', message: 'At least one scene is required' });
    return errors;
  }

  const sceneIds = new Set<string>();
  const startScenes: string[] = [];

  for (let i = 0; i < storyJSON.scenes.length; i++) {
    const scene = storyJSON.scenes[i];

    if (!scene.id) {
      errors.push({ path: `scenes[${i}].id`, message: 'Scene ID is required' });
      continue;
    }

    if (sceneIds.has(scene.id)) {
      errors.push({ path: `scenes[${i}].id`, message: `Duplicate scene ID: ${scene.id}` });
    }
    sceneIds.add(scene.id);

    if (scene.is_start) {
      startScenes.push(scene.id);
    }

    if (!scene.title) {
      errors.push({ path: `scenes[${i}].title`, message: `Scene "${scene.id}" is missing a title` });
    }
  }

  if (startScenes.length === 0) {
    errors.push({ path: 'scenes', message: 'No start scene found. Exactly one scene must have is_start: true' });
  } else if (startScenes.length > 1) {
    errors.push({ path: 'scenes', message: `Multiple start scenes found: ${startScenes.join(', ')}. Exactly one scene must have is_start: true` });
  }

  if (storyJSON.startSceneId && !sceneIds.has(storyJSON.startSceneId)) {
    errors.push({ path: 'startSceneId', message: `startSceneId "${storyJSON.startSceneId}" does not reference a valid scene` });
  }

  if (storyJSON.branches && Array.isArray(storyJSON.branches)) {
    for (let i = 0; i < storyJSON.branches.length; i++) {
      const branch = storyJSON.branches[i];

      if (!branch.id) {
        errors.push({ path: `branches[${i}].id`, message: 'Branch ID is required' });
      }

      if (!branch.scene_id) {
        errors.push({ path: `branches[${i}].scene_id`, message: `Branch "${branch.id}" is missing scene_id` });
      } else if (!sceneIds.has(branch.scene_id)) {
        errors.push({
          path: `branches[${i}].scene_id`,
          message: `Branch "${branch.id}" references scene "${branch.scene_id}" which does not exist`,
        });
      }

      if (!branch.target_scene_id) {
        errors.push({
          path: `branches[${i}].target_scene_id`,
          message: `Branch "${branch.id}" is missing target_scene_id`,
        });
      } else if (!sceneIds.has(branch.target_scene_id)) {
        errors.push({
          path: `branches[${i}].target_scene_id`,
          message: `Branch "${branch.id}" references target scene "${branch.target_scene_id}" which does not exist`,
        });
      }
    }
  }

  if (storyJSON.variables && Array.isArray(storyJSON.variables)) {
    const variableNames = new Set<string>();
    for (let i = 0; i < storyJSON.variables.length; i++) {
      const variable = storyJSON.variables[i];

      if (!variable.name) {
        errors.push({ path: `variables[${i}].name`, message: 'Variable name is required' });
        continue;
      }

      if (variableNames.has(variable.name)) {
        errors.push({ path: `variables[${i}].name`, message: `Duplicate variable name: ${variable.name}` });
      }
      variableNames.add(variable.name);

      const validTypes = ['string', 'number', 'boolean', 'array'];
      if (variable.type && !validTypes.includes(variable.type)) {
        errors.push({
          path: `variables[${i}].type`,
          message: `Variable "${variable.name}" has invalid type "${variable.type}". Valid types: ${validTypes.join(', ')}`,
        });
      }
    }

    if (storyJSON.conditions && Array.isArray(storyJSON.conditions)) {
      for (let i = 0; i < storyJSON.conditions.length; i++) {
        const condition = storyJSON.conditions[i];

        if (!condition.variable_name) {
          errors.push({ path: `conditions[${i}].variable_name`, message: 'Condition variable_name is required' });
        } else if (!variableNames.has(condition.variable_name)) {
          errors.push({
            path: `conditions[${i}].variable_name`,
            message: `Condition references variable "${condition.variable_name}" which does not exist`,
          });
        }

        const validOperators = ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'contains'];
        if (condition.operator && !validOperators.includes(condition.operator)) {
          errors.push({
            path: `conditions[${i}].operator`,
            message: `Condition has invalid operator "${condition.operator}". Valid operators: ${validOperators.join(', ')}`,
          });
        }
      }
    }
  }

  return errors;
}
