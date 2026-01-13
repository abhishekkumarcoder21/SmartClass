import { Router } from 'express';
import { handRaisesController } from './hand-raises.controller.js';
import { authMiddleware, requireRole } from '../../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(authMiddleware);

// POST /api/hand-raises - Raise hand (Student)
router.post('/', requireRole('STUDENT'), (req, res) =>
    handRaisesController.raiseHand(req, res)
);

// DELETE /api/hand-raises/:id - Lower hand (Student)
router.delete('/:id', requireRole('STUDENT'), (req, res) =>
    handRaisesController.lowerHand(req, res)
);

// PATCH /api/hand-raises/:id/call - Call on student (Teacher)
router.patch('/:id/call', requireRole('TEACHER'), (req, res) =>
    handRaisesController.callStudent(req, res)
);

// PATCH /api/hand-raises/:id/resolve - Resolve hand (Teacher)
router.patch('/:id/resolve', requireRole('TEACHER'), (req, res) =>
    handRaisesController.resolveHand(req, res)
);

// GET /api/hand-raises/session/:sessionId - Get session queue
router.get('/session/:sessionId', (req, res) =>
    handRaisesController.getSessionQueue(req, res)
);

// GET /api/hand-raises/session/:sessionId/my-status - Get student's position
router.get('/session/:sessionId/my-status', requireRole('STUDENT'), (req, res) =>
    handRaisesController.getMyStatus(req, res)
);

export default router;
