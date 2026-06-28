import { useCallback } from 'react';
import { useAuthStore } from '../stores/authStore';
import { useProjectStore, type Scene } from '../stores/projectStore';

export function useScenes() {
  const { token } = useAuthStore();
  const { scenes, setScenes, addScene, updateScene, removeScene } = useProjectStore();

  const fetchScenes = useCallback(async (projectId: string) => {
    const res = await fetch(`/api/projects/${projectId}/scenes`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to fetch scenes');
    const data = await res.json();
    setScenes(data);
    return data;
  }, [token, setScenes]);

  const createScene = useCallback(async (projectId: string, data: Partial<Scene>) => {
    const res = await fetch(`/api/projects/${projectId}/scenes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create scene');
    const scene = await res.json();
    addScene(scene);
    return scene;
  }, [token, addScene]);

  const editScene = useCallback(async (sceneId: string, data: Partial<Scene>) => {
    const res = await fetch(`/api/scenes/${sceneId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update scene');
    const scene = await res.json();
    updateScene(sceneId, scene);
    return scene;
  }, [token, updateScene]);

  const deleteScene = useCallback(async (sceneId: string) => {
    const res = await fetch(`/api/scenes/${sceneId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to delete scene');
    removeScene(sceneId);
  }, [token, removeScene]);

  return { scenes, fetchScenes, createScene, editScene, deleteScene };
}
