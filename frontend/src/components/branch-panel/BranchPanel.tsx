import { useState } from 'react';
import { Plus, Pencil, Trash2, GitBranch } from 'lucide-react';
import { useProjectStore, type Branch } from '../../stores/projectStore';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import ConditionBuilder from './ConditionBuilder';
import VariableManager from './VariableManager';
import { cn } from '../../lib/utils';

interface BranchPanelProps {
  sceneId: string;
}

export default function BranchPanel({ sceneId }: BranchPanelProps) {
  const { branches, scenes, addBranch, updateBranch, removeBranch } = useProjectStore();
  const sceneBranches = branches.filter((b) => b.sourceSceneId === sceneId);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [showVariables, setShowVariables] = useState(false);

  const [newLabel, setNewLabel] = useState('Continue');
  const [newTarget, setNewTarget] = useState('');

  const sceneOptions = scenes
    .filter((s) => s.id !== sceneId)
    .map((s) => ({ value: s.id, label: s.title }));

  const handleAdd = () => {
    if (!newTarget) return;
    addBranch({
      projectId: scenes[0]?.projectId ?? '',
      sourceSceneId: sceneId,
      targetSceneId: newTarget,
      label: newLabel,
      order: sceneBranches.length,
    });
    setNewLabel('Continue');
    setNewTarget('');
    setShowAdd(false);
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
          <GitBranch className="h-4 w-4" />
          Branches
        </h3>
        <div className="flex gap-1">
          <Button variant="ghost" size="sm" onClick={() => setShowVariables(!showVariables)}>
            Variables
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setShowAdd(!showAdd)}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {showVariables && <VariableManager />}

      {showAdd && (
        <div className="rounded-lg border border-gray-200 bg-white p-3 space-y-2">
          <Input
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Branch label..."
          />
          <Select
            value={newTarget}
            onValueChange={setNewTarget}
            options={sceneOptions}
            placeholder="Select target scene..."
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={handleAdd} disabled={!newTarget}>Add</Button>
          </div>
        </div>
      )}

      {sceneBranches.length === 0 && !showAdd && (
        <p className="text-xs text-gray-400 text-center py-4">No branches yet. Add one to connect this scene.</p>
      )}

      <div className="space-y-2">
        {sceneBranches.map((branch) => (
          <BranchCard
            key={branch.id}
            branch={branch}
            targetTitle={scenes.find((s) => s.id === branch.targetSceneId)?.title ?? 'Unknown'}
            isEditing={editingId === branch.id}
            onEdit={() => setEditingId(branch.id)}
            onSave={(data) => {
              updateBranch(branch.id, data);
              setEditingId(null);
            }}
            onDelete={() => removeBranch(branch.id)}
            onCancel={() => setEditingId(null)}
          />
        ))}
      </div>
    </div>
  );
}

function BranchCard({
  branch,
  targetTitle,
  isEditing,
  onEdit,
  onSave,
  onDelete,
  onCancel,
}: {
  branch: Branch;
  targetTitle: string;
  isEditing: boolean;
  onEdit: () => void;
  onSave: (data: Partial<Branch>) => void;
  onDelete: () => void;
  onCancel: () => void;
}) {
  const [label, setLabel] = useState(branch.label);
  const [condition, setCondition] = useState(branch.condition);

  if (isEditing) {
    return (
      <div className="rounded-lg border border-primary-200 bg-primary-50 p-3 space-y-2">
        <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label" />
        <ConditionBuilder condition={condition} onChange={setCondition} />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
          <Button variant="primary" size="sm" onClick={() => onSave({ label, condition })}>Save</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-3 hover:border-gray-300 transition-colors group">
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900">{branch.label}</p>
          <p className="text-xs text-gray-500 mt-0.5">→ {targetTitle}</p>
          {branch.condition && (
            <p className="text-xs text-gray-400 mt-1">
              If {branch.condition.variable} {branch.condition.operator} {String(branch.condition.value)}
            </p>
          )}
        </div>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={onEdit} className="rounded p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100">
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button onClick={onDelete} className="rounded p-1 text-gray-400 hover:text-red-500 hover:bg-red-50">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
