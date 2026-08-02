# Collaborative Code Editor Monorepo

Welcome to the **Collaborative Code Editor** project! This is a production-grade, containerized full-stack application designed to support real-time code sharing, collaboration, and high-performance execution.

This codebase contains the initial setup scaffold and infrastructure configuration.

---

## 🚀 Tech Stack

### Frontend
- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript (Strict Mode)
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **Data Fetching**: React Query (TanStack Query)
- **Form Management**: React Hook Form + Zod
- **Real-time Engine**: Socket.IO Client (Architecture-Ready)
- **Code Editor Wrapper**: Monaco Editor (`@monaco-editor/react`)

### Backend
- **Framework**: Spring Boot 3.3.4 (Java 21)
- **Build System**: Maven (with Maven Wrapper)
- **Security**: Spring Security (stateless JWT architecture-ready configuration)
- **Persistence**: Spring Data JPA + PostgreSQL
- **Caching**: Redis
- **APIs & Docs**: Springdoc OpenAPI (Swagger UI) + Actuator

### Infrastructure & Dev Tools
- **Containerization**: Docker & Docker Compose
- **Linting & Code Quality**: ESLint, Prettier (Frontend); Checkstyle (Backend)
- **CI/CD Pipeline**: GitHub Actions

---

## 📁 Repository Structure

```text
collaborative-code-editor/
│
├── frontend/                     # Next.js Application
│   ├── app/                      # Next.js App Router (Layouts and Pages)
│   ├── components/               # UI components (.gitkeep placeholder)
│   ├── hooks/                    # Custom react hooks (.gitkeep placeholder)
│   ├── lib/                      # Configuration clients (.gitkeep placeholder)
│   ├── services/                 # API connection logic (.gitkeep placeholder)
│   ├── store/                    # State management (Zustand) (.gitkeep placeholder)
│   ├── types/                    # TypeScript interfaces (.gitkeep placeholder)
│   ├── styles/                   # Styles and custom overlays (.gitkeep placeholder)
│   ├── public/                   # Static assets (.gitkeep placeholder)
│   ├── .env.local.example        # Environment variable template
│   ├── Dockerfile                # Multi-stage docker configuration
│   └── package.json              # NPM dependencies
│
├── backend/                      # Spring Boot Maven Application
│   ├── src/main/java/com/project/editor/
│   │   ├── config/               # Spring configurations (Redis, CORS, etc.)
│   │   ├── controllers/          # Rest API controllers (Healthcheck)
│   │   ├── services/             # Business Logic (.gitkeep placeholder)
│   │   ├── repositories/         # Database repositories (.gitkeep placeholder)
│   │   ├── entities/             # Database entity models (.gitkeep placeholder)
│   │   ├── dto/                  # Data Transfer Objects (.gitkeep placeholder)
│   │   ├── websocket/            # WebSockets config and handlers (.gitkeep placeholder)
│   │   ├── security/             # Security filter configurations
│   │   ├── exceptions/           # Custom exception definitions (.gitkeep placeholder)
│   │   └── utils/                # Helper utility files (.gitkeep placeholder)
│   │
│   ├── src/main/resources/       # Resources directory (application.yml)
│   ├── .env.example              # Env variables template
│   ├── checkstyle.xml            # Checkstyle configurations
│   ├── Dockerfile                # Maven build to Alpine-JRE runner Dockerfile
│   └── pom.xml                   # Maven dependencies POM
│
├── docker-compose.yml            # Orchestration for all services
├── README.md                     # Project Setup Documentation
├── LICENSE                       # MIT License
└── .gitignore                    # Project ignore rules
```

---

## ⚙️ Environment Variables

Copy the example environment files to start customizing configuration values:

### Frontend (`frontend/.env.local`)
| Variable | Description | Default |
|:---|:---|:---|
| `NEXT_PUBLIC_API_URL` | Backend REST API server URL | `http://localhost:8080/api` |
| `NEXT_PUBLIC_WS_URL` | WebSocket Server connection URL | `ws://localhost:8080` |

