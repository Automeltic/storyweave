import { useCollaborationStore } from '../../stores/collaborationStore';

export default function CursorOverlay() {
  const { cursors, connectedUsers } = useCollaborationStore();

  const cursorEntries = Object.entries(cursors).map(([userId, pos]) => {
    const user = connectedUsers.find((u) => u.id === userId);
    return { userId, pos, user };
  });

  return (
    <div className="fixed inset-0 pointer-events-none z-30">
      {cursorEntries.map(({ userId, pos, user }) => (
        <div
          key={userId}
          className="absolute transition-transform duration-75"
          style={{ left: pos.x, top: pos.y, transform: 'translate(-4px, -4px)' }}
        >
          <svg width="16" height="20" viewBox="0 0 16 20" fill="none">
            <path
              d="M1 1L6 18L8.5 12.5L14 10L1 1Z"
              fill={user?.color ?? '#3b82f6'}
              stroke="white"
              strokeWidth="1.5"
            />
          </svg>
          {user && (
            <span
              className="absolute left-4 top-0 px-1.5 py-0.5 text-xs font-medium text-white rounded-full whitespace-nowrap"
              style={{ backgroundColor: user.color }}
            >
              {user.name}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
