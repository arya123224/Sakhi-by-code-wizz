declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        name: string;
        email: string | null;
        provider: string;
        joinedAt: string;
      };
      sessionToken?: string;
    }
  }
}

export {};
