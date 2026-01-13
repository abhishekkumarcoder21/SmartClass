import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';

interface HandRaise {
    id: string;
    queuePosition: number;
    question?: string;
    raisedAt: string;
    student: {
        id: string;
        name: string;
    };
}

interface SocketContextType {
    socket: Socket | null;
    isConnected: boolean;
    queue: HandRaise[];
    myPosition: number | null;
    myHandRaiseId: string | null;
    joinSession: (sessionId: string) => void;
    leaveSession: (sessionId: string) => void;
    raiseHand: (sessionId: string, question?: string) => void;
    lowerHand: (handRaiseId: string, sessionId: string) => void;
    callStudent: (handRaiseId: string, sessionId: string) => void;
    resolveHand: (handRaiseId: string, sessionId: string) => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export function SocketProvider({ children }: { children: ReactNode }) {
    const { user } = useAuth();
    const [socket, setSocket] = useState<Socket | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [queue, setQueue] = useState<HandRaise[]>([]);
    const [myPosition, setMyPosition] = useState<number | null>(null);
    const [myHandRaiseId, setMyHandRaiseId] = useState<string | null>(null);

    useEffect(() => {
        const newSocket = io('/', {
            autoConnect: true,
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 1000,
        });

        newSocket.on('connect', () => {
            console.log('🔌 Socket connected');
            setIsConnected(true);
        });

        newSocket.on('disconnect', () => {
            console.log('🔌 Socket disconnected');
            setIsConnected(false);
        });

        newSocket.on('session_joined', (data: { queue: HandRaise[] }) => {
            console.log('📚 Joined session, queue:', data.queue);
            setQueue(data.queue);

            // Check if current user is in queue
            if (user) {
                const myRaise = data.queue.find(h => h.student.id === user.id);
                if (myRaise) {
                    setMyPosition(myRaise.queuePosition);
                    setMyHandRaiseId(myRaise.id);
                }
            }
        });

        newSocket.on('queue_updated', (data: { queue: HandRaise[] }) => {
            console.log('📋 Queue updated:', data.queue);
            setQueue(data.queue);

            // Update my position
            if (user) {
                const myRaise = data.queue.find(h => h.student.id === user.id);
                if (myRaise) {
                    setMyPosition(myRaise.queuePosition);
                    setMyHandRaiseId(myRaise.id);
                } else {
                    setMyPosition(null);
                    setMyHandRaiseId(null);
                }
            }
        });

        newSocket.on('position_updated', (data: { position: number; total: number; handRaiseId: string; studentId?: string }) => {
            if (!data.studentId || (user && data.studentId === user.id)) {
                setMyPosition(data.position);
                if (data.handRaiseId) {
                    setMyHandRaiseId(data.handRaiseId);
                }
            }
        });

        newSocket.on('hand_lowered', () => {
            setMyPosition(null);
            setMyHandRaiseId(null);
        });

        newSocket.on('hand_resolved', (data: { studentId: string }) => {
            if (user && data.studentId === user.id) {
                setMyPosition(null);
                setMyHandRaiseId(null);
            }
        });

        newSocket.on('error', (data: { message: string }) => {
            console.error('Socket error:', data.message);
        });

        setSocket(newSocket);

        return () => {
            newSocket.close();
        };
    }, [user]);

    const joinSession = (sessionId: string) => {
        if (socket && user) {
            socket.emit('join_session', {
                sessionId,
                userId: user.id,
                userName: user.name,
                role: user.role,
            });
        }
    };

    const leaveSession = (sessionId: string) => {
        if (socket) {
            socket.emit('leave_session', { sessionId });
            setQueue([]);
            setMyPosition(null);
            setMyHandRaiseId(null);
        }
    };

    const raiseHand = (sessionId: string, question?: string) => {
        if (socket && user) {
            socket.emit('raise_hand', {
                sessionId,
                studentId: user.id,
                question,
            });
        }
    };

    const lowerHand = (handRaiseId: string, sessionId: string) => {
        if (socket) {
            socket.emit('lower_hand', { handRaiseId, sessionId });
        }
    };

    const callStudent = (handRaiseId: string, sessionId: string) => {
        if (socket) {
            socket.emit('call_student', { handRaiseId, sessionId });
        }
    };

    const resolveHand = (handRaiseId: string, sessionId: string) => {
        if (socket) {
            socket.emit('resolve_hand', { handRaiseId, sessionId });
        }
    };

    return (
        <SocketContext.Provider
            value={{
                socket,
                isConnected,
                queue,
                myPosition,
                myHandRaiseId,
                joinSession,
                leaveSession,
                raiseHand,
                lowerHand,
                callStudent,
                resolveHand,
            }}
        >
            {children}
        </SocketContext.Provider>
    );
}

export function useSocket() {
    const context = useContext(SocketContext);
    if (!context) {
        throw new Error('useSocket must be used within a SocketProvider');
    }
    return context;
}
