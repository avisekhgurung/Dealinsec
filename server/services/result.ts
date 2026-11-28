/** The service layer's result shape: `{ ok: true, ...data }` or a refusal with an HTTP status, a stable code and
 *  words to show. */
import type { z } from "zod";
import type { User } from "@shared/schema";

export type Fail = { ok: false; status: number; code: string; message: string; [extra: string]: unknown };
export type Result<T> = ({ ok: true } & T) | Fail;
/** The person a service acts for: at least their id and workspace. */
export type Who = Pick<User, "id" | "organizationId"> & Partial<User>;

export const fail = (status: number, code: string, message: string, extra: Record<string, unknown> = {}): Fail => ({ ok: false, status, code, message, ...extra });
export const firstIssue = (e: z.ZodError) => e.issues[0]?.message ?? "That isn't valid.";
