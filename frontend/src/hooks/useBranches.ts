import { useCallback } from 'react';
import { useAuthStore } from '../stores/authStore';
import { useProjectStore, type Branch } from '../stores/projectStore';

export function useBranches() {
  const { token } = useAuthStore();
  const { branches, setBranches, addBranch, updateBranch, removeBranch } = useProjectStore();

  const fetchBranches = useCallback(async (projectId: string) => {
    const res = await fetch(`/api/projects/${projectId}/branches`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to fetch branches');
    const data = await res.json();
    setBranches(data);
    return data;
  }, [token, setBranches]);

  const createBranch = useCallback(async (projectId: string, data: Partial<Branch>) => {
    const res = await fetch(`/api/projects/${projectId}/branches`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create branch');
    const branch = await res.json();
    addBranch(branch);
    return branch;
  }, [token, addBranch]);

  const editBranch = useCallback(async (branchId: string, data: Partial<Branch>) => {
    const res = await fetch(`/api/branches/${branchId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update branch');
    const branch = await res.json();
    updateBranch(branchId, branch);
    return branch;
  }, [token, updateBranch]);

  const deleteBranch = useCallback(async (branchId: string) => {
    const res = await fetch(`/api/branches/${branchId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Failed to delete branch');
    removeBranch(branchId);
  }, [token, removeBranch]);

  return { branches, fetchBranches, createBranch, editBranch, deleteBranch };
}
