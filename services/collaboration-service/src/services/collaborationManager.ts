export class CollaborationManager {
  private projectUsers: Map<string, Map<string, string>> = new Map();
  private userProjects: Map<string, Set<string>> = new Map();

  joinProject(projectId: string, userId: string, socketId: string): Set<string> {
    if (!this.projectUsers.has(projectId)) {
      this.projectUsers.set(projectId, new Map());
    }
    const users = this.projectUsers.get(projectId)!;
    users.set(userId, socketId);

    if (!this.userProjects.has(userId)) {
      this.userProjects.set(userId, new Set());
    }
    this.userProjects.get(userId)!.add(projectId);

    return new Set(users.keys());
  }

  leaveProject(projectId: string, userId: string, socketId: string): void {
    const users = this.projectUsers.get(projectId);
    if (users) {
      if (users.get(userId) === socketId) {
        users.delete(userId);
      }
      if (users.size === 0) {
        this.projectUsers.delete(projectId);
      }
    }

    const projects = this.userProjects.get(userId);
    if (projects) {
      projects.delete(projectId);
      if (projects.size === 0) {
        this.userProjects.delete(userId);
      }
    }
  }

  handleSceneUpdate(projectId: string, userId: string, sceneData: any): void {
    const users = this.projectUsers.get(projectId);
    if (!users) {
      throw new Error(`Project ${projectId} not found`);
    }
    if (!users.has(userId)) {
      throw new Error(`User ${userId} is not in project ${projectId}`);
    }
  }

  handleCursorMove(projectId: string, userId: string, position: { line: number; ch: number } | null): void {
    const users = this.projectUsers.get(projectId);
    if (!users) {
      throw new Error(`Project ${projectId} not found`);
    }
    if (!users.has(userId)) {
      throw new Error(`User ${userId} is not in project ${projectId}`);
    }
  }

  getProjectUsers(projectId: string): Set<string> {
    const users = this.projectUsers.get(projectId);
    return users ? new Set(users.keys()) : new Set();
  }

  getUserProjects(userId: string): string[] {
    const projects = this.userProjects.get(userId);
    return projects ? Array.from(projects) : [];
  }
}
