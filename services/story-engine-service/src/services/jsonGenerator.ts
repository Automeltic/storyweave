export const STORY_JSON_VERSION = '1.0.0';

export interface Scene {
  id: string;
  project_id: string;
  title: string;
  content: string;
  is_start: boolean;
  position_x: number;
  position_y: number;
}

export interface Branch {
  id: string;
  project_id: string;
  scene_id: string;
  target_scene_id: string;
  label: string;
  priority: number;
}

export interface Condition {
  id: string;
  project_id: string;
  branch_id?: string;
  scene_id?: string;
  variable_name: string;
  operator: string;
  value: string;
}

export interface Variable {
  id: string;
  project_id: string;
  name: string;
  type: string;
  default_value: string;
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

export function buildStoryJSON(
  projectId: string,
  scenes: Scene[],
  branches: Branch[],
  conditions: Condition[],
  variables: Variable[],
  projectTitle?: string,
  projectDescription?: string
): StoryJSON {
  const storyScenes: StoryJSONScene[] = scenes.map((scene) => ({
    id: scene.id,
    title: scene.title,
    content: scene.content,
    is_start: scene.is_start,
    position_x: scene.position_x,
    position_y: scene.position_y,
  }));

  const storyBranches: StoryJSONBranch[] = branches.map((branch) => {
    const branchConditions: StoryJSONCondition[] = conditions
      .filter((c) => c.branch_id === branch.id)
      .map((c) => ({
        id: c.id,
        variable_name: c.variable_name,
        operator: c.operator,
        value: c.value,
      }));

    return {
      id: branch.id,
      scene_id: branch.scene_id,
      target_scene_id: branch.target_scene_id,
      label: branch.label,
      priority: branch.priority,
      conditions: branchConditions,
    };
  });

  const storyConditions: StoryJSONCondition[] = conditions
    .filter((c) => !c.branch_id)
    .map((c) => ({
      id: c.id,
      variable_name: c.variable_name,
      operator: c.operator,
      value: c.value,
    }));

  const storyVariables: StoryJSONVariable[] = variables.map((v) => ({
    id: v.id,
    name: v.name,
    type: v.type,
    default_value: v.default_value,
  }));

  const startScene = scenes.find((s) => s.is_start);
  const startSceneId = startScene ? startScene.id : '';

  return {
    version: STORY_JSON_VERSION,
    metadata: {
      title: projectTitle || '',
      description: projectDescription || '',
      generatedAt: new Date().toISOString(),
    },
    scenes: storyScenes,
    branches: storyBranches,
    conditions: storyConditions,
    variables: storyVariables,
    startSceneId,
  };
}
