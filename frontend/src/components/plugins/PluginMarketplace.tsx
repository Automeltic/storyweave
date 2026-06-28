import { useState } from 'react';
import { Puzzle, Download, Check, X, ExternalLink } from 'lucide-react';
import { Button } from '../ui/Button';
import { cn } from '../../lib/utils';
import type { Plugin } from '../../types';

const mockPlugins: Plugin[] = [
  { id: 'p1', name: 'Analytics', description: 'Track story completion rates and popular branches', version: '1.0.0', author: 'StoryWeave', enabled: true, installed: true },
  { id: 'p2', name: 'Twine Importer', description: 'Import stories from Twine HTML format', version: '0.9.0', author: 'Community', enabled: false, installed: true },
  { id: 'p3', name: 'Ink Exporter', description: 'Export stories to Inklewriter Ink format', version: '1.2.0', author: 'StoryWeave', enabled: false, installed: false },
  { id: 'p4', name: 'Spell Check', description: 'Built-in spell checker for scene content', version: '0.1.0', author: 'Community', enabled: false, installed: false },
  { id: 'p5', name: 'Version Diff', description: 'Enhanced visual diff between versions', version: '1.0.0', author: 'StoryWeave', enabled: true, installed: true },
];

export default function PluginMarketplace() {
  const [plugins, setPlugins] = useState(mockPlugins);

  const togglePlugin = (id: string) => {
    setPlugins((prev) => prev.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p)));
  };

  const installPlugin = (id: string) => {
    setPlugins((prev) => prev.map((p) => (p.id === id ? { ...p, installed: true, enabled: true } : p)));
  };

  const uninstallPlugin = (id: string) => {
    setPlugins((prev) => prev.map((p) => (p.id === id ? { ...p, installed: false, enabled: false } : p)));
  };

  return (
    <div className="max-w-3xl mx-auto py-6 space-y-6">
      <div className="flex items-center gap-2">
        <Puzzle className="h-5 w-5 text-gray-400" />
        <h2 className="text-lg font-semibold text-gray-900">Plugin Marketplace</h2>
      </div>

      <div className="space-y-3">
        {plugins.map((plugin) => (
          <div
            key={plugin.id}
            className={cn(
              'flex items-start gap-4 rounded-lg border p-4',
              plugin.enabled ? 'border-primary-200 bg-primary-50/30' : 'border-gray-200 bg-white',
            )}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100">
              <Puzzle className="h-5 w-5 text-gray-500" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-medium text-gray-900">{plugin.name}</h3>
                <span className="text-xs text-gray-400">v{plugin.version}</span>
                {plugin.enabled && (
                  <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">Active</span>
                )}
              </div>
              <p className="text-sm text-gray-500 mt-0.5">{plugin.description}</p>
              <p className="text-xs text-gray-400 mt-1">by {plugin.author}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {plugin.installed ? (
                <>
                  <Button
                    variant={plugin.enabled ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => togglePlugin(plugin.id)}
                  >
                    {plugin.enabled ? 'Disable' : 'Enable'}
                  </Button>
                  <button
                    onClick={() => uninstallPlugin(plugin.id)}
                    className="rounded-lg p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </>
              ) : (
                <Button variant="primary" size="sm" onClick={() => installPlugin(plugin.id)}>
                  <Download className="h-4 w-4 mr-1" />
                  Install
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
