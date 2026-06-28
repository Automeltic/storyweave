import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import { initializeDatabase } from './models/database';
import { requireAuth } from './middleware/auth';

import {
  createProject,
  getProject,
  listProjects,
  updateProject,
  deleteProject,
  searchProjects,
} from './controllers/projectController';
import {
  createScene,
  getScene,
  updateScene,
  deleteScene,
  listScenes,
} from './controllers/sceneController';
import {
  createBranch,
  updateBranch,
  deleteBranch,
  listBranches,
} from './controllers/branchController';
import {
  createCondition,
  updateCondition,
  deleteCondition,
  listConditions,
} from './controllers/conditionController';
import {
  createVariable,
  updateVariable,
  deleteVariable,
  listVariables,
} from './controllers/variableController';
import {
  createVersion,
  listVersions,
  getVersion,
  restoreVersion,
  diffVersions,
} from './controllers/versionController';
import {
  addCollaborator,
  removeCollaborator,
  updateCollaboratorRole,
  listCollaborators,
} from './controllers/collaboratorController';
import {
  createComment,
  listComments,
  deleteComment,
} from './controllers/commentController';
import {
  uploadMedia,
  deleteMedia,
  listMedia,
  upload,
} from './controllers/mediaController';

const app = express();
const PORT = parseInt(process.env.PORT || '4002', 10);

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json({ limit: '10mb' }));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'project-service', timestamp: new Date().toISOString() });
});

app.use('/api/projects', requireAuth);

app.post('/api/projects', createProject);
app.get('/api/projects/search', searchProjects);
app.get('/api/projects', listProjects);
app.get('/api/projects/:id', getProject);
app.patch('/api/projects/:id', updateProject);
app.delete('/api/projects/:id', deleteProject);

app.get('/api/projects/:projectId/scenes', listScenes);
app.post('/api/scenes', createScene);
app.get('/api/scenes/:id', getScene);
app.patch('/api/scenes/:id', updateScene);
app.delete('/api/scenes/:id', deleteScene);

app.get('/api/scenes/:sceneId/branches', listBranches);
app.post('/api/branches', createBranch);
app.patch('/api/branches/:id', updateBranch);
app.delete('/api/branches/:id', deleteBranch);

app.get('/api/conditions', listConditions);
app.post('/api/conditions', createCondition);
app.patch('/api/conditions/:id', updateCondition);
app.delete('/api/conditions/:id', deleteCondition);

app.get('/api/projects/:projectId/variables', listVariables);
app.post('/api/variables', createVariable);
app.patch('/api/variables/:id', updateVariable);
app.delete('/api/variables/:id', deleteVariable);

app.get('/api/versions/diff', diffVersions);
app.get('/api/projects/:projectId/versions', listVersions);
app.post('/api/versions', createVersion);
app.get('/api/versions/:id', getVersion);
app.post('/api/versions/:id/restore', restoreVersion);

app.get('/api/projects/:projectId/collaborators', listCollaborators);
app.post('/api/projects/:projectId/collaborators', addCollaborator);
app.patch('/api/projects/:projectId/collaborators/:userId', updateCollaboratorRole);
app.delete('/api/projects/:projectId/collaborators/:userId', removeCollaborator);

app.get('/api/comments', listComments);
app.post('/api/comments', createComment);
app.delete('/api/comments/:id', deleteComment);

app.get('/api/projects/:projectId/media', listMedia);
app.post('/api/media/upload', upload.single('file'), uploadMedia);
app.delete('/api/media/:id', deleteMedia);

app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  const status = err.statusCode || err.status || 500;
  res.status(status).json({
    error: err.message || 'Internal server error',
    code: err.code || 'INTERNAL_ERROR',
  });
});

async function start() {
  try {
    await initializeDatabase();
    app.listen(PORT, () => {
      console.log(`Project Service running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start project service:', err);
    process.exit(1);
  }
}

start();

export default app;
