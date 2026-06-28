import { useCollaborationStore } from '../../stores/collaborationStore';

export default function PresenceIndicator() {
  const { connectedUsers } = useCollaborationStore();

  if (connectedUsers.length === 0) return null;

  return (
    <div className="flex items-center gap-2">
      <div className="flex -space-x-2">
        {connectedUsers.slice(0, 5).map((user) => (
          <div
            key={user.id}
            className="relative flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-xs font-medium"
            style={{ backgroundColor: user.color, color: '#fff' }}
            title={user.name}
          >
            {user.name.charAt(0).toUpperCase()}
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border border-white bg-green-400" />
          </div>
        ))}
        {connectedUsers.length > 5 && (
          <div className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-gray-200 text-xs font-medium text-gray-600">
            +{connectedUsers.length - 5}
          </div>
        )}
      </div>
      <span className="text-xs text-gray-400">
        {connectedUsers.length} {connectedUsers.length === 1 ? 'user' : 'users'} online
      </span>
    </div>
  );
}
