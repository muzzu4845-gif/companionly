import { validationResult } from 'express-validator';
import { ApiError } from '../utils/ApiError.js';

export const validate = (req, _res, next) => {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    return next(
      new ApiError(
        400,
        'Please check the submitted information.',
        result.array().map((e) => e.msg)
      )
    );
  }
  return next();
};
