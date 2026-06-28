import { useState } from 'react';
import { UserPlus, Shield, Trash2, Mail } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Modal } from '../ui/Modal';
import { cn } from '../../lib/utils';

interface Collaborator {
  id: string;
  name: string;
  email: string;
  role: 'owner' | 'editor' | 'viewer';
  avatarUrl?: string;
}

const mockCollaborators: Collaborator[] = [
  { id: '1', name: 'You', email: 'you@example.com', role: 'owner' },
  { id: '2', name: 'Alice Johnson', email: 'alice@example.com', role: 'editor' },
  { id: '3', name: 'Bob Smith', email: 'bob@example.com', role: 'viewer' },
];

const roleOptions = [
  { value: 'editor', label: 'Editor' },
  { value: 'viewer', label: 'Viewer' },
];

export default function CollaboratorsPanel() {
  const [collaborators, setCollaborators] = useState(mockCollaborators);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('editor');

  const handleInvite = () => {
    if (!inviteEmail) return;
    setCollaborators((prev) => [
      ...prev,
      { id: String(Date.now()), name: inviteEmail.split('@')[0], email: inviteEmail, role: inviteRole as 'editor' | 'viewer' },
    ]);
    setInviteEmail('');
    setShowInvite(false);
  };

  const handleRemove = (id: string) => {
    setCollaborators((prev) => prev.filter((c) => c.id !== id));
  };

  const handleRoleChange = (id: string, role: string) => {
    setCollaborators((prev) => prev.map((c) => (c.id === id ? { ...c, role: role as 'editor' | 'viewer' } : c)));
  };

  return (
    <div className="max-w-2xl mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Shield className="h-5 w-5 text-gray-400" />
          Collaborators
        </h2>
        <Button variant="primary" size="sm" onClick={() => setShowInvite(true)}>
          <UserPlus className="h-4 w-4 mr-1" />
          Invite
        </Button>
      </div>

      <div className="space-y-2">
        {collaborators.map((collab) => (
          <div
            key={collab.id}
            className="flex items-center gap-4 rounded-lg border border-gray-200 bg-white p-4"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100 text-sm font-medium text-primary-700">
              {collab.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900">{collab.name}</p>
              <p className="text-xs text-gray-500">{collab.email}</p>
            </div>
            {collab.role === 'owner' ? (
              <span className="rounded-full bg-yellow-100 px-2.5 py-0.5 text-xs font-medium text-yellow-800">
                Owner
              </span>
            ) : (
              <div className="flex items-center gap-2">
                <Select
                  value={collab.role}
                  onValueChange={(v) => handleRoleChange(collab.id, v)}
                  options={roleOptions}
                  className="w-28"
                />
                <button
                  onClick={() => handleRemove(collab.id)}
                  className="rounded-lg p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <Modal
        open={showInvite}
        onOpenChange={setShowInvite}
        title="Invite Collaborator"
        description="Send an invitation to collaborate on this project"
      >
        <div className="space-y-4">
          <Input
            label="Email address"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="colleague@example.com"
          />
          <Select
            label="Role"
            value={inviteRole}
            onValueChange={setInviteRole}
            options={roleOptions}
          />
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setShowInvite(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleInvite} disabled={!inviteEmail}>
              <Mail className="h-4 w-4 mr-1" />
              Send Invite
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
