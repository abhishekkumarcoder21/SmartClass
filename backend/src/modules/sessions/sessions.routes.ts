import { Router } from 'express';
import { sessionsController } from './sessions.controller.js';
import { authMiddleware, requireRole } from '../../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(authMiddleware);

// POST /api/sessions - Create session (Teacher only)
router.post('/', requireRole('TEACHER'), (req, res) =>
    sessionsController.createSession(req, res)
);

// GET /api/sessions/my-sessions - Get teacher's sessions
router.get('/my-sessions', requireRole('TEACHER'), (req, res) =>
    sessionsController.getMySessions(req, res)
);

// POST /api/sessions/join - Join session via code (Student)
router.post('/join', requireRole('STUDENT'), (req, res) =>
    sessionsController.joinSession(req, res)
);

// GET /api/sessions/:id - Get session details
router.get('/:id', (req, res) =>
    sessionsController.getSession(req, res)
);

// GET /api/sessions/:id/stats - Get session analytics (Teacher only)
router.get('/:id/stats', requireRole('TEACHER'), (req, res) =>
    sessionsController.getSessionStats(req, res)
);

// PATCH /api/sessions/:id/end - End session (Teacher only)
router.patch('/:id/end', requireRole('TEACHER'), (req, res) =>
    sessionsController.endSession(req, res)
);

export default router;
