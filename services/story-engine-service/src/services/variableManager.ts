export interface VariableDefinition {
  id: string;
  project_id: string;
  name: string;
  type: 'string' | 'number' | 'boolean' | 'array';
  default_value: string;
}

export interface VariableState {
  [name: string]: any;
}

export function getInitialVariables(variables: VariableDefinition[]): VariableState {
  const state: VariableState = {};
  for (const variable of variables) {
    state[variable.name] = typeCoerce(variable.default_value, variable.type);
  }
  return state;
}

export function updateVariable(
  variables: VariableState,
  name: string,
  value: any
): VariableState {
  return {
    ...variables,
    [name]: value,
  };
}

export function getVariable(variables: VariableState, name: string): any {
  return variables[name];
}

export function validateVariableValue(
  variable: VariableDefinition,
  value: any
): { valid: boolean; error?: string } {
  const coerced = typeCoerce(value, variable.type);

  if (coerced === undefined || coerced === null) {
    if (value !== null && value !== undefined) {
      return { valid: false, error: `Value "${value}" cannot be coerced to type ${variable.type}` };
    }
  }

  if (variable.type === 'array' && !Array.isArray(coerced)) {
    return { valid: false, error: `Expected array but got ${typeof value}` };
  }

  if (variable.type === 'number' && typeof coerced !== 'number') {
    return { valid: false, error: `Expected number but got ${typeof value}` };
  }

  if (variable.type === 'boolean' && typeof coerced !== 'boolean') {
    return { valid: false, error: `Expected boolean but got ${typeof value}` };
  }

  return { valid: true };
}

export function typeCoerce(value: any, type: string): any {
  if (value === null || value === undefined) {
    if (type === 'number') return 0;
    if (type === 'boolean') return false;
    if (type === 'array') return [];
    return '';
  }

  switch (type) {
    case 'string':
      return String(value);
    case 'number': {
      const num = Number(value);
      return isNaN(num) ? 0 : num;
    }
    case 'boolean': {
      if (typeof value === 'string') {
        return value.toLowerCase() === 'true' || value === '1';
      }
      return Boolean(value);
    }
    case 'array': {
      if (Array.isArray(value)) return value;
      if (typeof value === 'string') {
        try {
          const parsed = JSON.parse(value);
          return Array.isArray(parsed) ? parsed : [value];
        } catch {
          return value.split(',').map((s: string) => s.trim());
        }
      }
      return [value];
    }
    default:
      return value;
  }
}
