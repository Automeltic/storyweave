import { useState } from 'react';
import { Download, FileText, Book, GitBranch, Feather, Globe, Code, Check } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { cn } from '../../lib/utils';

const formats = [
  { id: 'epub', label: 'EPUB', description: 'Standard ebook format', icon: <Book className="h-5 w-5" /> },
  { id: 'twine', label: 'Twine', description: 'Twine HTML format', icon: <GitBranch className="h-5 w-5" /> },
  { id: 'ink', label: 'Ink', description: 'Inklewriter format', icon: <Feather className="h-5 w-5" /> },
  { id: 'html', label: 'HTML', description: 'Standalone web page', icon: <Globe className="h-5 w-5" /> },
  { id: 'json', label: 'JSON', description: 'Raw project data', icon: <Code className="h-5 w-5" /> },
] as const;

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function ExportDialog({ open, onOpenChange }: ExportDialogProps) {
  const [selectedFormat, setSelectedFormat] = useState<string>('epub');
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);

  const handleExport = () => {
    setExporting(true);
    setProgress(0);
    const interval = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(interval);
          setExporting(false);
          setDone(true);
          return 100;
        }
        return p + 10;
      });
    }, 200);
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange} title="Export Project" description="Choose a format to export your story">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {formats.map((fmt) => (
            <button
              key={fmt.id}
              onClick={() => { setSelectedFormat(fmt.id); setDone(false); }}
              className={cn(
                'flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-all text-center',
                selectedFormat === fmt.id
                  ? 'border-primary-500 bg-primary-50'
                  : 'border-gray-200 hover:border-gray-300 bg-white',
              )}
            >
              <div className={cn('text-gray-400', selectedFormat === fmt.id && 'text-primary-600')}>
                {fmt.icon}
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">{fmt.label}</p>
                <p className="text-xs text-gray-500">{fmt.description}</p>
              </div>
            </button>
          ))}
        </div>

        {exporting && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm text-gray-600">
              <span>Exporting...</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 rounded-full bg-gray-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-primary-600 transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {done && (
          <div className="flex items-center gap-2 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            <Check className="h-4 w-4" />
            Export complete! Your file has been downloaded.
          </div>
        )}

        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="primary" onClick={handleExport} disabled={exporting} loading={exporting}>
            <Download className="h-4 w-4 mr-1" />
            Export
          </Button>
        </div>
      </div>
    </Modal>
  );
}
