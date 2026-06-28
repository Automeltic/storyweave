import { buildSchema } from 'graphql';

export const typeDefs = `
  type User {
    id: ID!
    email: String!
    username: String!
    displayName: String
    avatarUrl: String
    role: String!
    createdAt: String!
    updatedAt: String!
  }

  type Project {
    id: ID!
    title: String!
    description: String
    coverImageUrl: String
    owner: User!
    collaborators: [Collaborator!]!
    scenes: [Scene!]!
    branches: [Branch!]!
    variables: [Variable!]!
    mediaAssets: [MediaAsset!]!
    createdAt: String!
    updatedAt: String!
  }

  type Collaborator {
    id: ID!
    user: User!
    role: String!
    joinedAt: String!
  }

  type Scene {
    id: ID!
    projectId: ID!
    title: String!
    content: String!
    branchId: ID
    order: Int!
    conditions: [Condition!]!
    versions: [Version!]!
    createdAt: String!
    updatedAt: String!
  }

  type Branch {
    id: ID!
    projectId: ID!
    name: String!
    description: String
    parentBranchId: ID
    isDefault: Boolean!
    scenes: [Scene!]!
    createdAt: String!
    updatedAt: String!
  }

  type Condition {
    id: ID!
    sceneId: ID!
    variableId: ID!
    operator: String!
    value: String!
    targetSceneId: ID
    createdAt: String!
    updatedAt: String!
  }

  type Variable {
    id: ID!
    projectId: ID!
    name: String!
    type: String!
    defaultValue: String
    description: String
    createdAt: String!
    updatedAt: String!
  }

  type MediaAsset {
    id: ID!
    projectId: ID!
    filename: String!
    url: String!
    mimeType: String!
    size: Int!
    uploadedBy: User!
    createdAt: String!
  }

  type Version {
    id: ID!
    sceneId: ID!
    content: String!
    label: String
    createdBy: User!
    createdAt: String!
  }

  type Comment {
    id: ID!
    sceneId: ID!
    userId: ID!
    user: User!
    content: String!
    resolved: Boolean!
    createdAt: String!
    updatedAt: String!
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  type Query {
    me: User
    project(id: ID!): Project
    projects(limit: Int, offset: Int): [Project!]!
    searchProjects(query: String!, limit: Int, offset: Int): [Project!]!
  }

  type Mutation {
    signup(email: String!, username: String!, password: String!): AuthPayload!
    login(email: String!, password: String!): AuthPayload!
    loginWithOAuth(provider: String!, code: String!): AuthPayload!

    createProject(title: String!, description: String): Project!
    updateProject(id: ID!, title: String, description: String, coverImageUrl: String): Project!
    deleteProject(id: ID!): Boolean!

    addCollaborator(projectId: ID!, userId: ID!, role: String!): Collaborator!
    removeCollaborator(projectId: ID!, userId: ID!): Boolean!

    createScene(projectId: ID!, title: String!, content: String!, branchId: ID, order: Int): Scene!
    updateScene(id: ID!, title: String, content: String, order: Int): Scene!
    deleteScene(id: ID!): Boolean!

    createBranch(projectId: ID!, name: String!, description: String, parentBranchId: ID): Branch!
    updateBranch(id: ID!, name: String, description: String): Branch!
    deleteBranch(id: ID!): Boolean!

    createCondition(sceneId: ID!, variableId: ID!, operator: String!, value: String!, targetSceneId: ID): Condition!
    updateCondition(id: ID!, operator: String, value: String, targetSceneId: ID): Condition!
    deleteCondition(id: ID!): Boolean!

    createVariable(projectId: ID!, name: String!, type: String!, defaultValue: String, description: String): Variable!
    updateVariable(id: ID!, name: String, type: String, defaultValue: String, description: String): Variable!
    deleteVariable(id: ID!): Boolean!

    createVersion(sceneId: ID!, content: String!, label: String): Version!
    restoreVersion(id: ID!): Scene!

    uploadMedia(projectId: ID!, filename: String!, mimeType: String!, size: Int!, url: String!): MediaAsset!
    deleteMedia(id: ID!): Boolean!
  }

  type Subscription {
    projectUpdated(projectId: ID!): Project
    sceneUpdated(projectId: ID!, sceneId: ID!): Scene
    collaboratorJoined(projectId: ID!): Collaborator
  }
`;

export const schema = buildSchema(typeDefs);
