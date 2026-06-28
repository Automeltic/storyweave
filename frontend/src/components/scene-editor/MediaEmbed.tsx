import { useState } from 'react';
import { Image, Music, Video, Plus, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { cn } from '../../lib/utils';

interface MediaItem {
  type: 'image' | 'audio' | 'video';
  url: string;
  alt?: string;
}

interface MediaEmbedProps {
  media: MediaItem[];
  onAdd: (item: MediaItem) => void;
  onRemove: (index: number) => void;
}

const mediaTypes = [
  { type: 'image' as const, icon: Image, label: 'Image' },
  { type: 'audio' as const, icon: Music, label: 'Audio' },
  { type: 'video' as const, icon: Video, label: 'Video' },
];

export default function MediaEmbed({ media, onAdd, onRemove }: MediaEmbedProps) {
  const [showForm, setShowForm] = useState(false);
  const [mediaType, setMediaType] = useState<'image' | 'audio' | 'video'>('image');
  const [url, setUrl] = useState('');
  const [alt, setAlt] = useState('');

  const handleAdd = () => {
    if (!url) return;
    onAdd({ type: mediaType, url, alt: alt || undefined });
    setUrl('');
    setAlt('');
    setShowForm(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-gray-700">Media</label>
        <Button variant="ghost" size="sm" onClick={() => setShowForm(!showForm)}>
          <Plus className="h-4 w-4 mr-1" />
          Add Media
        </Button>
      </div>

      {showForm && (
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 space-y-3">
          <div className="flex gap-2">
            {mediaTypes.map((mt) => (
              <button
                key={mt.type}
                onClick={() => setMediaType(mt.type)}
                className={cn(
                  'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                  mediaType === mt.type
                    ? 'bg-primary-100 text-primary-700'
                    : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50',
                )}
              >
                <mt.icon className="h-3.5 w-3.5" />
                {mt.label}
              </button>
            ))}
          </div>
          <Input label="URL" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
          {mediaType === 'image' && (
            <Input label="Alt text" value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="Image description" />
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={handleAdd} disabled={!url}>Add</Button>
          </div>
        </div>
      )}

      {media.length > 0 && (
        <div className="space-y-2">
          {media.map((item, i) => (
            <div key={i} className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-3">
              {item.type === 'image' && <Image className="h-5 w-5 text-blue-500 shrink-0" />}
              {item.type === 'audio' && <Music className="h-5 w-5 text-green-500 shrink-0" />}
              {item.type === 'video' && <Video className="h-5 w-5 text-purple-500 shrink-0" />}
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-700 truncate">{item.url}</p>
                {item.alt && <p className="text-xs text-gray-400 truncate">{item.alt}</p>}
              </div>
              <button
                onClick={() => onRemove(i)}
                className="rounded p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
