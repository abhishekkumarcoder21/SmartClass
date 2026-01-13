import { Server, Socket } from 'socket.io';
import { handRaisesService } from '../modules/hand-raises/hand-raises.service.js';

interface JoinSessionData {
    sessionId: string;
    userId: string;
    userName: string;
    role: 'TEACHER' | 'STUDENT';
}

interface RaiseHandData {
    sessionId: string;
    studentId: string;
    question?: string;
}

interface HandActionData {
    handRaiseId: string;
    sessionId: string;
}

/**
 * Socket.io handler for real-time queue updates
 */
export function setupSocketHandlers(io: Server) {
    io.on('connection', (socket: Socket) => {
        console.log(`🔌 Client connected: ${socket.id}`);

        // Join session room
        socket.on('join_session', async (data: JoinSessionData) => {
            const { sessionId, userId, userName, role } = data;

            // Join the session room
            socket.join(sessionId);

            // Store user info in socket data
            socket.data = { userId, userName, role, sessionId };

            console.log(`👤 ${userName} (${role}) joined session: ${sessionId}`);

            // Send current queue state to the joining user
            const queue = await handRaisesService.getSessionQueue(sessionId);
            socket.emit('session_joined', {
                sessionId,
                queue,
                message: `Welcome to the session!`
            });

            // Notify others in the room
            socket.to(sessionId).emit('user_joined', {
                userId,
                userName,
                role,
            });
        });

        // Leave session room
        socket.on('leave_session', (data: { sessionId: string }) => {
            socket.leave(data.sessionId);
            console.log(`👋 ${socket.data?.userName} left session: ${data.sessionId}`);

            socket.to(data.sessionId).emit('user_left', {
                userId: socket.data?.userId,
                userName: socket.data?.userName,
            });
        });

        // Raise hand event
        socket.on('raise_hand', async (data: RaiseHandData) => {
            try {
                const { sessionId, studentId, question } = data;

                // Add to queue
                const handRaise = await handRaisesService.raiseHand({
                    sessionId,
                    studentId,
                    question,
                });

                // Get updated queue
                const queue = await handRaisesService.getSessionQueue(sessionId);

                // Broadcast updated queue to all in session
                io.to(sessionId).emit('queue_updated', { queue });

                // Send individual position to the student
                socket.emit('position_updated', {
                    position: handRaise.queuePosition,
                    total: queue.length,
                    handRaiseId: handRaise.id,
                });

                console.log(`✋ ${socket.data?.userName} raised hand in session ${sessionId}`);
            } catch (error: any) {
                socket.emit('error', { message: error.message });
            }
        });

        // Lower hand event
        socket.on('lower_hand', async (data: HandActionData) => {
            try {
                const { handRaiseId, sessionId } = data;
                const studentId = socket.data?.userId;

                await handRaisesService.lowerHand(handRaiseId, studentId);

                // Get updated queue and broadcast
                const queue = await handRaisesService.getSessionQueue(sessionId);
                io.to(sessionId).emit('queue_updated', { queue });

                // Notify the student
                socket.emit('hand_lowered', { success: true });

                // Update positions for all waiting students
                await broadcastPositionUpdates(io, sessionId);

                console.log(`👇 ${socket.data?.userName} lowered hand`);
            } catch (error: any) {
                socket.emit('error', { message: error.message });
            }
        });

        // Call on student (Teacher action)
        socket.on('call_student', async (data: HandActionData) => {
            try {
                const { handRaiseId, sessionId } = data;

                const handRaise = await handRaisesService.callStudent(handRaiseId);

                // Get updated queue and broadcast
                const queue = await handRaisesService.getSessionQueue(sessionId);
                io.to(sessionId).emit('queue_updated', { queue });

                // Notify the specific student they've been called
                io.to(sessionId).emit('student_called', {
                    studentId: handRaise.studentId,
                    studentName: handRaise.student.name,
                });

                console.log(`📢 Teacher called on ${handRaise.student.name}`);
            } catch (error: any) {
                socket.emit('error', { message: error.message });
            }
        });

        // Resolve hand (Teacher action)
        socket.on('resolve_hand', async (data: HandActionData) => {
            try {
                const { handRaiseId, sessionId } = data;

                const handRaise = await handRaisesService.resolveHand(handRaiseId);

                // Get updated queue and broadcast
                const queue = await handRaisesService.getSessionQueue(sessionId);
                io.to(sessionId).emit('queue_updated', { queue });

                // Notify the student their hand was resolved
                io.to(sessionId).emit('hand_resolved', {
                    studentId: handRaise.studentId,
                    waitTimeMs: handRaise.waitTimeMs,
                    waitTimeSeconds: handRaise.waitTimeMs ? Math.round(handRaise.waitTimeMs / 1000) : 0,
                });

                // Update positions for remaining students
                await broadcastPositionUpdates(io, sessionId);

                console.log(`✅ Resolved hand for ${handRaise.student.name} (waited ${Math.round((handRaise.waitTimeMs || 0) / 1000)}s)`);
            } catch (error: any) {
                socket.emit('error', { message: error.message });
            }
        });

        // Disconnect handler
        socket.on('disconnect', () => {
            console.log(`🔌 Client disconnected: ${socket.id}`);
        });
    });
}

/**
 * Broadcast position updates to all waiting students in a session
 */
async function broadcastPositionUpdates(io: Server, sessionId: string) {
    const queue = await handRaisesService.getSessionQueue(sessionId);

    queue.forEach((item, index) => {
        io.to(sessionId).emit('position_updated', {
            studentId: item.studentId,
            position: index + 1,
            total: queue.length,
            handRaiseId: item.id,
        });
    });
}
