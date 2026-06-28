import { useParams, useLocation, Link } from 'react-router-dom';
import { Users, ChevronRight } from 'lucide-react';
import { useCollaborationStore } from '../../stores/collaborationStore';
import { useAuthStore } from '../../stores/authStore';
import { cn } from '../../lib/utils';

export default function Header() {
  const { id: projectId } = useParams();
  const location = useLocation();
  const { connectedUsers } = useCollaborationStore();
  const { user } = useAuthStore();

  const pathParts = location.pathname.split('/').filter(Boolean);
  const breadcrumbs = pathParts.map((part, i) => {
    const href = '/' + pathParts.slice(0, i + 1).join('/');
    const label = part === 'project' ? 'Project' : part.charAt(0).toUpperCase() + part.slice(1);
    return { href, label };
  });

  return (
    <header className="flex h-14 items-center justify-between border-b border-gray-200 bg-white px-6">
      <nav className="flex items-center gap-1 text-sm text-gray-500">
        <Link to="/" className="hover:text-gray-900 transition-colors">Home</Link>
        {breadcrumbs.map((crumb, i) => (
          <span key={crumb.href} className="flex items-center gap-1">
            <ChevronRight className="h-3.5 w-3.5" />
            <Link
              to={crumb.href}
              className={cn(
                'hover:text-gray-900 transition-colors',
                i === breadcrumbs.length - 1 ? 'text-gray-900 font-medium' : '',
              )}
            >
              {crumb.label}
            </Link>
          </span>
        ))}
      </nav>

      <div className="flex items-center gap-4">
        {projectId && connectedUsers.length > 0 && (
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-gray-400" />
            <div className="flex -space-x-2">
              {connectedUsers.slice(0, 5).map((u) => (
                <div
                  key={u.id}
                  className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-xs font-medium"
                  style={{ backgroundColor: u.color, color: '#fff' }}
                  title={u.name}
                >
                  {u.name.charAt(0).toUpperCase()}
                </div>
              ))}
              {connectedUsers.length > 5 && (
                <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-gray-200 text-xs font-medium text-gray-600">
                  +{connectedUsers.length - 5}
                </div>
              )}
            </div>
          </div>
        )}
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-sm font-medium text-primary-700">
            {user?.name?.charAt(0)?.toUpperCase() ?? 'U'}
          </div>
        </div>
      </div>
    </header>
  );
}
