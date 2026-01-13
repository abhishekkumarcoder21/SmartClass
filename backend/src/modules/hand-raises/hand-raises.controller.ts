import { Response } from 'express';
import { handRaisesService } from './hand-raises.service.js';
import { AuthRequest } from '../../middleware/auth.js';

export class HandRaisesController {
    /**
     * POST /api/hand-raises - Raise hand (Student)
     */
    async raiseHand(req: AuthRequest, res: Response) {
        try {
            const { sessionId, question } = req.body;
            const studentId = req.user!.id;

            if (!sessionId) {
                return res.status(400).json({ error: 'Session ID is required' });
            }

            const handRaise = await handRaisesService.raiseHand({
                sessionId,
                studentId,
                question,
            });

            return res.status(201).json({
                message: 'Hand raised successfully',
                handRaise,
            });
        } catch (error: any) {
            console.error('Raise hand error:', error);
            return res.status(400).json({ error: error.message || 'Failed to raise hand' });
        }
    }

    /**
     * DELETE /api/hand-raises/:id - Lower hand (Student)
     */
    async lowerHand(req: AuthRequest, res: Response) {
        try {
            const { id } = req.params;
            const studentId = req.user!.id;

            await handRaisesService.lowerHand(id, studentId);

            return res.status(200).json({
                message: 'Hand lowered successfully',
            });
        } catch (error: any) {
            console.error('Lower hand error:', error);
            return res.status(400).json({ error: error.message || 'Failed to lower hand' });
        }
    }

    /**
     * PATCH /api/hand-raises/:id/call - Call on student (Teacher)
     */
    async callStudent(req: AuthRequest, res: Response) {
        try {
            const { id } = req.params;

            const handRaise = await handRaisesService.callStudent(id);

            return res.status(200).json({
                message: 'Student called',
                handRaise,
            });
        } catch (error: any) {
            console.error('Call student error:', error);
            return res.status(400).json({ error: error.message || 'Failed to call student' });
        }
    }

    /**
     * PATCH /api/hand-raises/:id/resolve - Resolve hand (Teacher)
     */
    async resolveHand(req: AuthRequest, res: Response) {
        try {
            const { id } = req.params;

            const handRaise = await handRaisesService.resolveHand(id);

            return res.status(200).json({
                message: 'Hand resolved successfully',
                handRaise,
                waitTimeSeconds: handRaise.waitTimeMs ? Math.round(handRaise.waitTimeMs / 1000) : 0,
            });
        } catch (error: any) {
            console.error('Resolve hand error:', error);
            return res.status(400).json({ error: error.message || 'Failed to resolve hand' });
        }
    }

    /**
     * GET /api/hand-raises/session/:sessionId - Get session queue
     */
    async getSessionQueue(req: AuthRequest, res: Response) {
        try {
            const { sessionId } = req.params;

            const queue = await handRaisesService.getSessionQueue(sessionId);

            return res.status(200).json({ queue });
        } catch (error) {
            console.error('Get queue error:', error);
            return res.status(500).json({ error: 'Failed to get queue' });
        }
    }

    /**
     * GET /api/hand-raises/session/:sessionId/my-status - Get student's position
     */
    async getMyStatus(req: AuthRequest, res: Response) {
        try {
            const { sessionId } = req.params;
            const studentId = req.user!.id;

            const status = await handRaisesService.getStudentPosition(sessionId, studentId);

            return res.status(200).json({
                inQueue: !!status,
                ...status,
            });
        } catch (error) {
            console.error('Get status error:', error);
            return res.status(500).json({ error: 'Failed to get status' });
        }
    }
}

export const handRaisesController = new HandRaisesController();
