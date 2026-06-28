import { memo } from 'react';
import { Handle, Position, type NodeProps } from 'reactflow';
import { cn } from '../../lib/utils';

function SceneNode({ data, selected }: NodeProps) {
  return (
    <div
      className={cn(
        'px-4 py-3 rounded-xl border-2 bg-white shadow-sm transition-shadow min-w-[160px]',
        selected ? 'border-primary-500 shadow-md ring-2 ring-primary-200' : 'border-gray-200 hover:shadow-md',
        data.isStart ? 'border-green-400 bg-green-50' : '',
      )}
    >
      <Handle type="target" position={Position.Top} className="!w-3 !h-3 !bg-primary-500 !border-2 !border-white" />
      <div className="text-center">
        {data.isStart && (
          <span className="inline-block px-2 py-0.5 mb-1 text-xs font-medium text-green-700 bg-green-100 rounded-full">
            Start
          </span>
        )}
        <p className="text-sm font-medium text-gray-900 truncate max-w-[140px]">{data.title}</p>
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-3 !h-3 !bg-primary-500 !border-2 !border-white"
      />
    </div>
  );
}

export default memo(SceneNode);
