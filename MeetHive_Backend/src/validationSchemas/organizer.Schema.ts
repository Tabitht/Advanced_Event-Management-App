import { z } from "zod";

const OrganizerProfileSchema = z.object({
  name: z.string().trim().min(2).max(100),
  bio: z.string().trim().max(2000).optional(),
  logoUrl: z.url().optional(),
  bannerUrl: z.url().optional(),
});

const UpdateOrganizerSchema = OrganizerProfileSchema.partial();

export { OrganizerProfileSchema, UpdateOrganizerSchema };
