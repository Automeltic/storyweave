import { useEffect } from 'react';
import { Outlet, useParams, useLocation, Link } from 'react-router-dom';
import { Layout, GitBranch, FileText, Eye, Clock, Users, Settings, Puzzle, BarChart3 } from 'lucide-react';
import { cn } from '../lib/utils';
import { useProjectStore } from '../stores/projectStore';
import { connectSocket, disconnectSocket } from '../lib/socket';
import { useAuthStore } from '../stores/authStore';
import ExportDialog from '../components/export/ExportDialog';
import { useState } from 'react';

const tabs = [
  { path: 'storyboard', label: 'Storyboard', icon: GitBranch },
  { path: 'scene', label: 'Scene Editor', icon: FileText },
  { path: 'preview', label: 'Preview', icon: Eye },
  { path: 'versions', label: 'Versions', icon: Clock },
  { path: 'collaborators', label: 'Collaborators', icon: Users },
  { path: 'settings', label: 'Settings', icon: Settings },
];

export default function ProjectEditor() {
  const { id: projectId } = useParams<{ id: string }>();
  const location = useLocation();
  const { token } = useAuthStore();
  const { project, setProject } = useProjectStore();
  const [showExport, setShowExport] = useState(false);

  useEffect(() => {
    if (projectId && token) {
      connectSocket(projectId, token);
    }
    return () => {
      disconnectSocket();
    };
  }, [projectId, token]);

  useEffect(() => {
    setProject({ id: projectId, title: 'My Story', description: '' });
  }, [projectId, setProject]);

  const currentPath = location.pathname.split('/').pop() ?? 'storyboard';
  const isSceneEditor = currentPath === 'scene' || location.pathname.includes('/scene/');

  return (
    <div className="flex flex-col h-full -m-6">
      <div className="border-b border-gray-200 bg-white">
        <div className="flex items-center justify-between px-6">
          <div className="flex items-center gap-1 overflow-x-auto">
            {tabs.map((tab) => {
              const isActive = tab.path === 'scene'
                ? isSceneEditor
                : currentPath === tab.path;
              const to = tab.path === 'scene'
                ? `/project/${projectId}/storyboard`
                : `/project/${projectId}/${tab.path}`;
              return (
                <Link
                  key={tab.path}
                  to={to}
                  className={cn(
                    'flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap',
                    isActive
                      ? 'border-primary-600 text-primary-700'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300',
                  )}
                >
                  <tab.icon className="h-4 w-4" />
                  {tab.label}
                </Link>
              );
            })}
          </div>
          <button
            onClick={() => setShowExport(true)}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 transition-colors"
          >
            Export
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-hidden">
        <Outlet />
      </div>
      <ExportDialog open={showExport} onOpenChange={setShowExport} />
    </div>
  );
}
