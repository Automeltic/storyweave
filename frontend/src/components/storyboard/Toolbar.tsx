import { Plus, Trash2, ZoomIn, ZoomOut, Download, Maximize } from 'lucide-react';
import { Button } from '../ui/Button';

interface ToolbarProps {
  onAddScene: () => void;
  onDelete: () => void;
}

export default function Toolbar({ onAddScene, onDelete }: ToolbarProps) {
  return (
    <div className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-2">
      <div className="flex items-center gap-2">
        <Button variant="primary" size="sm" onClick={onAddScene}>
          <Plus className="h-4 w-4" />
          Add Scene
        </Button>
        <Button variant="danger" size="sm" onClick={onDelete}>
          <Trash2 className="h-4 w-4" />
          Delete
        </Button>
      </div>
      <div className="flex items-center gap-1">
        <button className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors" title="Zoom In">
          <ZoomIn className="h-4 w-4" />
        </button>
        <button className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors" title="Zoom Out">
          <ZoomOut className="h-4 w-4" />
        </button>
        <button className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors" title="Fit View">
          <Maximize className="h-4 w-4" />
        </button>
        <button className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors" title="Export">
          <Download className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
