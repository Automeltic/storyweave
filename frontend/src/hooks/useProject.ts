import { useCallback } from 'react';
import { useAuthStore } from '../stores/authStore';

export function useProject() {
  const { token } = useAuthStore();

  const getProject = useCallback(async (projectId: string) => {
    const res = await fetch(`/api/projects/${projectId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to fetch project');
    return res.json();
  }, [token]);

  const createProject = useCallback(async (data: { title: string; description?: string }) => {
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create project');
    return res.json();
  }, [token]);

  const updateProject = useCallback(async (projectId: string, data: Record<string, unknown>) => {
    const res = await fetch(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update project');
    return res.json();
  }, [token]);

  const deleteProject = useCallback(async (projectId: string) => {
    const res = await fetch(`/api/projects/${projectId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to delete project');
  }, [token]);

  const listProjects = useCallback(async () => {
    const res = await fetch('/api/projects', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to list projects');
    return res.json();
  }, [token]);

  return { getProject, createProject, updateProject, deleteProject, listProjects };
}
