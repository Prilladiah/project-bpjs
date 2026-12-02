import { Redis } from "@upstash/redis";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { pendaftar } from "../db/schema";

const redis = new Redis({
  url: (process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL)!,
  token: (process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN)!,
});
const db = drizzle(neon(process.env.DATABASE_URL!));

async function main() {
  const all = (await redis.hgetall<Record<string, any>>("pendaftar")) ?? {};
  const rows = Object.values(all);
  console.log(`Ditemukan ${rows.length} pendaftar di Redis`);

  for (const p of rows) {
    await db
      .insert(pendaftar)
      .values({
        id: p.id,
        waktu: new Date(p.waktu),
        nama: p.nama,
        email: p.email,
        hp: p.hp,
        universitas: p.universitas,
        jurusan: p.jurusan,
        durasi: p.durasi,
        kantor: p.kantor ?? null,
        tanggalMulai: p.tanggalMulai ?? null,
        tanggalSelesai: p.tanggalSelesai ?? null,
        status: p.status ?? "menunggu",
        diterimaPada: p.diterimaPada ? new Date(p.diterimaPada) : null,
        zipUrl: p.zipUrl ?? null,
      })
      .onConflictDoNothing(); // aman dijalankan berulang
  }
  console.log("Selesai menyalin.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});