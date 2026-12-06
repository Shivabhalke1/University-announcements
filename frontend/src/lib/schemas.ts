import { z } from "zod";

export const manualTextSchema = z.object({
  title: z.string().max(500, "Title must be 500 characters or fewer").optional(),
  text: z
    .string()
    .trim()
    .min(20, "Please enter at least 20 characters of announcement text.")
    .max(100000, "Announcement text is too long (max 100,000 characters)."),
});

export type ManualTextFormValues = z.infer<typeof manualTextSchema>;
