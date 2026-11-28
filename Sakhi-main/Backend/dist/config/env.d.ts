import 'dotenv/config';
export declare const env: {
    appOrigins: string[];
    cookieSecure: boolean;
    NODE_ENV: "development" | "test" | "production";
    PORT: number;
    APP_ORIGINS: string;
    DATABASE_URL: string;
    SESSION_COOKIE_NAME: string;
    SESSION_TTL_DAYS: number;
    COOKIE_SECURE: string;
    GEMINI_API_KEY: string;
    GEMINI_MODEL: string;
    OPENROUTER_API_KEY: string;
    OPENROUTER_MODEL: string;
    DATA_ENCRYPTION_KEY: string;
    AWS_BEARER_TOKEN_BEDROCK: string;
};
