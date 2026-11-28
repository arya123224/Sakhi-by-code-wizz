import type { Response } from 'express';
export type SafeUser = {
    id: string;
    name: string;
    email: string | null;
    provider: string;
    joinedAt: Date;
};
export declare function registerWithPassword(name: string, email: string, password: string): Promise<SafeUser>;
export declare function authenticateWithPassword(email: string, password: string): Promise<SafeUser>;
export declare function createSession(userId: string, res: Response): Promise<void>;
export declare function revokeSession(token: string | undefined): Promise<void>;
