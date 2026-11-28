export declare class AppError extends Error {
    readonly status: number;
    readonly code: string;
    constructor(status: number, code: string, message: string);
}
export declare function asyncHandler(handler: (req: import('express').Request, res: import('express').Response, next: import('express').NextFunction) => unknown): import('express').RequestHandler;
