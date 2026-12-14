import { z } from "zod";
import { APPLICATION_STATUSES } from "./types";

const MAX_TEXT_LENGTH = 100;
const MAX_NOTES_LENGTH = 2000;

const requiredText = (label: string) =>
  z
    .string(`${label} is required`)
    .trim()
    .min(1, `${label} is required`)
    .max(
      MAX_TEXT_LENGTH,
      `${label} must be ${MAX_TEXT_LENGTH} characters or fewer`,
    );

export const JobInputSchema = z.object({
  company: requiredText("Company"),
  role: requiredText("Role"),
  status: z.enum(APPLICATION_STATUSES, "Invalid status"),
  // A field that isn't sent is missing from Object.fromEntries(formData), so it
  // arrives here as undefined (formData.get would return null instead).
  notes: z
    .string("Invalid notes")
    .trim()
    .max(
      MAX_NOTES_LENGTH,
      `Notes must be ${MAX_NOTES_LENGTH} characters or fewer`,
    )
    .default("")
    .transform((value) => value || null),
});

export type JobInput = z.infer<typeof JobInputSchema>;

// Form fields always arrive as strings, so convert before checking.
export const JobIdSchema = z.coerce.number().int().positive();
