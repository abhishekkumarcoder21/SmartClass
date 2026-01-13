import { Response } from 'express';
import { sessionsService } from './sessions.service.js';
import { AuthRequest } from '../../middleware/auth.js';

export class SessionsController {
    /**
     * POST /api/sessions - Create new session (Teacher only)
     */
    async createSession(req: AuthRequest, res: Response) {
        try {
            const { title } = req.body;
            const teacherId = req.user!.id;

            if (!title) {
                return res.status(400).json({ error: 'Session title is required' });
            }

            const session = await sessionsService.createSession({ title, teacherId });

            return res.status(201).json({
                message: 'Session created successfully',
                session,
            });
        } catch (error) {
            console.error('Create session error:', error);
            return res.status(500).json({ error: 'Failed to create session' });
        }
    }

    /**
     * GET /api/sessions/:id - Get session details
     */
    async getSession(req: AuthRequest, res: Response) {
        try {
            const { id } = req.params;
            const session = await sessionsService.getSessionById(id);

            if (!session) {
                return res.status(404).json({ error: 'Session not found' });
            }

            return res.status(200).json({ session });
        } catch (error) {
            console.error('Get session error:', error);
            return res.status(500).json({ error: 'Failed to get session' });
        }
    }

    /**
     * POST /api/sessions/join - Join session via code (Student)
     */
    async joinSession(req: AuthRequest, res: Response) {
        try {
            const { code } = req.body;

            if (!code) {
                return res.status(400).json({ error: 'Session code is required' });
            }

            const session = await sessionsService.getSessionByCode(code);

            if (!session) {
                return res.status(404).json({ error: 'Session not found' });
            }

            if (!session.isActive) {
                return res.status(400).json({ error: 'Session has ended' });
            }

            return res.status(200).json({
                message: 'Joined session successfully',
                session,
            });
        } catch (error) {
            console.error('Join session error:', error);
            return res.status(500).json({ error: 'Failed to join session' });
        }
    }

    /**
     * GET /api/sessions/my-sessions - Get teacher's sessions
     */
    async getMySessions(req: AuthRequest, res: Response) {
        try {
            const teacherId = req.user!.id;
            const sessions = await sessionsService.getTeacherSessions(teacherId);

            return res.status(200).json({ sessions });
        } catch (error) {
            console.error('Get my sessions error:', error);
            return res.status(500).json({ error: 'Failed to get sessions' });
        }
    }

    /**
     * PATCH /api/sessions/:id/end - End session (Teacher only)
     */
    async endSession(req: AuthRequest, res: Response) {
        try {
            const { id } = req.params;
            const session = await sessionsService.endSession(id);

            return res.status(200).json({
                message: 'Session ended successfully',
                session,
            });
        } catch (error) {
            console.error('End session error:', error);
            return res.status(500).json({ error: 'Failed to end session' });
        }
    }

    /**
     * GET /api/sessions/:id/stats - Get session analytics
     */
    async getSessionStats(req: AuthRequest, res: Response) {
        try {
            const { id } = req.params;
            const stats = await sessionsService.getSessionStats(id);

            return res.status(200).json({ stats });
        } catch (error) {
            console.error('Get session stats error:', error);
            return res.status(500).json({ error: 'Failed to get session stats' });
        }
    }
}

export const sessionsController = new SessionsController();