### Backend (`backend/.env`)
| Variable | Description | Default |
|:---|:---|:---|
| `SERVER_PORT` | HTTP Server port | `8080` |
| `SPRING_DATASOURCE_URL` | PostgreSQL connection JDBC URL | `jdbc:postgresql://localhost:5432/codeeditor` |
| `SPRING_DATASOURCE_USERNAME` | Database connection username | `postgres` |
| `SPRING_DATASOURCE_PASSWORD` | Database connection password | `postgres_secure_pass_123` |
| `SPRING_DATA_REDIS_HOST` | Redis Server hostname | `localhost` |
| `SPRING_DATA_REDIS_PORT` | Redis Server port | `6379` |
| `JWT_SECRET` | Secret key used to sign JWT session tokens | `my_ultra_secure_jwt...` |
| `CORS_ALLOWED_ORIGINS` | Permitted origins for backend requests | `http://localhost:3000` |
| `LOGGING_LEVEL_PROJECT` | Log Level for the com.project package | `DEBUG` |

---

## 🛠️ Local Development Setup

To run modules individually outside of docker:

### Running the Frontend
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Copy the environment template:
   ```bash
   cp .env.local.example .env.local
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the Next.js development server:
   ```bash
   npm run dev
   ```
5. Access the landing page at `http://localhost:3000`.

### Running the Backend
1. Ensure Java 21 JDK is installed and configured in your path.
2. Navigate to the backend directory:
   ```bash
   cd backend
   ```
3. Compile, verify checkstyle, and run:
   ```bash
   # Unix
   ./mvnw clean spring-boot:run
   
   # Windows Command Prompt
   mvnw.cmd clean spring-boot:run
   ```
4. Access the API Healthcheck:
   ```bash
   curl http://localhost:8080/api/health
   ```
   *Expected Response:*
   ```json
   { "status": "UP" }
   ```
5. View Swagger API documentation:
   `http://localhost:8080/api/swagger-ui.html`

---

## 🔒 Phase 1: Authentication & User Management Details

The identity and user session layers are fully active:
- **Stateless JWT Tokens**: On successful login, the client receives a short-lived `accessToken` in the JSON response payload.
- **HttpOnly Refresh Tokens**: A long-lived, cryptographically random `refreshToken` is set as an `HttpOnly`, `SameSite=Lax` cookie.
- **Token Rotation**: Each call to `/api/auth/refresh` rotates both the access token and the refresh token cookie automatically.

### API Auth Endpoints

| HTTP Method | Route | Description | Authentication |
|:---|:---|:---|:---|
| `POST` | `/api/auth/register` | Registers a new user account | Public |
| `POST` | `/api/auth/login` | Authenticates user credentials, sets refresh cookie | Public |
| `POST` | `/api/auth/refresh` | Rotates expired access token | Public (Cookie) |
| `POST` | `/api/auth/logout` | Clears user refresh session | Public (Cookie) |
| `GET` | `/api/auth/verify` | Verifies user's email token | Public |
| `POST` | `/api/auth/forgot-password` | Initiates recovery request | Public |
| `POST` | `/api/auth/reset-password` | Resets account password | Public |
| `GET` | `/api/users/me` | Fetches active profile metadata | Protected |
| `PUT` | `/api/users/me` | Updates name, username, bio, avatar | Protected |
| `PUT` | `/api/users/change-password` | Updates account password | Protected |

---

## 🤝 Phase 2: Room Management & Collaboration Session Foundation

This phase establishes the session collaboration layer. Users can create, join, configure, and exit rooms.

### Database Schema Models

