import prisma from '../../config/database.js';
import { generateSessionCode } from '../../utils/generateCode.js';

export interface CreateSessionDto {
    title: string;
    teacherId: string;
}

export class SessionsService {
    /**
     * Create a new session with unique code
     */
    async createSession(data: CreateSessionDto) {
        const code = generateSessionCode();

        return prisma.session.create({
            data: {
                code,
                title: data.title,
                teacherId: data.teacherId,
                isActive: true,
            },
            include: {
                teacher: {
                    select: { id: true, name: true },
                },
            },
        });
    }

    /**
     * Get session by ID
     */
    async getSessionById(id: string) {
        return prisma.session.findUnique({
            where: { id },
            include: {
                teacher: {
                    select: { id: true, name: true },
                },
            },
        });
    }

    /**
     * Get session by join code
     */
    async getSessionByCode(code: string) {
        return prisma.session.findUnique({
            where: { code: code.toUpperCase() },
            include: {
                teacher: {
                    select: { id: true, name: true },
                },
            },
        });
    }

    /**
     * Get active sessions for a teacher
     */
    async getTeacherSessions(teacherId: string) {
        return prisma.session.findMany({
            where: { teacherId },
            orderBy: { createdAt: 'desc' },
            include: {
                _count: {
                    select: { handRaises: true },
                },
            },
        });
    }

    /**
     * End a session
     */
    async endSession(id: string) {
        return prisma.session.update({
            where: { id },
            data: {
                isActive: false,
                endedAt: new Date(),
            },
        });
    }

    /**
     * Get session statistics
     */
    async getSessionStats(sessionId: string) {
        const stats = await prisma.handRaise.aggregate({
            where: { sessionId },
            _count: { id: true },
            _avg: { waitTimeMs: true },
            _max: { waitTimeMs: true },
        });

        const activeInQueue = await prisma.handRaise.count({
            where: { sessionId, status: 'WAITING' },
        });

        const resolvedCount = await prisma.handRaise.count({
            where: { sessionId, status: 'RESOLVED' },
        });

        return {
            totalDoubts: stats._count.id,
            resolvedDoubts: resolvedCount,
            activeInQueue,
            avgWaitTimeSeconds: stats._avg.waitTimeMs
                ? Math.round(stats._avg.waitTimeMs / 1000)
                : 0,
            maxWaitTimeSeconds: stats._max.waitTimeMs
                ? Math.round(stats._max.waitTimeMs / 1000)
                : 0,
        };
    }
}

export const sessionsService = new SessionsService();
