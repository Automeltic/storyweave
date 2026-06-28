import { useState } from 'react';
import { Clock, RotateCcw, FileText, ChevronDown } from 'lucide-react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import VersionDiff from './VersionDiff';
import { formatDate, timeAgo } from '../../lib/utils';

interface Version {
  id: string;
  version: number;
  label: string;
  snapshot: Record<string, unknown>;
  createdBy: string;
  createdAt: string;
}

const mockVersions: Version[] = [
  { id: 'v1', version: 3, label: 'Added branching logic', snapshot: {}, createdBy: 'You', createdAt: new Date(Date.now() - 3600000).toISOString() },
  { id: 'v2', version: 2, label: 'Wrote chapter 2', snapshot: {}, createdBy: 'You', createdAt: new Date(Date.now() - 86400000).toISOString() },
  { id: 'v3', version: 1, label: 'Initial draft', snapshot: {}, createdBy: 'You', createdAt: new Date(Date.now() - 172800000).toISOString() },
];

export default function VersionHistory() {
  const [versions] = useState<Version[]>(mockVersions);
  const [selectedVersion, setSelectedVersion] = useState<string | null>(null);
  const [compareVersion, setCompareVersion] = useState<string | null>(null);
  const [showDiff, setShowDiff] = useState(false);
  const [showRestore, setShowRestore] = useState<string | null>(null);

  const handleRestore = (versionId: string) => {
    setShowRestore(null);
  };

  return (
    <div className="max-w-2xl mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Clock className="h-5 w-5 text-gray-400" />
          Version History
        </h2>
        {selectedVersion && (
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => setShowDiff(true)}>
              <FileText className="h-4 w-4 mr-1" />
              Compare
            </Button>
            <Button variant="primary" size="sm" onClick={() => setShowRestore(selectedVersion)}>
              <RotateCcw className="h-4 w-4 mr-1" />
              Restore
            </Button>
          </div>
        )}
      </div>

      <div className="space-y-2">
        {versions.map((v, i) => (
          <div
            key={v.id}
            className={`rounded-lg border p-4 cursor-pointer transition-colors ${
              selectedVersion === v.id
                ? 'border-primary-300 bg-primary-50'
                : 'border-gray-200 bg-white hover:border-gray-300'
            }`}
            onClick={() => setSelectedVersion(v.id)}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-500">
                  v{v.version}
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{v.label}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {v.createdBy} &middot; {timeAgo(v.createdAt)}
                  </p>
                </div>
              </div>
              <ChevronDown className={`h-4 w-4 text-gray-400 transition-transform ${selectedVersion === v.id ? 'rotate-180' : ''}`} />
            </div>
          </div>
        ))}
      </div>

      {showDiff && selectedVersion && (
        <VersionDiff
          versionId={selectedVersion}
          onClose={() => setShowDiff(false)}
        />
      )}

      <Modal
        open={!!showRestore}
        onOpenChange={() => setShowRestore(null)}
        title="Restore Version"
        description="This will replace the current project with this version. This action can be undone by restoring another version."
      >
        <div className="flex justify-end gap-3 mt-4">
          <Button variant="ghost" onClick={() => setShowRestore(null)}>Cancel</Button>
          <Button variant="danger" onClick={() => showRestore && handleRestore(showRestore)}>Restore</Button>
        </div>
      </Modal>
    </div>
  );
}
