# 🚀 CollabCode — Real-Time Collaborative Code Editor

> A full-stack collaborative IDE where multiple users code together in real-time with sandboxed code execution, JWT authentication, and persistent rooms — like Google Docs meets VS Code.

**Built with:** React · Monaco Editor · Yjs CRDTs · Socket.IO · Express · Docker · MongoDB · JWT

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| **Real-Time Collaboration** | Multiple users edit the same file simultaneously using Yjs CRDTs — conflicts are mathematically impossible |
| **Sandboxed Code Execution** | Run code in ephemeral Docker containers with CPU, memory, and network isolation |
| **In-Room Chat** | Persistent chat panel synced via Yjs — messages survive server restarts |
| **JWT Authentication** | Secure signup/login with bcrypt password hashing and 7-day JWT tokens |
| **User Dashboard** | Personal dashboard showing all your rooms with create, open, share, and delete actions |
| **4 Languages** | JavaScript, Python, C, and C++ with syntax highlighting and stdin support |
| **Room Persistence** | Code and chat are saved to MongoDB as binary CRDT state — no data loss on reconnect |
| **Docker Compose** | One command to run the entire stack: `docker compose up --build` |

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────────┐
│  CollabCode          Room: abc-123     👤 Alice  👤 Bob     │
├──────────┬──────────────────────────────┬───────────────────┤
│ SIDEBAR  │     MONACO CODE EDITOR       │   CHAT PANEL      │
│          │                              │                   │
│ 📁 Lang  │  #include <iostream>         │  Alice: hey!      │
│ [C++]    │  int main() {               │  Bob: let's code  │
│          │    int x;                    │                   │
│ 👥 Users │    cin >> x;    ← Alice      │  [type message..] │
│  Alice🟢 │    cout << x;  ← Bob        │                   │
│  Bob  🔵 │  }                          │                   │
│          ├──────────────────────────────┤                   │
│ ▶ Run    │  OUTPUT TERMINAL             │                   │
│          │  > 42                        │                   │
│ stdin:   │  > exit: 0                  │                   │
│ [42    ] │                              │                   │
└──────────┴──────────────────────────────┴───────────────────┘
```

```
Browser (React + Monaco + Yjs)
    │
    ├── WebSocket (Socket.IO) ──→ Express Server ──→ MongoDB Atlas
    │                                    │
    └── HTTP (REST API) ────────→ /api/execute ──→ Docker Container
                                         │           (ephemeral)
                                  /api/auth ──→ JWT + bcrypt
                                  /api/rooms ──→ CRUD + Yjs State
```

---

## 🛡 Security — Code Execution Sandbox

Every code execution runs inside a **fresh Docker container** with strict isolation:

| Limit | Value |
|-------|-------|
| Network | **Disabled** — no internet access |
| Memory | **256MB** cap — killed if exceeded |
| CPU | **0.5 cores** — prevents host starvation |
| Timeout | **10 seconds** — auto-killed after |
| Cleanup | Container **force-removed** after every run |
| Stdin | Piped via base64-encoded file redirect |

---

## 📁 Project Structure

```
CollabCode/
├── Dockerfile                 # Multi-stage build (frontend + backend)
├── docker-compose.yml         # One-command full-stack deployment
├── .dockerignore
│
├── backend/
│   ├── server.js              # Express + Socket.IO + Yjs + API routes
│   ├── .env                   # MONGODB_URI, JWT_SECRET
│   ├── config/
│   │   └── db.js              # MongoDB connection
│   ├── models/
│   │   ├── Room.js            # Room schema (roomId, yjsState, language)
│   │   └── User.js            # User schema (email, bcrypt password, rooms)
│   ├── middleware/
│   │   └── auth.js            # JWT verification middleware
│   ├── routes/
│   │   └── auth.js            # POST /signup, POST /login, GET /me
│   └── services/
│       ├── codeRunner.js      # Docker-based code execution engine
│       └── roomPersistence.js # Load/save Yjs state to MongoDB
│
├── frontend/
│   ├── vite.config.js         # Vite + proxy config
│   └── src/
│       ├── main.jsx           # Entry point with AuthProvider
│       ├── app/App.jsx        # React Router (5 routes)
│       ├── context/
│       │   └── AuthContext.jsx # JWT auth state management
│       ├── components/
│       │   ├── ChatPanel.jsx      # Yjs-backed real-time chat
│       │   ├── OutputTerminal.jsx # Terminal-styled execution output
│       │   ├── ProtectedRoute.jsx # Auth guard for /dashboard
│       │   └── CursorManager.jsx  # User color assignment
│       └── pages/
│           ├── Home.jsx       # Landing page with CTA
│           ├── Login.jsx      # Email/password login
│           ├── Signup.jsx     # Account creation
│           ├── Dashboard.jsx  # Room management dashboard
│           └── Room.jsx       # The collaborative editor
```

---

## 🧠 Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | React 19, Vite | UI framework and build tool |
| Editor | Monaco Editor | VS Code's editor in the browser |
| Real-Time Sync | Yjs, y-monaco, y-socket.io | CRDT-based conflict-free collaboration |
| Styling | TailwindCSS | Utility-first CSS framework |
| Backend | Express 5, Socket.IO | HTTP + WebSocket server |
| Auth | JWT + bcrypt | Stateless authentication |
| Database | MongoDB (Mongoose) | Room persistence, user accounts |
| Code Execution | Docker (Dockerode) | Sandboxed ephemeral containers |
| DevOps | Docker Compose | One-command deployment |

---

## 🏃 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 20+
- [Docker](https://www.docker.com/) (running)
- [MongoDB Atlas](https://www.mongodb.com/atlas) account (free tier)

### Option 1: Development Mode (Two Terminals)

```bash
# Clone the repo
git clone https://github.com/ByteXBit/CollabCode.git
cd CollabCode

