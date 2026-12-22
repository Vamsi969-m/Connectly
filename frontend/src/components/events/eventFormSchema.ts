import { z } from "zod";
import type { EventCategory } from "../../types";

const CATEGORY_VALUES = [
  "Sports",
  "Technology",
  "Education",
  "Entertainment",
  "Travel",
  "Fitness",
  "Social",
  "Other",
] as const;

export const EVENT_CATEGORIES: EventCategory[] = [...CATEGORY_VALUES];

export interface EventFormValues {
  title: string;
  description: string;
  category: EventCategory;
  image: string;
  address: string;
  date: string;
  startTime: string;
  endTime: string;
  maxParticipants: number;
  isPrivate: boolean;
}

export function buildEventFormSchema(options: { requireFuture: boolean }) {
  const schema = z
    .object({
      title: z
        .string()
        .trim()
        .min(3, "Title must be at least 3 characters")
        .max(100, "Title cannot exceed 100 characters"),
      description: z
        .string()
        .trim()
        .min(10, "Description must be at least 10 characters")
        .max(1000, "Description cannot exceed 1000 characters"),
      category: z.enum(CATEGORY_VALUES),
      image: z
        .string()
        .trim()
        .refine(
          (val) => !val || /^https?:\/\/.+/i.test(val),
          "Image must be a valid http(s) URL"
        ),
      address: z
        .string()
        .trim()
        .min(3, "Please enter a venue or neighborhood address"),
      date: z.string().min(1, "Event date is required"),
      startTime: z
        .string()
        .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM 24-hour format"),
      endTime: z
        .string()
        .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM 24-hour format"),
      maxParticipants: z
        .number()
        .int("Must be a whole number")
        .min(2, "Minimum 2 participants")
        .max(500, "Maximum 500 participants"),
      isPrivate: z.boolean(),
    })
    .refine((data) => data.startTime < data.endTime, {
      message: "End time must be after start time",
      path: ["endTime"],
    });

  if (!options.requireFuture) return schema;

  return schema.refine(
    (data) => {
      const combined = new Date(`${data.date}T${data.startTime}:00`);
      return !Number.isNaN(combined.getTime()) && combined > new Date();
    },
    {
      message: "Event date and start time must be in the future",
      path: ["date"],
    }
  );
}
