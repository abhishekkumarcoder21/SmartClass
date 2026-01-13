# SmartClass 🎓

Real-time classroom queue management system - A RaiseHand clone built with modern web technologies.

## Features

✨ **Real-time Hand Raising** - Students raise hands, teachers see instantly via WebSockets  
📊 **Smart Queue (FIFO)** - Fair first-come-first-served ordering  
👥 **Role-Based Access** - Separate Teacher and Student experiences  
📈 **Analytics** - Track wait times and total doubts per session  

## Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | Node.js, Express, Socket.io |
| Database | PostgreSQL, Prisma ORM |
| Frontend | React, Vite, TypeScript |
| Real-time | Socket.io |

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL database

### Backend Setup

```bash
cd backend
npm install

# Configure database
# Edit .env with your PostgreSQL connection string

# Generate Prisma client & push schema
npx prisma generate
npx prisma db push

# Start server
npm run dev
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

### Access the App
- Frontend: http://localhost:5173
- Backend: http://localhost:3001
- Health Check: http://localhost:3001/health

## Project Structure

```
smartclass/
├── backend/
│   ├── prisma/schema.prisma
│   └── src/
│       ├── modules/
│       │   ├── auth/
│       │   ├── sessions/
│       │   └── hand-raises/
│       ├── socket/socket.handler.ts
│       └── server.ts
└── frontend/
    └── src/
        ├── context/
        │   ├── AuthContext.tsx
        │   └── SocketContext.tsx
        └── pages/
            ├── LoginPage.tsx
            ├── TeacherDashboard.tsx
            └── StudentView.tsx
```

## How It Works

### The Queue Logic (FIFO)

When a student raises their hand:
1. They're added to the queue with an incrementing `queuePosition`
2. Socket.io broadcasts `queue_updated` to all in the session room
3. Student sees "You are #X in line" in real-time
4. When teacher resolves, positions reorder and everyone gets updated

### Interview Talking Point

> "I implemented a **FIFO queue** backed by PostgreSQL for persistence. When a student raises their hand, they get the next available position. The key is using Socket.io rooms - each session is a room, so `queue_updated` events broadcast only to relevant users. This shows understanding of both data structures and real-time architecture."

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Login/register |
| POST | `/api/sessions` | Create session |
| POST | `/api/sessions/join` | Join via code |
| POST | `/api/hand-raises` | Raise hand |
| PATCH | `/api/hand-raises/:id/resolve` | Resolve |
| GET | `/api/sessions/:id/stats` | Analytics |

## License

Built for interview demonstration purposes.
