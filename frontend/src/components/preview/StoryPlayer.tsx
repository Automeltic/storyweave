import { useState, useCallback, useMemo } from 'react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import type { Scene, Branch, Variable } from '../../stores/projectStore';
import { Button } from '../ui/Button';

interface StoryPlayerProps {
  scenes: Scene[];
  branches: Branch[];
  variables: Variable[];
}

function evaluateCondition(condition: Branch['condition'], vars: Record<string, string | number | boolean>): boolean {
  if (!condition) return true;
  const actual = vars[condition.variable];
  if (actual === undefined) return true;
  switch (condition.operator) {
    case 'eq': return actual === condition.value;
    case 'neq': return actual !== condition.value;
    case 'gt': return Number(actual) > Number(condition.value);
    case 'gte': return Number(actual) >= Number(condition.value);
    case 'lt': return Number(actual) < Number(condition.value);
    case 'lte': return Number(actual) <= Number(condition.value);
    case 'contains': return String(actual).includes(String(condition.value));
    case 'not_contains': return !String(actual).includes(String(condition.value));
    default: return true;
  }
}

export default function StoryPlayer({ scenes, branches, variables }: StoryPlayerProps) {
  const startScene = scenes.find((s) => s.isStart) ?? scenes[0];
  const [currentSceneId, setCurrentSceneId] = useState(startScene?.id ?? '');
  const [history, setHistory] = useState<string[]>([]);
  const [varState, setVarState] = useState<Record<string, string | number | boolean>>(() => {
    const initial: Record<string, string | number | boolean> = {};
    variables.forEach((v) => { initial[v.name] = v.defaultValue; });
    return initial;
  });

  const currentScene = scenes.find((s) => s.id === currentSceneId);

  const availableBranches = useMemo(() => {
    return branches
      .filter((b) => b.sourceSceneId === currentSceneId && evaluateCondition(b.condition, varState))
      .sort((a, b) => a.order - b.order);
  }, [branches, currentSceneId, varState]);

  const navigateTo = useCallback(
    (sceneId: string) => {
      setHistory((h) => [...h, currentSceneId]);
      setCurrentSceneId(sceneId);
    },
    [currentSceneId],
  );

  const goBack = useCallback(() => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setCurrentSceneId(prev);
  }, [history]);

  const restart = useCallback(() => {
    setCurrentSceneId(startScene?.id ?? '');
    setHistory([]);
    const initial: Record<string, string | number | boolean> = {};
    variables.forEach((v) => { initial[v.name] = v.defaultValue; });
    setVarState(initial);
  }, [startScene, variables]);

  if (!currentScene) {
    return <p className="text-gray-500 text-center py-8">No start scene found. Mark a scene as the start.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {history.length > 0 && (
            <button onClick={goBack} className="rounded-lg p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100">
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <h3 className="text-lg font-semibold text-gray-900">{currentScene.title}</h3>
        </div>
        <button onClick={restart} className="rounded-lg p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100" title="Restart">
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      <div
        className="prose prose-sm max-w-none text-gray-700"
        dangerouslySetInnerHTML={{ __html: currentScene.content }}
      />

      {currentScene.media && currentScene.media.length > 0 && (
        <div className="space-y-2">
          {currentScene.media.map((m, i) => (
            <div key={i}>
              {m.type === 'image' && <img src={m.url} alt="" className="rounded-lg max-w-full" />}
              {m.type === 'audio' && <audio controls src={m.url} className="w-full" />}
              {m.type === 'video' && <video controls src={m.url} className="w-full rounded-lg" />}
            </div>
          ))}
        </div>
      )}

      {availableBranches.length > 0 && (
        <div className="space-y-2 pt-4 border-t border-gray-100">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Choose your path</p>
          <div className="flex flex-wrap gap-2">
            {availableBranches.map((branch) => (
              <Button
                key={branch.id}
                variant="secondary"
                size="md"
                onClick={() => navigateTo(branch.targetSceneId)}
              >
                {branch.label}
              </Button>
            ))}
          </div>
        </div>
      )}

      {availableBranches.length === 0 && (
        <div className="pt-4 border-t border-gray-100">
          <p className="text-sm text-gray-400 italic">The end.</p>
          <Button variant="primary" size="sm" onClick={restart} className="mt-2">
            Play Again
          </Button>
        </div>
      )}
    </div>
  );
}
