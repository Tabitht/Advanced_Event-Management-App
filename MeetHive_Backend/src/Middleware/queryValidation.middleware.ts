import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

import HttpError from "../Utils/httpError.js";

const validateQuery =
  (schema: ZodType) =>
  (request: Request, _response: Response, next: NextFunction): void => {
    const result = schema.safeParse(request.query);

    if (!result.success) {
      const message = result.error.issues
        .map((issue) => `${issue.path.join(".") || "query"}: ${issue.message}`)
        .join(", ");

      next(new HttpError(400, message));
      return;
    }

    request.query = result.data as Request["query"];
    next();
  };

export default validateQuery;
