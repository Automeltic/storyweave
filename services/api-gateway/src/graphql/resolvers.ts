import { GraphQLResolveInfo } from 'graphql';

const SERVICE_URLS: Record<string, string> = {
  auth: process.env.AUTH_SERVICE_URL || 'http://localhost:4001',
  projects: process.env.PROJECT_SERVICE_URL || 'http://localhost:4002',
  story: process.env.STORY_ENGINE_SERVICE_URL || 'http://localhost:4003',
  export: process.env.EXPORT_SERVICE_URL || 'http://localhost:4005',
  plugins: process.env.PLUGIN_SERVICE_URL || 'http://localhost:4006',
  notifications: process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:4007',
};

async function serviceFetch(service: string, path: string, options: RequestInit = {}): Promise<any> {
  const url = `${SERVICE_URLS[service]}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Service ${service} returned ${res.status}: ${body}`);
  }
  return res.json();
}

function getAuthHeaders(ctx: any): Record<string, string> {
  if (ctx && ctx.req && ctx.req.headers && ctx.req.headers.authorization) {
    return { Authorization: ctx.req.headers.authorization };
  }
  return {};
}

export const resolvers = {
  Query: {
    me: async (_parent: any, _args: any, ctx: any, _info: GraphQLResolveInfo) => {
      const headers = getAuthHeaders(ctx);
      return serviceFetch('auth', '/graphql/me', { headers });
    },
    project: async (_parent: any, args: { id: string }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      return serviceFetch('projects', `/graphql/project/${args.id}`, { headers });
    },
    projects: async (_parent: any, args: { limit?: number; offset?: number }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      const params = new URLSearchParams();
      if (args.limit) params.set('limit', String(args.limit));
      if (args.offset) params.set('offset', String(args.offset));
      return serviceFetch('projects', `/graphql/projects?${params}`, { headers });
    },
    searchProjects: async (_parent: any, args: { query: string; limit?: number; offset?: number }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      const params = new URLSearchParams({ query: args.query });
      if (args.limit) params.set('limit', String(args.limit));
      if (args.offset) params.set('offset', String(args.offset));
      return serviceFetch('projects', `/graphql/projects/search?${params}`, { headers });
    },
  },

  Mutation: {
    signup: async (_parent: any, args: { email: string; username: string; password: string }) => {
      return serviceFetch('auth', '/graphql/signup', {
        method: 'POST',
        body: JSON.stringify(args),
      });
    },
    login: async (_parent: any, args: { email: string; password: string }) => {
      return serviceFetch('auth', '/graphql/login', {
        method: 'POST',
        body: JSON.stringify(args),
      });
    },
    loginWithOAuth: async (_parent: any, args: { provider: string; code: string }) => {
      return serviceFetch('auth', '/graphql/oauth', {
        method: 'POST',
        body: JSON.stringify(args),
      });
    },
    createProject: async (_parent: any, args: { title: string; description?: string }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      return serviceFetch('projects', '/graphql/projects', {
        method: 'POST',
        headers,
        body: JSON.stringify(args),
      });
    },
    updateProject: async (_parent: any, args: { id: string; title?: string; description?: string; coverImageUrl?: string }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      return serviceFetch('projects', `/graphql/projects/${args.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(args),
      });
    },
    deleteProject: async (_parent: any, args: { id: string }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      await serviceFetch('projects', `/graphql/projects/${args.id}`, {
        method: 'DELETE',
        headers,
      });
      return true;
    },
    addCollaborator: async (_parent: any, args: { projectId: string; userId: string; role: string }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      return serviceFetch('projects', `/graphql/projects/${args.projectId}/collaborators`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ userId: args.userId, role: args.role }),
      });
    },
    removeCollaborator: async (_parent: any, args: { projectId: string; userId: string }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      await serviceFetch('projects', `/graphql/projects/${args.projectId}/collaborators/${args.userId}`, {
        method: 'DELETE',
        headers,
      });
      return true;
    },
    createScene: async (_parent: any, args: { projectId: string; title: string; content: string; branchId?: string; order?: number }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      return serviceFetch('story', '/graphql/scenes', {
        method: 'POST',
        headers,
        body: JSON.stringify(args),
      });
    },
    updateScene: async (_parent: any, args: { id: string; title?: string; content?: string; order?: number }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      return serviceFetch('story', `/graphql/scenes/${args.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(args),
      });
    },
    deleteScene: async (_parent: any, args: { id: string }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      await serviceFetch('story', `/graphql/scenes/${args.id}`, {
        method: 'DELETE',
        headers,
      });
      return true;
    },
    createBranch: async (_parent: any, args: { projectId: string; name: string; description?: string; parentBranchId?: string }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      return serviceFetch('story', '/graphql/branches', {
        method: 'POST',
        headers,
        body: JSON.stringify(args),
      });
    },
    updateBranch: async (_parent: any, args: { id: string; name?: string; description?: string }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      return serviceFetch('story', `/graphql/branches/${args.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(args),
      });
    },
    deleteBranch: async (_parent: any, args: { id: string }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      await serviceFetch('story', `/graphql/branches/${args.id}`, {
        method: 'DELETE',
        headers,
      });
      return true;
    },
    createCondition: async (_parent: any, args: { sceneId: string; variableId: string; operator: string; value: string; targetSceneId?: string }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      return serviceFetch('story', '/graphql/conditions', {
        method: 'POST',
        headers,
        body: JSON.stringify(args),
      });
    },
    updateCondition: async (_parent: any, args: { id: string; operator?: string; value?: string; targetSceneId?: string }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      return serviceFetch('story', `/graphql/conditions/${args.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(args),
      });
    },
    deleteCondition: async (_parent: any, args: { id: string }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      await serviceFetch('story', `/graphql/conditions/${args.id}`, {
        method: 'DELETE',
        headers,
      });
      return true;
    },
    createVariable: async (_parent: any, args: { projectId: string; name: string; type: string; defaultValue?: string; description?: string }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      return serviceFetch('story', '/graphql/variables', {
        method: 'POST',
        headers,
        body: JSON.stringify(args),
      });
    },
    updateVariable: async (_parent: any, args: { id: string; name?: string; type?: string; defaultValue?: string; description?: string }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      return serviceFetch('story', `/graphql/variables/${args.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify(args),
      });
    },
    deleteVariable: async (_parent: any, args: { id: string }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      await serviceFetch('story', `/graphql/variables/${args.id}`, {
        method: 'DELETE',
        headers,
      });
      return true;
    },
    createVersion: async (_parent: any, args: { sceneId: string; content: string; label?: string }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      return serviceFetch('story', '/graphql/versions', {
        method: 'POST',
        headers,
        body: JSON.stringify(args),
      });
    },
    restoreVersion: async (_parent: any, args: { id: string }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      return serviceFetch('story', `/graphql/versions/${args.id}/restore`, {
        method: 'POST',
        headers,
      });
    },
    uploadMedia: async (_parent: any, args: { projectId: string; filename: string; mimeType: string; size: number; url: string }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      return serviceFetch('projects', '/graphql/media', {
        method: 'POST',
        headers,
        body: JSON.stringify(args),
      });
    },
    deleteMedia: async (_parent: any, args: { id: string }, ctx: any) => {
      const headers = getAuthHeaders(ctx);
      await serviceFetch('projects', `/graphql/media/${args.id}`, {
        method: 'DELETE',
        headers,
      });
      return true;
    },
  },
};
