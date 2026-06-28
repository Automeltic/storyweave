import { useProjectStore } from '../../stores/projectStore';
import StoryPlayer from './StoryPlayer';

export default function PreviewPanel() {
  const { scenes, branches, variables } = useProjectStore();

  if (scenes.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        <p>No scenes to preview. Add some scenes first.</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-8">
      <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-gray-100 bg-gray-50 px-4 py-3">
          <h2 className="text-sm font-semibold text-gray-700">Story Preview</h2>
        </div>
        <div className="p-6">
          <StoryPlayer scenes={scenes} branches={branches} variables={variables} />
        </div>
      </div>
    </div>
  );
}
