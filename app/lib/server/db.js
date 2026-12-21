import "server-only";
import { PrismaClient } from "@prisma/client";

const g = globalThis;
export const db = g.__siPrisma || new PrismaClient({ log: ["error"] });
if (process.env.NODE_ENV !== "production") g.__siPrisma = db;

export const databaseConfigured = () => Boolean(process.env.DATABASE_URL);
