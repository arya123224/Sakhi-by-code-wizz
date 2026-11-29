export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function asyncHandler(
  handler: (req: import('express').Request, res: import('express').Response, next: import('express').NextFunction) => unknown,
): import('express').RequestHandler {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}
