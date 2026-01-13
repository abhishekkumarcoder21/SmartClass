import { Request, Response } from 'express';
import { authService } from './auth.service.js';
import { Role } from '@prisma/client';

export class AuthController {
    /**
     * POST /api/auth/register
     */
    async register(req: Request, res: Response) {
        try {
            const { name, role } = req.body;

            if (!name || !role) {
                return res.status(400).json({ error: 'Name and role are required' });
            }

            if (!['TEACHER', 'STUDENT'].includes(role)) {
                return res.status(400).json({ error: 'Role must be TEACHER or STUDENT' });
            }

            const user = await authService.createUser({ name, role: role as Role });

            return res.status(201).json({
                message: 'User created successfully',
                user: {
                    id: user.id,
                    name: user.name,
                    role: user.role,
                },
            });
        } catch (error) {
            console.error('Register error:', error);
            return res.status(500).json({ error: 'Failed to create user' });
        }
    }

    /**
     * POST /api/auth/login
     */
    async login(req: Request, res: Response) {
        try {
            const { name, role } = req.body;

            if (!name || !role) {
                return res.status(400).json({ error: 'Name and role are required' });
            }

            if (!['TEACHER', 'STUDENT'].includes(role)) {
                return res.status(400).json({ error: 'Role must be TEACHER or STUDENT' });
            }

            const user = await authService.login(name, role as Role);

            return res.status(200).json({
                message: 'Login successful',
                user: {
                    id: user.id,
                    name: user.name,
                    role: user.role,
                },
            });
        } catch (error) {
            console.error('Login error:', error);
            return res.status(500).json({ error: 'Login failed' });
        }
    }
}

export const authController = new AuthController();