# Pull Docker images for code execution
docker pull node:20-alpine
docker pull python:3.12-alpine
docker pull gcc:13

# Backend
cd backend
npm install
cp .env.example .env   # Add your MONGODB_URI and JWT_SECRET
node server.js         # Starts on port 3000

# Frontend (new terminal)
cd frontend
npm install
npm run dev            # Starts on port 5173
```

Open `http://localhost:5173`

### Option 2: Docker Compose (One Command)

```bash
docker compose up --build
```

Open `http://localhost:3000`

---

## 🔑 Environment Variables

Create `backend/.env`:

```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/collabcode
JWT_SECRET=your-secret-key-here
```

---

## 📡 API Endpoints

### Auth
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/signup` | Create account | No |
| POST | `/api/auth/login` | Login, get JWT | No |
| GET | `/api/auth/me` | Get current user | Yes |

### Rooms
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/rooms` | Create a room | Yes |
| GET | `/api/rooms` | List user's rooms | Yes |
| GET | `/api/rooms/:roomId` | Get room info | No |
| DELETE | `/api/rooms/:roomId` | Delete a room | Yes |

### Code Execution
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/execute` | Execute code in Docker | No (rate-limited) |
| GET | `/api/languages` | List supported languages | No |

---

## 🪄 How Real-Time Sync Works

```
You press "A" on your keyboard
    ↓
Monaco Editor registers the keystroke
    ↓
MonacoBinding pushes the change to local Y.Text (CRDT)
    ↓
Yjs generates a compact binary update (~20 bytes)
    ↓
SocketIOProvider sends the update over WebSocket
    ↓
Server broadcasts to all other clients in the room
    ↓
Their Y.Text merges the update (conflict-free)
    ↓
Their MonacoBinding updates their Monaco Editor
    ↓
Total latency: ~50-100ms
```

---

## 🐳 Docker Architecture

```
docker compose up --build
    │
    ├── collabcode-app (Node.js)
    │       ├── Serves React frontend (static files)
    │       ├── Express API + Socket.IO
    │       ├── Mounts /var/run/docker.sock
    │       └── Creates ephemeral containers for code execution:
    │               ├── node:20-alpine   (JavaScript)
    │               ├── python:3.12-alpine (Python)
    │               └── gcc:13           (C/C++)
    │
    └── collabcode-mongo (MongoDB 7)
            └── Persists rooms, users, Yjs state
```

---

## 🎯 Resume Bullet Points

- Built a **real-time collaborative code editor** supporting multiple concurrent users using **Yjs CRDTs** and **Socket.IO WebSockets**
- Designed a **sandboxed code execution engine** using ephemeral Docker containers with CPU, memory, and network isolation
- Implemented **JWT authentication** with bcrypt password hashing and protected API routes
- Persisted CRDT document state to **MongoDB** with debounced binary encoding for efficient writes
- Containerized the full stack using **Docker Compose** with multi-stage builds
- Integrated **Monaco Editor** (VS Code's editor) with real-time cursor awareness and in-editor chat

---

## 📚 Concepts Demonstrated

- **CRDTs** (Conflict-free Replicated Data Types)
- **WebSockets** (persistent bidirectional communication)
- **Docker** (containerization, resource isolation, socket mounting)
- **JWT Authentication** (stateless auth with middleware)
- **MongoDB** (document database with Mongoose ODM)
- **React Context API** (global state management)
- **Multi-stage Docker builds** (optimized image sizes)
- **Rate limiting** (API protection)
- **Reverse proxy patterns** (Vite proxy, Nginx)

---

*Built with ❤️ by [ByteXBit](https://github.com/ByteXBit)*
