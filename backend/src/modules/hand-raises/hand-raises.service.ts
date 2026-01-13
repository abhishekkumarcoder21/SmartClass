import prisma from '../../config/database.js';

export interface RaiseHandDto {
    sessionId: string;
    studentId: string;
    question?: string;
}

export class HandRaisesService {
    /**
     * Raise hand - Add student to FIFO queue
     */
    async raiseHand(data: RaiseHandDto) {
        // Check if student already has an active hand raise in this session
        const existingRaise = await prisma.handRaise.findFirst({
            where: {
                sessionId: data.sessionId,
                studentId: data.studentId,
                status: 'WAITING',
            },
        });

        if (existingRaise) {
            throw new Error('You already have your hand raised!');
        }

        // Get current max position in queue (FIFO logic)
        const maxPosition = await prisma.handRaise.aggregate({
            where: { sessionId: data.sessionId, status: 'WAITING' },
            _max: { queuePosition: true },
        });

        const newPosition = (maxPosition._max.queuePosition || 0) + 1;

        // Create new hand raise entry
        return prisma.handRaise.create({
            data: {
                sessionId: data.sessionId,
                studentId: data.studentId,
                queuePosition: newPosition,
                question: data.question,
                status: 'WAITING',
            },
            include: {
                student: { select: { id: true, name: true } },
            },
        });
    }

    /**
     * Lower hand - Remove from queue voluntarily
     */
    async lowerHand(handRaiseId: string, studentId: string) {
        const handRaise = await prisma.handRaise.findUnique({
            where: { id: handRaiseId },
        });

        if (!handRaise) {
            throw new Error('Hand raise not found');
        }

        if (handRaise.studentId !== studentId) {
            throw new Error('You can only lower your own hand');
        }

        await prisma.handRaise.delete({
            where: { id: handRaiseId },
        });

        // Reorder queue positions
        await this.reorderQueue(handRaise.sessionId);

        return handRaise;
    }

    /**
     * Call on student (Teacher action)
     */
    async callStudent(handRaiseId: string) {
        return prisma.handRaise.update({
            where: { id: handRaiseId },
            data: { status: 'CALLED' },
            include: {
                student: { select: { id: true, name: true } },
            },
        });
    }

    /**
     * Resolve hand raise (Teacher action) - Complete the doubt
     */
    async resolveHand(handRaiseId: string) {
        const handRaise = await prisma.handRaise.findUnique({
            where: { id: handRaiseId },
        });

        if (!handRaise) {
            throw new Error('Hand raise not found');
        }

        const resolvedAt = new Date();
        const waitTimeMs = resolvedAt.getTime() - handRaise.raisedAt.getTime();

        const updated = await prisma.handRaise.update({
            where: { id: handRaiseId },
            data: {
                status: 'RESOLVED',
                resolvedAt,
                waitTimeMs,
            },
            include: {
                student: { select: { id: true, name: true } },
            },
        });

        // Reorder remaining queue
        await this.reorderQueue(handRaise.sessionId);

        return updated;
    }

    /**
     * Get queue for a session
     */
    async getSessionQueue(sessionId: string) {
        return prisma.handRaise.findMany({
            where: { sessionId, status: 'WAITING' },
            orderBy: { queuePosition: 'asc' },
            include: {
                student: { select: { id: true, name: true } },
            },
        });
    }

    /**
     * Get student's current position in queue
     */
    async getStudentPosition(sessionId: string, studentId: string) {
        const handRaise = await prisma.handRaise.findFirst({
            where: { sessionId, studentId, status: 'WAITING' },
        });

        if (!handRaise) {
            return null;
        }

        const total = await prisma.handRaise.count({
            where: { sessionId, status: 'WAITING' },
        });

        return {
            handRaiseId: handRaise.id,
            position: handRaise.queuePosition,
            total,
            question: handRaise.question,
            raisedAt: handRaise.raisedAt,
        };
    }

    /**
     * Reorder queue positions after removal
     */
    private async reorderQueue(sessionId: string) {
        const waitingRaises = await prisma.handRaise.findMany({
            where: { sessionId, status: 'WAITING' },
            orderBy: { queuePosition: 'asc' },
        });

        // Update positions to be sequential starting from 1
        for (let i = 0; i < waitingRaises.length; i++) {
            if (waitingRaises[i].queuePosition !== i + 1) {
                await prisma.handRaise.update({
                    where: { id: waitingRaises[i].id },
                    data: { queuePosition: i + 1 },
                });
            }
        }
    }
}

export const handRaisesService = new HandRaisesService();
