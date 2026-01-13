import { createServer } from 'http';
import { Server } from 'socket.io';
import app from './app.js';
import { setupSocketHandlers } from './socket/socket.handler.js';

const PORT = process.env.PORT || 3001;

// Create HTTP server
const httpServer = createServer(app);

// Initialize Socket.io
const io = new Server(httpServer, {
    cors: {
        origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
        methods: ['GET', 'POST'],
        credentials: true,
    },
});

// Setup socket handlers
setupSocketHandlers(io);

// Start server
httpServer.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   🎓 SmartClass Backend Server                            ║
║                                                            ║
║   ✅ HTTP Server:    http://localhost:${PORT}              ║
║   ✅ WebSocket:      ws://localhost:${PORT}                ║
║   ✅ Health Check:   http://localhost:${PORT}/health       ║
║                                                            ║
║   📚 API Endpoints:                                        ║
║      POST /api/auth/register                               ║
║      POST /api/auth/login                                  ║
║      POST /api/sessions                                    ║
║      POST /api/sessions/join                               ║
║      POST /api/hand-raises                                 ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
  `);
});

export { io };
