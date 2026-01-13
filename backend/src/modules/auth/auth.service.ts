import prisma from '../../config/database.js';
import { Role } from '@prisma/client';

export interface CreateUserDto {
    name: string;
    role: Role;
}

export class AuthService {
    /**
     * Create a new user (simple registration)
     */
    async createUser(data: CreateUserDto) {
        return prisma.user.create({
            data: {
                name: data.name,
                role: data.role,
            },
        });
    }

    /**
     * Simple login - find or create user by name and role
     * In production, this would use proper authentication
     */
    async login(name: string, role: Role) {
        let user = await prisma.user.findFirst({
            where: { name, role },
        });

        if (!user) {
            user = await prisma.user.create({
                data: { name, role },
            });
        }

        return user;
    }

    /**
     * Get user by ID
     */
    async getUserById(id: string) {
        return prisma.user.findUnique({
            where: { id },
        });
    }
}

export const authService = new AuthService();
