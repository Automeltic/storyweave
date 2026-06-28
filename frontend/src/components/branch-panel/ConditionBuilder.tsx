import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import type { BranchCondition } from '../../stores/projectStore';

interface ConditionBuilderProps {
  condition?: BranchCondition;
  onChange: (condition: BranchCondition | undefined) => void;
}

const operators = [
  { value: 'eq', label: 'Equals' },
  { value: 'neq', label: 'Not equals' },
  { value: 'gt', label: 'Greater than' },
  { value: 'gte', label: 'Greater or equal' },
  { value: 'lt', label: 'Less than' },
  { value: 'lte', label: 'Less or equal' },
  { value: 'contains', label: 'Contains' },
  { value: 'not_contains', label: 'Not contains' },
];

export default function ConditionBuilder({ condition, onChange }: ConditionBuilderProps) {
  const enabled = !!condition;

  const toggle = () => {
    if (enabled) {
      onChange(undefined);
    } else {
      onChange({ variable: '', operator: 'eq', value: '' });
    }
  };

  const update = (key: keyof BranchCondition, value: string | number | boolean) => {
    if (!condition) return;
    onChange({ ...condition, [key]: value });
  };

  return (
    <div className="space-y-2">
      <label className="flex items-center gap-2 text-xs text-gray-500 cursor-pointer">
        <input
          type="checkbox"
          checked={enabled}
          onChange={toggle}
          className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
        />
        Add condition
      </label>

      {enabled && condition && (
        <div className="space-y-2 pl-4 border-l-2 border-primary-200">
          <Input
            value={condition.variable}
            onChange={(e) => update('variable', e.target.value)}
            placeholder="Variable name"
          />
          <Select
            value={condition.operator}
            onValueChange={(v) => update('operator', v)}
            options={operators}
          />
          <Input
            value={String(condition.value)}
            onChange={(e) => update('value', e.target.value)}
            placeholder="Value"
          />
        </div>
      )}
    </div>
  );
}
