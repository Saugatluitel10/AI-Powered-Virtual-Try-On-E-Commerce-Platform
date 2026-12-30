import { z } from "zod";
import { db } from "@/lib/server/db";
import { requireUser } from "@/lib/server/auth";
import { body, handler, json } from "@/lib/server/http";
import { MEASUREMENT_LIMITS } from "@/lib/size-recommendation";

const measurement = z
  .number()
  .finite()
  .min(MEASUREMENT_LIMITS.min)
  .max(MEASUREMENT_LIMITS.max)
  .nullable();
const schema = z
  .object({ bustCm: measurement, waistCm: measurement, hipsCm: measurement })
  .strict();
const select = { bustCm: true, waistCm: true, hipsCm: true } as const;
export const GET = handler(async (request) => {
  const { id } = await requireUser(request);
  return json({ measurements: await db.bodyProfile.findUnique({ where: { userId: id }, select }) });
});
export const PUT = handler(async (request) => {
  const { id } = await requireUser(request);
  const data = schema.parse(await body(request));
  return json({
    measurements: await db.bodyProfile.upsert({
      where: { userId: id },
      create: { userId: id, ...data },
      update: data,
      select,
    }),
  });
});
export const DELETE = handler(async (request) => {
  const { id } = await requireUser(request);
  await db.bodyProfile.deleteMany({ where: { userId: id } });
  return json({ ok: true });
});
