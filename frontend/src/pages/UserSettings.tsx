import { useState } from 'react';
import { User, Save, Bell, Shield } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Toast } from '../components/ui/Toast';
import { useAuthStore } from '../stores/authStore';

export default function UserSettings() {
  const { user } = useAuthStore();
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    Toast.success('Settings saved');
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-2xl mx-auto py-6 space-y-8">
      <div>
        <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2 mb-6">
          <User className="h-5 w-5 text-gray-400" />
          Account Settings
        </h2>

        <div className="space-y-5">
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button variant="primary" onClick={handleSave}>
            <Save className="h-4 w-4 mr-1" />
            {saved ? 'Saved!' : 'Save Changes'}
          </Button>
        </div>
      </div>

      <div className="border-t border-gray-200 pt-8">
        <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-4">
          <Bell className="h-4 w-4 text-gray-400" />
          Notifications
        </h3>
        <div className="space-y-3">
          {['Email notifications', 'Collaboration invites', 'Project updates'].map((item) => (
            <label key={item} className="flex items-center gap-3 text-sm text-gray-700 cursor-pointer">
              <input type="checkbox" defaultChecked className="rounded border-gray-300 text-primary-600 focus:ring-primary-500" />
              {item}
            </label>
          ))}
        </div>
      </div>

      <div className="border-t border-gray-200 pt-8">
        <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-4">
          <Shield className="h-4 w-4 text-gray-400" />
          Security
        </h3>
        <div className="space-y-4">
          <Input label="Current Password" type="password" placeholder="Enter current password" />
          <Input label="New Password" type="password" placeholder="Enter new password" />
          <Button variant="primary" onClick={() => Toast.success('Password updated')}>Update Password</Button>
        </div>
      </div>
    </div>
  );
}
