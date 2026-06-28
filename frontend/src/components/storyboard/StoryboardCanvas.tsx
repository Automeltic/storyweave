import React, { useCallback, useRef, useState, useEffect } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  type Connection,
  type Node,
  type Edge,
  type NodeMouseHandler,
  ReactFlowProvider,
  type ReactFlowInstance,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useNavigate, useParams } from 'react-router-dom';
import { useProjectStore } from '../../stores/projectStore';
import SceneNode from './SceneNode';
import BranchEdge from './BranchEdge';
import Toolbar from './Toolbar';

const nodeTypes = { sceneNode: SceneNode };
const edgeTypes = { branchEdge: BranchEdge };

export default function StoryboardCanvas() {
  const { id: projectId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [reactFlowInstance, setReactFlowInstance] = useState<ReactFlowInstance | null>(null);

  const { scenes, branches, addScene, removeScene, addBranch, removeBranch, updateScene } = useProjectStore();

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  useEffect(() => {
    setNodes(
      scenes.map((s) => ({
        id: s.id,
        type: 'sceneNode',
        position: s.position,
        data: { title: s.title, isStart: s.isStart, sceneId: s.id },
      })),
    );
  }, [scenes, setNodes]);

  useEffect(() => {
    setEdges(
      branches.map((b) => ({
        id: b.id,
        source: b.sourceSceneId,
        target: b.targetSceneId,
        type: 'branchEdge',
        data: { label: b.label, condition: b.condition },
        animated: true,
      })),
    );
  }, [branches, setEdges]);

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      const existing = branches.find(
        (b) => b.sourceSceneId === connection.source && b.targetSceneId === connection.target,
      );
      if (existing) return;
      addBranch({
        projectId: projectId ?? '',
        sourceSceneId: connection.source,
        targetSceneId: connection.target,
        label: 'Continue',
        order: branches.length,
      });
    },
    [addBranch, branches, projectId],
  );

  const onNodeClick: NodeMouseHandler = useCallback(
    (_event, node) => {
      navigate(`/project/${projectId}/scene/${node.id}`);
    },
    [navigate, projectId],
  );

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      if (!reactFlowInstance) return;
      const position = reactFlowInstance.screenToFlowPosition({ x: event.clientX, y: event.clientY });
      const newScene = addScene({ projectId: projectId ?? '', position });
      setNodes((nds) => [
        ...nds,
        {
          id: newScene.id,
          type: 'sceneNode',
          position,
          data: { title: newScene.title, isStart: newScene.isStart, sceneId: newScene.id },
        },
      ]);
    },
    [reactFlowInstance, addScene, projectId, setNodes],
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDeleteSelected = useCallback(() => {
    const selectedNodes = nodes.filter((n) => n.selected);
    const selectedEdges = edges.filter((e) => e.selected);
    selectedNodes.forEach((n) => removeScene(n.id));
    selectedEdges.forEach((e) => removeBranch(e.id));
  }, [nodes, edges, removeScene, removeBranch]);

  const handleAddScene = useCallback(() => {
    if (!reactFlowInstance) return;
    const center = reactFlowInstance.getViewport();
    const position = { x: center.x + 200, y: center.y + 200 };
    const newScene = addScene({ projectId: projectId ?? '', position });
    setNodes((nds) => [
      ...nds,
      {
        id: newScene.id,
        type: 'sceneNode',
        position,
        data: { title: newScene.title, isStart: newScene.isStart, sceneId: newScene.id },
      },
    ]);
  }, [reactFlowInstance, addScene, projectId, setNodes]);

  const handleNodeDragStop = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      updateScene(node.id, { position: node.position as { x: number; y: number } });
    },
    [updateScene],
  );

  return (
    <div className="flex flex-col h-full">
      <Toolbar onAddScene={handleAddScene} onDelete={handleDeleteSelected} />
      <div ref={reactFlowWrapper} className="flex-1" onDrop={onDrop} onDragOver={onDragOver}>
        <ReactFlowProvider>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            onNodeDragStop={handleNodeDragStop}
            onInit={setReactFlowInstance}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            fitView
            deleteKeyCode="Delete"
            selectionKeyCode="Shift"
            multiSelectionKeyCode="Control"
          >
            <Background color="#e5e7eb" gap={20} />
            <Controls />
            <MiniMap
              nodeStrokeColor="#3b82f6"
              nodeColor={(n) => (n.data?.isStart ? '#dbeafe' : '#f3f4f6')}
              maskColor="rgba(0,0,0,0.1)"
            />
          </ReactFlow>
        </ReactFlowProvider>
      </div>
    </div>
  );
}
