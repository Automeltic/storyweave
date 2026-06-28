import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Star } from 'lucide-react';
import { useProjectStore } from '../../stores/projectStore';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import RichTextEditor from './RichTextEditor';
import MediaEmbed from './MediaEmbed';
import BranchPanel from '../branch-panel/BranchPanel';

export default function SceneEditor() {
  const { sceneId } = useParams<{ sceneId: string }>();
  const navigate = useNavigate();
  const { scenes, updateScene, selectedSceneId, selectScene } = useProjectStore();
  const scene = scenes.find((s) => s.id === sceneId);

  const [title, setTitle] = useState(scene?.title ?? '');
  const [content, setContent] = useState(scene?.content ?? '');
  const [isStart, setIsStart] = useState(scene?.isStart ?? false);

  useEffect(() => {
    if (sceneId) selectScene(sceneId);
    return () => selectScene(null);
  }, [sceneId, selectScene]);

  useEffect(() => {
    if (scene) {
      setTitle(scene.title);
      setContent(scene.content);
      setIsStart(scene.isStart);
    }
  }, [scene]);

  if (!scene) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        <p>Select a scene from the storyboard to edit</p>
      </div>
    );
  }

  const handleSave = () => {
    updateScene(scene.id, { title, content, isStart });
  };

  const handleContentChange = (html: string) => {
    setContent(html);
    updateScene(scene.id, { content: html });
  };

  return (
    <div className="flex h-full">
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="rounded-lg p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h2 className="text-lg font-semibold text-gray-900">Edit Scene</h2>
          </div>
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
              <input
                type="checkbox"
                checked={isStart}
                onChange={(e) => {
                  setIsStart(e.target.checked);
                  updateScene(scene.id, { isStart: e.target.checked });
                }}
                className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              <Star className="h-4 w-4 text-yellow-500" />
              Start Scene
            </label>
            <Button variant="primary" size="sm" onClick={handleSave}>
              Save
            </Button>
          </div>
        </div>

        <Input
          label="Scene Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => updateScene(scene.id, { title })}
          placeholder="Enter scene title..."
        />

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Content</label>
          <RichTextEditor content={content} onChange={handleContentChange} />
        </div>

        <MediaEmbed
          media={scene.media ?? []}
          onAdd={(m) => updateScene(scene.id, { media: [...(scene.media ?? []), m] })}
          onRemove={(i) => updateScene(scene.id, { media: (scene.media ?? []).filter((_, idx) => idx !== i) })}
        />
      </div>

      <div className="w-80 border-l border-gray-200 bg-gray-50 overflow-y-auto">
        <BranchPanel sceneId={scene.id} />
      </div>
    </div>
  );
}
