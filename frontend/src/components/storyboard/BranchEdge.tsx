import { memo } from 'react';
import { BaseEdge, getBezierPath, type EdgeProps } from 'reactflow';

function BranchEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
}: EdgeProps) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: selected ? '#3b82f6' : '#9ca3af',
          strokeWidth: selected ? 2.5 : 2,
        }}
      />
      {data?.label && (
        <foreignObject
          width={120}
          height={28}
          x={labelX - 60}
          y={labelY - 14}
          className="overflow-visible"
        >
          <div className="flex items-center justify-center">
            <span
              className="px-2 py-0.5 text-xs font-medium bg-white border border-gray-200 rounded-full shadow-sm"
              style={{ color: selected ? '#3b82f6' : '#6b7280' }}
            >
              {data.label}
            </span>
          </div>
        </foreignObject>
      )}
    </>
  );
}

export default memo(BranchEdge);
