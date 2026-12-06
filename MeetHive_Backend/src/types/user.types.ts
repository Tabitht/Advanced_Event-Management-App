/**
 * @module src/Types/user.types.ts
 * @description Types for authenticated users and requests.
 */

import type { Request } from "express";
import type { Role } from "@prisma/client";

export interface AuthenticatedUser {
  id: string;
  role: Role;
}

export interface AuthenticationRequest extends Request {
  user?: AuthenticatedUser;
}
