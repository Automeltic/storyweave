import { X, Plus, Minus } from 'lucide-react';
import { Button } from '../ui/Button';

interface VersionDiffProps {
  versionId: string;
  onClose: () => void;
}

const mockDiffs = [
  { type: 'added' as const, path: 'scenes[2].content', description: 'Added new paragraph to scene "The Forest"' },
  { type: 'removed' as const, path: 'scenes[1].media[0]', description: 'Removed image from scene "The Village"' },
  { type: 'modified' as const, path: 'branches[0].label', description: 'Changed branch label from "Go left" to "Take the left path"' },
];

export default function VersionDiff({ versionId, onClose }: VersionDiffProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
      <div
        className="w-full max-w-2xl max-h-[80vh] overflow-y-auto rounded-xl bg-white shadow-xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Changes in v{versionId}</h3>
          <button onClick={onClose} className="rounded-lg p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-2">
          {mockDiffs.map((diff, i) => (
            <div key={i} className="flex items-start gap-3 rounded-lg border border-gray-200 p-3">
              <div
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                  diff.type === 'added' ? 'bg-green-100 text-green-600' :
                  diff.type === 'removed' ? 'bg-red-100 text-red-600' :
                  'bg-yellow-100 text-yellow-600'
                }`}
              >
                {diff.type === 'added' ? <Plus className="h-3.5 w-3.5" /> :
                 diff.type === 'removed' ? <Minus className="h-3.5 w-3.5" /> :
                 <span className="text-xs font-bold">~</span>}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-mono text-gray-500 truncate">{diff.path}</p>
                <p className="text-sm text-gray-700 mt-0.5">{diff.description}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end mt-4">
          <Button variant="ghost" onClick={onClose}>Close</Button>
        </div>
      </div>
    </div>
  );
}
