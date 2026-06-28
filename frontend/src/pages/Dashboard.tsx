import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, BookOpen, Clock, MoreHorizontal } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { formatDate, timeAgo } from '../lib/utils';

interface ProjectSummary {
  id: string;
  title: string;
  description: string;
  updatedAt: string;
  sceneCount: number;
}

const mockProjects: ProjectSummary[] = [
  { id: '1', title: 'The Enchanted Forest', description: 'A tale of magic and discovery', updatedAt: new Date(Date.now() - 3600000).toISOString(), sceneCount: 12 },
  { id: '2', title: 'Space Odyssey', description: 'An interstellar adventure', updatedAt: new Date(Date.now() - 86400000).toISOString(), sceneCount: 8 },
  { id: '3', title: 'Mystery at Midnight Manor', description: 'A whodunit with branching paths', updatedAt: new Date(Date.now() - 172800000).toISOString(), sceneCount: 15 },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const [projects] = useState(mockProjects);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');

  const filtered = projects.filter(
    (p) => p.title.toLowerCase().includes(search.toLowerCase()) || p.description.toLowerCase().includes(search.toLowerCase()),
  );

  const handleCreate = () => {
    if (!newTitle) return;
    setShowCreate(false);
    setNewTitle('');
    setNewDescription('');
    navigate(`/project/${Date.now()}/storyboard`);
  };

  return (
    <div className="max-w-4xl mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Projects</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your interactive stories</p>
        </div>
        <Button variant="primary" onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4 mr-1" />
          New Project
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search projects..."
          className="pl-10"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-12">
          <BookOpen className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No projects found</p>
          <Button variant="primary" size="sm" className="mt-4" onClick={() => setShowCreate(true)}>
            Create your first project
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((project) => (
            <Link
              key={project.id}
              to={`/project/${project.id}/storyboard`}
              className="group rounded-xl border border-gray-200 bg-white p-5 hover:border-primary-300 hover:shadow-md transition-all"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                  <BookOpen className="h-5 w-5" />
                </div>
                <button
                  onClick={(e) => { e.preventDefault(); }}
                  className="rounded-lg p-1 text-gray-300 opacity-0 group-hover:opacity-100 hover:text-gray-500 transition-all"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
              </div>
              <h3 className="text-sm font-semibold text-gray-900 group-hover:text-primary-700 transition-colors">
                {project.title}
              </h3>
              <p className="text-xs text-gray-500 mt-1 line-clamp-2">{project.description}</p>
              <div className="flex items-center gap-3 mt-3 text-xs text-gray-400">
                <span className="flex items-center gap-1">
                  <BookOpen className="h-3 w-3" />
                  {project.sceneCount} scenes
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {timeAgo(project.updatedAt)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <Modal
        open={showCreate}
        onOpenChange={setShowCreate}
        title="Create New Project"
        description="Give your story a name and description to get started"
      >
        <div className="space-y-4">
          <Input label="Project Title" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="My Amazing Story" />
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <textarea
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              rows={3}
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="A brief description of your story..."
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleCreate} disabled={!newTitle}>Create</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
