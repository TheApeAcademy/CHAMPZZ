import { z } from "zod";

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/, "Use 3 to 40 lowercase letters, numbers or hyphens.");

/** A picture PIN: 4 picks from 12 pictures, e.g. "3-0-11-7". */
export const pinSchema = z.string().regex(/^(1[01]|[0-9])(-(1[01]|[0-9])){3}$/, "Pick 4 pictures.");

export const usernameSchema = z.string().trim().toLowerCase().regex(/^[a-z]+-[a-z]+-[0-9]{2}$/);

export const POLICY_VERSION = "2026-12-24";

/** Username-only adults use this too: letters, numbers, dots, underscores. */
export const recoveryCodeSchema = z.string().trim().toUpperCase().transform((c) => c.replace(/[^A-Z0-9]/g, "")).pipe(z.string().length(12, "Recovery codes have 12 letters and numbers."));
