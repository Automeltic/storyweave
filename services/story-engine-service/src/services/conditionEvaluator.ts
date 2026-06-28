import { typeCoerce } from './variableManager';

export interface Condition {
  id: string;
  project_id: string;
  branch_id?: string;
  scene_id?: string;
  variable_name: string;
  operator: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'contains';
  value: string;
}

export interface Branch {
  id: string;
  project_id: string;
  scene_id: string;
  target_scene_id: string;
  label: string;
  priority: number;
}

export interface Scene {
  id: string;
  project_id: string;
  title: string;
  content: string;
  is_start: boolean;
  position_x: number;
  position_y: number;
}

export interface VariableState {
  [name: string]: any;
}

export function evaluateCondition(
  condition: Condition,
  variables: VariableState
): boolean {
  const variableValue = variables[condition.variable_name];

  if (variableValue === undefined) {
    return false;
  }

  const conditionValue = condition.value;

  switch (condition.operator) {
    case 'eq': {
      const coercedVar = typeCoerce(variableValue, typeof conditionValue as any);
      const coercedCond = typeCoerce(conditionValue, typeof variableValue as any);
      return coercedVar == coercedCond;
    }
    case 'neq': {
      const coercedVar = typeCoerce(variableValue, typeof conditionValue as any);
      const coercedCond = typeCoerce(conditionValue, typeof variableValue as any);
      return coercedVar != coercedCond;
    }
    case 'gt': {
      const varNum = Number(variableValue);
      const condNum = Number(conditionValue);
      if (isNaN(varNum) || isNaN(condNum)) return false;
      return varNum > condNum;
    }
    case 'gte': {
      const varNum = Number(variableValue);
      const condNum = Number(conditionValue);
      if (isNaN(varNum) || isNaN(condNum)) return false;
      return varNum >= condNum;
    }
    case 'lt': {
      const varNum = Number(variableValue);
      const condNum = Number(conditionValue);
      if (isNaN(varNum) || isNaN(condNum)) return false;
      return varNum < condNum;
    }
    case 'lte': {
      const varNum = Number(variableValue);
      const condNum = Number(conditionValue);
      if (isNaN(varNum) || isNaN(condNum)) return false;
      return varNum <= condNum;
    }
    case 'in': {
      if (!Array.isArray(variableValue)) {
        return String(variableValue).includes(conditionValue);
      }
      return variableValue.includes(typeCoerce(conditionValue, typeof variableValue[0]));
    }
    case 'contains': {
      if (typeof variableValue !== 'string') {
        return false;
      }
      return variableValue.toLowerCase().includes(conditionValue.toLowerCase());
    }
    default:
      return false;
  }
}

export function evaluateBranchConditions(
  branch: Branch,
  conditions: Condition[],
  variables: VariableState
): boolean {
  const branchConditions = conditions.filter(
    (c) => c.branch_id === branch.id
  );

  if (branchConditions.length === 0) {
    return true;
  }

  return branchConditions.every((condition) =>
    evaluateCondition(condition, variables)
  );
}

export function evaluateSceneEntryConditions(
  scene: Scene,
  conditions: Condition[],
  variables: VariableState
): boolean {
  const sceneConditions = conditions.filter(
    (c) => c.scene_id === scene.id
  );

  if (sceneConditions.length === 0) {
    return true;
  }

  return sceneConditions.every((condition) =>
    evaluateCondition(condition, variables)
  );
}

export function evaluateAllBranches(
  scene: Scene,
  branches: Branch[],
  conditions: Condition[],
  variables: VariableState
): Branch | null {
  const sceneBranches = branches
    .filter((b) => b.scene_id === scene.id)
    .sort((a, b) => b.priority - a.priority);

  for (const branch of sceneBranches) {
    if (evaluateBranchConditions(branch, conditions, variables)) {
      return branch;
    }
  }

  return null;
}