#### Room Entity (`rooms` Table)
- `id` (bigint, PK)
- `uuid` (varchar(36), unique, indexed)
- `room_code` (varchar(10), unique, indexed) - 6-8 character uppercase alphanumeric code
- `name` (varchar(100), not null)
- `description` (varchar(500))
- `visibility` (varchar(20), not null) - `PUBLIC` or `PRIVATE`
- `password_hash` (varchar(255)) - BCrypt hash of password (for `PRIVATE` rooms)
- `max_participants` (int, not null) - defaults to 10
- `created_by` (bigint, FK -> users)
- `status` (varchar(20), not null) - `ACTIVE` or `CLOSED`
- `created_at` & `updated_at` (timestamp, managed by Hibernate)
- `last_activity` (timestamp, updated on metadata/join/leave actions)

#### Room Member Entity (`room_members` Table)
- `id` (bigint, PK)
- `room_id` (bigint, FK -> rooms)
- `user_id` (bigint, FK -> users)
- `role` (varchar(20), not null) - `OWNER`, `EDITOR`, `VIEWER` (creator gets `OWNER`, others get `VIEWER`)
- `joined_at` & `last_seen` (timestamp)
- `status` (varchar(20), not null) - `ACTIVE`, `LEFT`, `KICKED`

#### Room Activity Entity (`room_activities` Table)
- `id` (bigint, PK)
- `room_id` (bigint, FK -> rooms)
- `actor_id` (bigint, FK -> users, nullable)
- `type` (varchar(30), not null) - `ROOM_CREATED`, `MEMBER_JOINED`, `MEMBER_LEFT`, `ROOM_UPDATED`, `ROOM_CLOSED`, `OWNERSHIP_TRANSFERRED`
- `details` (varchar(500))
- `timestamp` (timestamp)

### API Endpoints

| HTTP Method | Route | Description | Authentication |
|:---|:---|:---|:---|
| `POST` | `/api/rooms` | Creates a new room workspace | Protected |
| `POST` | `/api/rooms/join` | Joins a room via code and optional password | Protected |
| `POST` | `/api/rooms/leave/{roomCode}` | Exits a room workspace session | Protected |
| `PUT` | `/api/rooms/{roomCode}` | Updates room settings (name, capacity, visibility) | Protected (Owner only) |
| `DELETE` | `/api/rooms/{roomCode}` | Closes a room session (changes status to CLOSED) | Protected (Owner only) |
| `GET` | `/api/rooms/my` | Retrieves paginated owned/joined rooms | Protected |
| `GET` | `/api/rooms/{roomCode}` | Fetches room details | Protected |
| `GET` | `/api/rooms/{roomCode}/members` | Fetches active room participants | Protected |
| `GET` | `/api/rooms/{roomCode}/activities` | Fetches room activity audit log | Protected |

### Room Handover & Closure Logic
- **Exit Handovers**: When a room owner leaves a room, if there are other active members in the workspace, ownership (`OWNER` role) is automatically transferred to the **oldest active member** (sorted by `joinedAt` ascending) to preserve session state.
- **Auto-Closure**: If the room owner leaves and no other active members are present, the room is automatically set to `CLOSED`.
- **Closed Rooms**: Once a room's status is set to `CLOSED` (either manually by owner or automatically), new members are blocked from joining.

---


## 🐳 Docker Containerization

To build and start the entire multi-container stack (Next.js, Spring Boot, PostgreSQL, and Redis) simultaneously:

1. Copy env templates to active env parameters:
   - For backend: Rename `backend/.env.example` to `backend/.env` (or copy it).
   - For frontend: Rename `frontend/.env.local.example` to `frontend/.env.local`.
2. Run Docker Compose command in the root directory:
   ```bash
   docker compose up --build
   ```
3. Services will start up in the correct sequence (Postgres & Redis -> Backend Spring Boot -> Frontend Next.js).
4. Containers:
   - **Frontend:** http://localhost:3000
   - **Backend API:** http://localhost:8080/api/health
   - **Database (PostgreSQL):** localhost:5432
   - **Cache (Redis):** localhost:6379

---

## 🛣️ Future Roadmap
1. **WebSockets Layer**: Implement real-time document sharing, rooms management, and operational transformation (OT) logic via Socket.IO/STOMP.
2. **Monaco Editor integration**: Implement collaborative editor sync and code execution sandboxing.
