import { AppError } from './errorHandler.js';

/**
 * Validates req[target] ('body' | 'query' | 'params') using a Zod schema.
 * Stores the parsed/coerced result back on req[target] so controllers get clean typed data.
 */
export function validate(schema, target = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || target,
        message: issue.message,
      }));
      return next(new AppError(400, 'Please check the highlighted input fields.', 'VALIDATION_ERROR', details));
    }
    req[target] = result.data;
    return next();
  };
}
