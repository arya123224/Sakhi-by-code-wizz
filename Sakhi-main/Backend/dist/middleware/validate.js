import { AppError } from '../lib/errors.js';
export function validateBody(schema) {
    return (req, _res, next) => {
        const parsed = schema.safeParse(req.body);
        if (!parsed.success) {
            next(new AppError(400, 'VALIDATION_ERROR', parsed.error.issues.map((issue) => issue.message).join('; ')));
            return;
        }
        req.body = parsed.data;
        next();
    };
}
//# sourceMappingURL=validate.js.map