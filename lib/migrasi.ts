import { redis } from "./store";
import type { Pendaftar } from "./pendaftar";

const VERSI_KEY = "schema-version";
const HASH = "pendaftar";

type Migrasi = { versi: number; nama: string; jalan: () => Promise<number> };

// Tambahkan migrasi baru di bagian bawah dengan nomor versi berikutnya. Jangan ubah yang lama.
const DAFTAR: Migrasi[] = [
  {
    versi: 1,
    nama: "status default 'menunggu' untuk pendaftar lama",
    jalan: async () => {
      const all = (await redis.hgetall<Record<string, Pendaftar>>(HASH)) ?? {};
      let n = 0;
      for (const [id, p] of Object.entries(all)) {
        if (!p.status) {
          await redis.hset(HASH, { [id]: { ...p, status: "menunggu" } });
          n++;
        }
      }
      return n;
    },
  },
  {
    versi: 2,
    nama: "isi diterimaPada untuk yang sudah diterima",
    jalan: async () => {
      const all = (await redis.hgetall<Record<string, Pendaftar>>(HASH)) ?? {};
      let n = 0;
      for (const [id, p] of Object.entries(all)) {
        if (p.status === "diterima" && !p.diterimaPada) {
          await redis.hset(HASH, { [id]: { ...p, diterimaPada: new Date().toISOString() } });
          n++;
        }
      }
      return n;
    },
  },
];

export async function jalankanMigrasi() {
  const sekarang = Number((await redis.get<number>(VERSI_KEY)) ?? 0);
  const hasil: { versi: number; nama: string; diubah: number }[] = [];

  for (const m of DAFTAR.filter((x) => x.versi > sekarang).sort((a, b) => a.versi - b.versi)) {
    const diubah = await m.jalan();
    await redis.set(VERSI_KEY, m.versi); // simpan setelah tiap migrasi berhasil
    hasil.push({ versi: m.versi, nama: m.nama, diubah });
  }
  return { versiSekarang: Math.max(sekarang, ...DAFTAR.map((m) => (hasil.some((h) => h.versi === m.versi) ? m.versi : 0))), hasil };
}