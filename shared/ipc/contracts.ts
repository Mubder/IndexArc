import { z } from "zod";

export const healthVerify = {
  name: "health.verify",
  input: z.object({}).strict(),
  output: z.object({ ok: z.boolean(), reason: z.string() }).strict(),
} as const;

export const notesMigrate = {
  name: "notes.migrate",
  input: z.object({
    notes: z.array(z.object({ id: z.string(), title: z.string(), content: z.string() }).strict()),
  }).strict(),
  output: z.object({ changed: z.number().int().nonnegative() }).strict(),
} as const;

export const captureText = {
  name: "vault.capture",
  input: z.object({ text: z.string() }).strict(),
  output: z.object({ ok: z.boolean(), id: z.string().optional() }).strict(),
} as const;

export const commands = {
  "health.verify": healthVerify,
  "notes.migrate": notesMigrate,
  "vault.capture": captureText,
} as const;

export type CommandName = keyof typeof commands;
