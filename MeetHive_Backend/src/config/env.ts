import "dotenv/config";
import { z } from "zod";

const optionalString = z.preprocess(
  (value: unknown) => (value === "" ? undefined : value),
  z.string().trim().min(1).optional()
);

const optionalPort = z.preprocess(
  (value: unknown) => (value === "" ? undefined : value),
  z.coerce.number().int().min(1).max(65535).optional()
);

const encryptionKeySchema = z
  .string()
  .regex(
    /^[A-Za-z0-9+/]{43}=$/,
    "EMAIL_OUTBOX_ENCRYPTION_KEY must be a valid 32-byte Base64 key."
  )
  .refine(
    (value) => Buffer.from(value, "base64").length === 32,
    "EMAIL_OUTBOX_ENCRYPTION_KEY must decode to exactly 32 bytes."
  );

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  PORT: z.coerce.number().int().min(1).max(65535).default(5000),

  DATABASE_URL: z.url(),

  DB_USER: optionalString,
  DB_PASSWORD: optionalString,
  DB_HOST: optionalString,
  DB_PORT: optionalPort,
  DB_NAME: optionalString,

  JWT_SECRET: z.string().min(32),
  JWT_ISSUER: z.string().trim().min(1),
  JWT_AUDIENCE: z.string().trim().min(1),

  ACCESS_TOKEN_EXPIRES_IN: z.coerce.number().int().positive(),
  REFRESH_TOKEN_EXPIRES_IN: z.coerce.number().int().positive(),
  RESET_PASSWORD_TOKEN_EXPIRES_IN: z.coerce.number().int().positive(),
  VERIFICATION_TOKEN_EXPIRES_AT: z.coerce.number().int().positive(),

  EMAIL_OUTBOX_ENCRYPTION_KEY: encryptionKeySchema,

  COOKIE_DOMAIN: optionalString,

  FRONTEND_URL: z.url(),

  RESEND_API_KEY: optionalString,

  PAYSTACK_SECRET_KEY: optionalString,
  PAYSTACK_PUBLIC_KEY: optionalString,

  CLOUDINARY_CLOUD_NAME: optionalString,
  CLOUDINARY_API_KEY: optionalString,
  CLOUDINARY_API_SECRET: optionalString,
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  const errors = result.error.issues
    .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
    .join("\n");

  throw new Error(`Invalid environment configuration:\n${errors}`);
}

export const env = result.data;

export type Env = z.infer<typeof envSchema>;
