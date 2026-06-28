import { useState } from 'react';
import { Save, Trash2, Globe } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Modal } from '../ui/Modal';

const visibilityOptions = [
  { value: 'private', label: 'Private - Only you and collaborators' },
  { value: 'public', label: 'Public - Anyone can view' },
  { value: 'unlisted', label: 'Unlisted - Anyone with the link' },
];

export default function ProjectSettings() {
  const [title, setTitle] = useState('My Story');
  const [description, setDescription] = useState('An interactive story about adventure and discovery.');
  const [visibility, setVisibility] = useState('private');
  const [showDelete, setShowDelete] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-2xl mx-auto py-6 space-y-8">
      <div>
        <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2 mb-6">
          <Globe className="h-5 w-5 text-gray-400" />
          Project Settings
        </h2>

        <div className="space-y-5">
          <Input label="Project Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="space-y-1">
            <label className="block text-sm font-medium text-gray-700">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
          <Select
            label="Visibility"
            value={visibility}
            onValueChange={setVisibility}
            options={visibilityOptions}
          />
          <div className="flex items-center gap-3">
            <Button variant="primary" onClick={handleSave}>
              <Save className="h-4 w-4 mr-1" />
              {saved ? 'Saved!' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </div>

      <div className="border-t border-gray-200 pt-8">
        <h3 className="text-sm font-semibold text-red-600 mb-2">Danger Zone</h3>
        <p className="text-sm text-gray-500 mb-4">Once you delete a project, there is no going back. Please be certain.</p>
        <Button variant="danger" onClick={() => setShowDelete(true)}>
          <Trash2 className="h-4 w-4 mr-1" />
          Delete Project
        </Button>
      </div>

      <Modal
        open={showDelete}
        onOpenChange={setShowDelete}
        title="Delete Project"
        description="Are you sure you want to delete this project? All scenes, branches, and data will be permanently removed."
      >
        <div className="flex justify-end gap-3 mt-4">
          <Button variant="ghost" onClick={() => setShowDelete(false)}>Cancel</Button>
          <Button variant="danger" onClick={() => setShowDelete(false)}>Delete Forever</Button>
        </div>
      </Modal>
    </div>
  );
}
