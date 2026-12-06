/**
 * @module src/Middleware/validation.middleware.ts
 * @description Validates request bodies against Zod schemas.
 */

import type { Request, Response, NextFunction } from "express";
import type { ZodType } from "zod";
import HttpError from "../Utils/httpError.js";

const validate =
  (schema: ZodType) =>
  (request: Request, _response: Response, next: NextFunction): void => {
    const result = schema.safeParse(request.body);

    if (!result.success) {
      const message = result.error.issues
        .map((issue) => `${issue.path.join(".") || "body"}: ${issue.message}`)
        .join(", ");

      next(new HttpError(400, message));
      return;
    }

    request.body = result.data;
    next();
  };

export default validate;
