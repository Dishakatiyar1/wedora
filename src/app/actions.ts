"use server";
import { prisma } from "@/lib/prisma";

export async function getData() {
  return prisma.$queryRaw<Array<{ ok: number }>>`SELECT 1 AS ok`;
}
