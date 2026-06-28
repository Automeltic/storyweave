# StoryWeave

**Interactive Narrative Authoring Platform**

StoryWeave transforms the way authors craft interactive narratives. With an intuitive drag-and-drop storyboard, writers can define branching paths, embed multimedia, and set conditional logic, all while the platform auto-generates a clean JSON engine that runs in browsers or game engines.

Built on a micro-service architecture, StoryWeave supports real-time collaboration, version history, and instant previews, letting teams iterate quickly. It also offers export hooks for popular e-book formats and a plugin API so developers can extend its functionality to new storytelling mediums.

## Features

- **Drag-and-Drop Storyboard** — Visual node editor for scenes, branches, and connections using React Flow
- **Scene Editor** — Rich text editor (Tiptap/ProseMirror) with inline media, variables, and formatting
- **Branching Logic** — Simple and advanced condition builder (if variable X, go to scene Y)
- **JSON Engine Export** — Auto-generates a clean, versioned JSON schema consumable by any runtime
- **User Authentication** — Email/password and OAuth (Google, GitHub)
- **Project CRUD** — Create, list, delete, rename, and search projects
- **Real-Time Collaboration** — Multiple users edit the same project with conflict resolution
- **Version History** — Snapshot-based versioning with diff view and rollback
- **Instant Preview** — In-browser story player using the JSON engine
- **Media Upload & Embedding** — Images, audio, video stored in S3/MinIO
- **Conditional Logic** — Nested conditions, variable scoping, random/weighted branches
- **Export Formats** — EPUB, Twine, Ink, HTML, JSON
- **Plugin API** — Sandboxed JavaScript plugins for custom logic and UI extensions
- **Full-Text Search** — Elasticsearch-powered search across projects
- **Templates** — Pre-built story starters (Choose Your Own Adventure, etc.)
- **Analytics Dashboard** — Track story completion rates, popular branches, user engagement

## Architecture

```
┌─────────────┐  ┌──────────────────┐  ┌──────────────┐
│  Browser    │  │  Story Preview   │  │  Collab SPA  │
│  (React)    │  │  (Story Player)  │  │  (Socket.IO) │
└──────┬──────┘  └────────┬─────────┘  └──────┬───────┘
       │                 │                    │
       └─────────────────┼────────────────────┘
                         │
              ┌──────────▼──────────┐
              │    API Gateway      │
              │  (Express + GraphQL)│
              │  Rate Limiting, JWT │
              └──┬──┬──┬──┬──┬──┬──┘
                 │  │  │  │  │  │
    ┌────────────┘  │  │  │  │  └────────────┐
    │               │  │  │  └────────────┐   │
    ▼               ▼  ▼  ▼               ▼   ▼
┌─────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐
│  Auth   │  │  Project │  │  Story   │  │  Export  │
│ Service │  │  Service │  │  Engine  │  │  Service │
│ :4001   │  │  :4002   │  │  :4003   │  │  :4005   │
└─────────┘  └──────────┘  └──────────┘  └──────────┘
    │               │           │              │
    ▼               ▼           ▼              ▼
┌─────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐
│  Collab │  │  Plugin  │  │  Notif.  │  │  Data    │
│ Service │  │  Service │  │  Service │  │  Layer   │
│ :4004   │  │  :4006   │  │  :4007   │  │          │
└─────────┘  └──────────┘  └──────────┘  └──┬───────┘
                                             │
                    ┌────────────────────────┼──────────┐
                    │                        │          │
                    ▼                        ▼          ▼
              ┌──────────┐            ┌──────────┐ ┌──────────┐
              │PostgreSQL│            │  Redis   │ │  S3 /    │
              │ (Primary)│            │ (Cache)  │ │  MinIO   │
              └──────────┘            └──────────┘ └──────────┘
```

### Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Tailwind CSS, dnd-kit, React Flow |
| Backend | Node.js 20, Express.js, NestJS-style microservices |
| Database | PostgreSQL (primary), Redis (caching/session/pub-sub) |
| Message Queue | RabbitMQ (async tasks, export, versioning) |
| Search | Elasticsearch (full-text search) |
| Storage | AWS S3 / MinIO (media assets, exported files) |
| Auth | OAuth 2.0 (Google, GitHub), JWT + refresh tokens |
| Real-Time | WebSocket / Socket.IO (collaboration, preview) |
| CI/CD | GitHub Actions, Docker, Kubernetes |
| Monitoring | Prometheus, Grafana, ELK Stack, Sentry |

## Getting Started

### Prerequisites

- Node.js 20+
- Docker and Docker Compose
- npm

### Quick Start (Development)

```bash
# Clone the repository
git clone https://github.com/your-org/storyweave.git
cd storyweave

# Copy environment file
cp .env.example .env

# Install dependencies
npm install

# Build shared package
npm run build -w packages/shared

# Start infrastructure services (PostgreSQL, Redis, RabbitMQ, MinIO, Elasticsearch)
docker-compose up -d postgres redis rabbitmq minio elasticsearch

# Start all microservices and frontend
npm run dev
```

The frontend will be available at http://localhost:5173 and the API gateway at http://localhost:4000.

### Docker Compose (Full Stack)

```bash
# Build and start all services
docker-compose up --build -d

# View logs
docker-compose logs -f
```

### Environment Variables

See `.env.example` for all available configuration options. Key variables:

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `RABBITMQ_URL` | RabbitMQ connection string |
| `JWT_SECRET` | JWT signing secret |
| `JWT_REFRESH_SECRET` | JWT refresh token secret |
| `S3_ENDPOINT` | S3-compatible storage endpoint |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GITHUB_CLIENT_ID` | GitHub OAuth client ID |

## Project Structure

```
storyweave/
├── packages/
│   └── shared/              # Shared types, validators, utilities
├── services/
│   ├── api-gateway/         # API Gateway (Express + GraphQL + WebSocket)
│   ├── auth-service/        # Authentication & Authorization
│   ├── project-service/     # Project CRUD, scenes, branches, versions
│   ├── story-engine-service/ # Story JSON generation, condition evaluation
│   ├── collaboration-service/ # Real-time collaboration, presence, conflict resolution
│   ├── export-service/      # Export to EPUB, Twine, Ink, HTML, JSON
│   ├── plugin-service/      # Plugin management, sandboxed execution
│   └── notification-service/ # Email and in-app notifications
├── frontend/                # React SPA
├── infra/
│   ├── k8s/                 # Kubernetes manifests (base, staging, production)
│   ├── terraform/           # Infrastructure as Code
│   └── scripts/             # Utility scripts
└── .github/workflows/       # CI/CD pipelines
```

## API

### GraphQL Endpoint

The primary API is GraphQL at `/graphql`:

```graphql
# Get current user and their projects
query {
  me {
    id
    email
    displayName
    projects {
      id
      title
      description
      scenes { id title }
    }
  }
}

# Create a new scene
mutation {
  createScene(projectId: "...", title: "Chapter 1") {
    id
    title
    positionX
    positionY
  }
}
```

### REST Endpoints

- `POST /api/upload` — File upload (multipart/form-data)
- `POST /api/export` — Start export job
- `GET /api/export/:jobId` — Check export status

## Testing

```bash
# Run all tests
npm test

# Run frontend tests
npm run test:frontend

# Run e2e tests
npm run test:e2e
```

## Deployment

### Kubernetes

```bash
# Apply base configuration
kubectl apply -k infra/k8s/base

# Apply staging overlay
kubectl apply -k infra/k8s/staging

# Apply production overlay
kubectl apply -k infra/k8s/production
```

### Monitoring

- **Metrics**: Prometheus + Grafana (available at :3000)
- **Logs**: ELK Stack (Elasticsearch :9200, Kibana :5601)
- **Errors**: Sentry integration

## License

MIT
