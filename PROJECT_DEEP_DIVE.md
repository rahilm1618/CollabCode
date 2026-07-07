# 🚀 CollabCode: The Complete Project Deep Dive & Interview Masterclass

This document is the **ultimate, extremely detailed guide** to the CollabCode project. It is designed to take you from a basic understanding to absolute mastery of every single file, function, and architectural decision in the codebase. 

Read this cover-to-cover to prepare for senior-level technical interview rounds.

---

## 📑 Table of Contents
1. [System Architecture Overview](#1-system-architecture-overview)
2. [Frontend Deep Dive (React + Monaco)](#2-frontend-deep-dive-react--monaco)
3. [The Magic of Real-Time Sync (Yjs + WebSockets)](#3-the-magic-of-real-time-sync-yjs--websockets)
4. [Backend Deep Dive (Express + Socket.io)](#4-backend-deep-dive-express--socketio)
5. [Secure Code Execution Engine (Docker Sandbox)](#5-secure-code-execution-engine-docker-sandbox)
6. [Database & Data Persistence (MongoDB)](#6-database--data-persistence-mongodb)
7. [DevOps & Docker Compose](#7-devops--docker-compose)
8. [Advanced Interview Questions & Answers](#8-advanced-interview-questions--answers)

---

## 1. System Architecture Overview

CollabCode is a complex full-stack application built around three distinct pillars:
1. **The Collaborative State** (WebSockets + Yjs)
2. **The Execution Engine** (Dockerode + Ephemeral Containers)
3. **The Persistent State** (MongoDB + JWT Auth)

### High-Level Flow Diagram

```mermaid
graph TD
    subgraph Client [Frontend Browser]
        React[React UI]
        Monaco[Monaco Editor]
        YDoc[Yjs Document]
    end

    subgraph Server [Node.js Backend]
        SocketIO[Socket.IO Server]
        Express[REST API Express]
        CodeRunner[Docker CodeRunner Service]
        Persistence[Yjs Persistence Service]
    end

    subgraph Infrastructure [Data & Compute]
        Mongo[(MongoDB)]
        DockerNode[Docker: node:20-alpine]
        DockerPython[Docker: python:3.12-alpine]
        DockerGCC[Docker: gcc:13]
    end

    React -->|HTTP Auth/Rooms| Express
    Monaco <-->|Keystrokes| YDoc
    YDoc <-->|y-websocket| SocketIO
    SocketIO <-->|Debounced Save| Persistence
    Persistence <-->|Read/Write Binary| Mongo
    Express -->|POST /api/execute| CodeRunner
    CodeRunner -->|Spawn & Kill| DockerNode
    CodeRunner -->|Spawn & Kill| DockerPython
    CodeRunner -->|Spawn & Kill| DockerGCC
```

---

## 2. Frontend Deep Dive (React + Monaco)

The frontend is built with **React 19** and bundled using **Vite** for blazing-fast Hot Module Replacement (HMR).

### Key Files and Their Roles
*   `src/app/App.jsx`: The routing layer. It uses `react-router-dom` to handle `/login`, `/signup`, `/dashboard`, and `/room/:roomId`. It acts as the gateway, checking if a user has a JWT token before letting them into the dashboard.
*   `src/context/AuthContext.jsx`: A React Context that wraps the entire app. It holds the `currentUser` object and the `token`. This prevents "prop drilling" (having to pass the user down through 10 levels of components).
*   `src/pages/Room.jsx`: **The heart of the application.** This component mounts the Monaco editor, initializes the Socket.io connection, creates the Yjs document, and binds them all together.

### How the Editor Works
We don't use a standard `<textarea>`. We use **Monaco Editor**, the exact same code editor that powers Microsoft's VS Code. 
When `Room.jsx` loads, it imports `@monaco-editor/react`. Monaco natively understands syntax highlighting for C++, Python, JavaScript, etc.

---

## 3. The Magic of Real-Time Sync (Yjs + WebSockets)

If two users edit the same line of code at the same time, how do we prevent them from overwriting each other? 
In older systems (like Google Docs historically), they used **Operational Transformation (OT)**, which required a central server to calculate and resolve conflicts.

CollabCode uses a modern approach: **CRDTs (Conflict-free Replicated Data Types)** via a library called **Yjs**.

### How CRDTs Work Mathematically
Instead of sending a whole file, Yjs assigns a unique mathematical ID to every single character typed.
*   Alice types 'A' at index 0.
*   Bob types 'B' at index 0.
*   Yjs doesn't just say "Index 0 is A" or "Index 0 is B". It builds a mathematical tree. Based on user IDs and timestamps, CRDT algorithms guarantee that no matter what order the server receives the packets, both Alice's and Bob's screens will resolve to the exact same text (e.g., "AB" or "BA") **without throwing an error or deleting data**.

### The Flow of a Keystroke
1. User types in Monaco.
2. The `MonacoBinding` (a bridge library) detects the change and updates the local `Y.Doc`.
3. `Y.Doc` generates a tiny binary payload representing just that keystroke.
4. `y-websocket` (or Socket.io) pushes that binary data to the Express server.
5. The server broadcasts it to everyone in the room.
6. Their local `Y.Doc` receives it, merges it automatically, and the `MonacoBinding` tells their Monaco editor to paint the new character on screen.

---

## 4. Backend Deep Dive (Express + Socket.io)

The backend has two jobs: standard HTTP APIs (REST) and handling continuous WebSocket connections.

### Key Folders
*   `routes/auth.js` & `middleware/auth.js`: Handles JWT generation. When a user logs in, the server generates a cryptographically signed token. The middleware verifies this token on protected routes.
*   `server.js`: Combines Express and Socket.io. It listens on port 3000. It manages "Rooms". When User A connects, the socket runs `socket.join(roomId)`. This ensures that when someone types in Room 1, it doesn't accidentally send the code to Room 2.

---

## 5. Secure Code Execution Engine (Docker Sandbox)

This is the most technically complex feature. Allowing users to run code on your server is inherently dangerous. 

### The Security Threat
A user writes:
```javascript
const fs = require('fs');
fs.unlinkSync('/backend/server.js'); // Deletes the server file!
```
If we ran this directly via Node `child_process.exec()`, our entire server would be destroyed.

### The Dockerode Solution (`services/codeRunner.js`)
We use a library called `dockerode` to interact directly with the Docker Daemon via the `/var/run/docker.sock` socket.

When the `/api/execute` endpoint is hit:
1. **Create Container:** We instruct Docker to spin up a fresh container (e.g., `node:20-alpine`).
2. **Apply Constraints (The Sandbox):**
   *   `HostConfig.NetworkMode = 'none'`: The container has NO internet access. They cannot download malware or ping internal servers.
   *   `HostConfig.Memory = 268435456`: The container is hard-capped at 256MB of RAM. If they write an infinite array, the container crashes (OOMKill), but our host server remains perfectly fine.
   *   `HostConfig.CpuQuota`: Limits them to half a CPU core.
3. **Mount Code:** We take their code, convert it to a Base64 string, and pass it directly into the container's standard input (`stdin`).
4. **Timeout:** We attach a JavaScript `setTimeout` for 10 seconds. If the container is still running after 10 seconds (e.g., an infinite `while(true)` loop), we send a `kill` signal to the Docker daemon.
5. **Auto-Remove:** Once finished, `HostConfig.AutoRemove = true` ensures the container is completely wiped from existence, leaving no trace.

---

## 6. Database & Data Persistence (MongoDB)

We use MongoDB for two things: Users and Rooms.

### The Yjs Persistence Problem
WebSockets live in RAM. If the Node.js server crashes or restarts, all the code written in the active rooms would vanish!

### `services/roomPersistence.js`
To solve this, we must save the Yjs document state to MongoDB. However, we cannot save every single keystroke to the database—that would cause thousands of database writes per second and crash MongoDB.

**The Solution: Debouncing.**
We listen to the Socket.io updates. We wait until users *stop typing for 2 seconds*. Once it's quiet, we take the entire Yjs state, encode it as a binary Buffer, and save it to the `yjsState` field in the MongoDB Room document.
When a new user joins an existing room, we fetch this binary blob from Mongo, decode it, and send it to their browser, instantly restoring the code.

---

## 7. DevOps & Docker Compose

To make the app easy to run, we use Docker Compose.

*   **Dockerfile (Multi-stage build):** We build both the React frontend and Node backend in one Dockerfile. 
*   **docker-compose.yml:** Defines `collabcode-app` (our server) and `collabcode-mongo` (a local database if we aren't using Atlas).
*   **Socket Mounting:** In the compose file, we mount `/var/run/docker.sock:/var/run/docker.sock`. This allows our Node.js app *inside* a container to talk to the host machine's Docker engine to spawn *other* containers (the code sandboxes). This pattern is called "Docker out of Docker" (DooD).

---

## 8. Advanced Interview Questions & Answers

If you are asked about this project, the interviewer is looking for **deep understanding of trade-offs**. Use these exact talking points:

### Q: Why did you choose Yjs (CRDTs) over Operational Transformation (OT) for real-time collaboration?
> **Answer:** "I evaluated both OT and CRDTs. OT requires a central, authoritative server to resolve conflicts, which is complex to scale and implement. CRDTs, through Yjs, push the conflict resolution math to the clients. It guarantees eventual consistency without a central authority having to resolve edit races. This made the backend much simpler—it just acts as a dumb WebSocket relayer broadcasting binary updates, while the heavy mathematical lifting happens in the browser."

### Q: How did you design the code execution engine to ensure the host server is secure?
> **Answer:** "Security was my top priority. I realized running user code via standard `child_process` was a massive vulnerability. I built an ephemeral Docker sandboxing engine using Dockerode. Every execution spins up a fresh Alpine Linux container. I applied strict cgroup limits: Network isolation (`none`), a 256MB memory hard limit to prevent OOM attacks, CPU quotas, and a strict 10-second timeout. Once the code returns stdout/stderr or times out, the container is forcibly destroyed. Even if they write a malicious `rm -rf /`, it only destroys a temporary 50MB container that was about to be deleted anyway."

### Q: How did you handle database load with real-time editing?
> **Answer:** "I knew that saving every keystroke to MongoDB would completely bottleneck the database. Instead, I implemented an in-memory debounced save strategy. The WebSocket server keeps the Yjs binary state in RAM. I wrote a `roomPersistence` service that waits for a period of inactivity (e.g., 2 seconds of no typing) before taking a snapshot of the binary Yjs state and flushing it to MongoDB. This reduces DB writes from 100/second to 1/second per room, while still ensuring no data is lost."

### Q: What was the hardest bug you faced in this project?
> **Answer:** "The most challenging issue was integrating Docker execution within a Dockerized application (Docker-in-Docker vs Docker-out-of-Docker). When I containerized the Express backend, the `codeRunner.js` service failed because it couldn't find the Docker daemon to spawn the execution sandboxes. I researched the problem and implemented a 'Docker-out-of-Docker' (DooD) pattern by volume mounting the host's `/var/run/docker.sock` into the backend container. This allowed the backend container to command the host Docker engine to spawn sibling containers for code execution, rather than trying to run Docker inside Docker."

---
*Created for interview mastery and technical deep-dives.*
