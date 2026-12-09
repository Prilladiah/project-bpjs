import { NextResponse } from "next/server";
import { redis } from "@/lib/store";
import { listPendaftar } from "@/lib/pendaftar";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const key = new URL(req.url).searchParams.get("key");
  if (!secret || key !== secret) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const hasil: Record<string, unknown> = {
    waktu: new Date().toISOString(),
    deployment: process.env.VERCEL_URL ?? "lokal",
    punyaDatabaseUrl: !!process.env.DATABASE_URL,
  };
  try {
    hasil.jumlahDiRedis = await redis.hlen("pendaftar");
  } catch (e) {
    hasil.errorRedis = e instanceof Error ? e.message : String(e);
  }
  try {
    hasil.jumlahLewatKode = (await listPendaftar()).length;
  } catch (e) {
    hasil.errorKode = e instanceof Error ? e.message : String(e);
  }
  return NextResponse.json(hasil);
}