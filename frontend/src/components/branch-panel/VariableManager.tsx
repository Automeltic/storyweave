import { useState } from 'react';
import { Plus, Pencil, Trash2, Variable } from 'lucide-react';
import { useProjectStore, type Variable as VariableType } from '../../stores/projectStore';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';

const typeOptions = [
  { value: 'string', label: 'String' },
  { value: 'number', label: 'Number' },
  { value: 'boolean', label: 'Boolean' },
];

export default function VariableManager() {
  const { variables, addVariable, updateVariable, removeVariable } = useProjectStore();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<'string' | 'number' | 'boolean'>('string');
  const [defaultValue, setDefaultValue] = useState('');

  const handleAdd = () => {
    if (!name) return;
    const parsedValue = type === 'number' ? Number(defaultValue) : type === 'boolean' ? defaultValue === 'true' : defaultValue;
    addVariable({ name, type, defaultValue: parsedValue });
    setName('');
    setDefaultValue('');
    setShowForm(false);
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-3 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-semibold text-gray-700 uppercase tracking-wider">Variables</h4>
        <Button variant="ghost" size="sm" onClick={() => setShowForm(!showForm)}>
          <Plus className="h-3 w-3" />
        </Button>
      </div>

      {showForm && (
        <div className="space-y-2">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Variable name" />
          <Select value={type} onValueChange={(v) => setType(v as 'string' | 'number' | 'boolean')} options={typeOptions} />
          <Input value={defaultValue} onChange={(e) => setDefaultValue(e.target.value)} placeholder="Default value" />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={handleAdd} disabled={!name}>Add</Button>
          </div>
        </div>
      )}

      {variables.length === 0 && !showForm && (
        <p className="text-xs text-gray-400 text-center py-2">No variables defined</p>
      )}

      <div className="space-y-1">
        {variables.map((v) => (
          <VariableRow
            key={v.id}
            variable={v}
            isEditing={editingId === v.id}
            onEdit={() => setEditingId(v.id)}
            onSave={(data) => { updateVariable(v.id, data); setEditingId(null); }}
            onDelete={() => removeVariable(v.id)}
            onCancel={() => setEditingId(null)}
          />
        ))}
      </div>
    </div>
  );
}

function VariableRow({
  variable,
  isEditing,
  onEdit,
  onSave,
  onDelete,
  onCancel,
}: {
  variable: VariableType;
  isEditing: boolean;
  onEdit: () => void;
  onSave: (data: Partial<VariableType>) => void;
  onDelete: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(variable.name);
  const [type, setType] = useState(variable.type);
  const [defaultValue, setDefaultValue] = useState(String(variable.defaultValue));

  if (isEditing) {
    return (
      <div className="space-y-1 p-2 bg-gray-50 rounded">
        <Input value={name} onChange={(e) => setName(e.target.value)} />
        <Select value={type} onValueChange={(v) => setType(v as 'string' | 'number' | 'boolean')} options={typeOptions} />
        <Input value={defaultValue} onChange={(e) => setDefaultValue(e.target.value)} />
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
          <Button variant="primary" size="sm" onClick={() => onSave({ name, type, defaultValue })}>Save</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between py-1.5 px-2 rounded hover:bg-gray-50 group">
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-gray-700 truncate">{variable.name}</p>
        <p className="text-xs text-gray-400">{variable.type} = {String(variable.defaultValue)}</p>
      </div>
      <div className="flex gap-0.5 opacity-0 group-hover:opacity-100">
        <button onClick={onEdit} className="p-0.5 text-gray-400 hover:text-gray-600"><Pencil className="h-3 w-3" /></button>
        <button onClick={onDelete} className="p-0.5 text-gray-400 hover:text-red-500"><Trash2 className="h-3 w-3" /></button>
      </div>
    </div>
  );
}
