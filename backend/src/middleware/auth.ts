import { Request, Response, NextFunction } from 'express';

// Extended Request interface with user info
export interface AuthRequest extends Request {
    user?: {
        id: string;
        name: string;
        role: 'TEACHER' | 'STUDENT';
    };
}

/**
 * Simple auth middleware - extracts user info from headers
 * In production, this would verify JWT tokens
 */
export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
    const userId = req.headers['x-user-id'] as string;
    const userName = req.headers['x-user-name'] as string;
    const userRole = req.headers['x-user-role'] as 'TEACHER' | 'STUDENT';

    if (!userId || !userRole) {
        return res.status(401).json({ error: 'Authentication required' });
    }

    req.user = {
        id: userId,
        name: userName || 'Unknown',
        role: userRole,
    };

    next();
}

/**
 * Role-based access control middleware
 */
export function requireRole(...roles: ('TEACHER' | 'STUDENT')[]) {
    return (req: AuthRequest, res: Response, next: NextFunction) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Authentication required' });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Access denied. Insufficient permissions.' });
        }

        next();
    };
}
