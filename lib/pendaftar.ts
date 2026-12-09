import { unstable_noStore as noStore } from "next/cache";
import { randomUUID } from "crypto";
import JSZip from "jszip";
import { put, del } from "@vercel/blob";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { hariIni, tambahBulan } from "./tanggal";

export type Status = "menunggu" | "diterima" | "ditolak";

export type Pendaftar = {
  id: string;
  waktu: string;
  nama: string;
  email: string;
  hp: string;
  universitas: string;
  jurusan: string;
  durasi: number;
  kantor?: string;
  tanggalMulai?: string;
  tanggalSelesai?: string;
  status?: Status;
  diterimaPada?: string;
  zipUrl?: string;
};

export type Berkas = { cv: Blob; surat: Blob; proposal: Blob };

const T = schema.pendaftar;

async function coba<R>(fn: () => Promise<R>, kali = 3): Promise<R> {
  let err: unknown;
  for (let i = 0; i < kali; i++) {
    try {
      return await fn();
    } catch (e) {
      err = e;
      await new Promise((r) => setTimeout(r, 400 * (i + 1)));
    }
  }
  throw err;
}

export const statusOf = (p: Pendaftar): Status => p.status ?? "menunggu";

export function namaAman(nama: string) {
  return nama.replace(/[\\/:*?"<>|\x00-\x1f]/g, "").replace(/\s+/g, " ").trim().slice(0, 80) || "Pendaftar";
}

function ke(r: typeof T.$inferSelect): Pendaftar {
  return {
    id: r.id,
    waktu: r.waktu.toISOString(),
    nama: r.nama,
    email: r.email,
    hp: r.hp,
    universitas: r.universitas,
    jurusan: r.jurusan,
    durasi: r.durasi,
    kantor: r.kantor ?? undefined,
    tanggalMulai: r.tanggalMulai ?? undefined,
    tanggalSelesai: r.tanggalSelesai ?? undefined,
    status: r.status as Status,
    diterimaPada: r.diterimaPada?.toISOString(),
    zipUrl: r.zipUrl ?? undefined,
  };
}

export async function listPendaftar(): Promise<Pendaftar[]> {
  noStore();
  const rows = await coba(() => db.select().from(T).orderBy(desc(T.waktu)));
  return rows.map(ke);
}

export async function getPendaftar(id: string) {
  noStore();
  const [r] = await coba(() => db.select().from(T).where(eq(T.id, id)).limit(1));
  return r ? ke(r) : undefined;
}

export async function simpanPendaftar(
  data: Omit<Pendaftar, "id" | "waktu" | "zipUrl" | "status" | "diterimaPada">,
  berkas: Berkas
) {
  const id = randomUUID();

  const zip = new JSZip();
  const folder = zip.folder(namaAman(data.nama))!;
  folder.file("CV.pdf", await berkas.cv.arrayBuffer());
  folder.file("Surat Permohonan.pdf", await berkas.surat.arrayBuffer());
  folder.file("Proposal.pdf", await berkas.proposal.arrayBuffer());
  const buf = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });

  const blob = await put(`berkas/${id}.zip`, buf, {
    access: "public",
    addRandomSuffix: true,
    contentType: "application/zip",
  });

  const [r] = await db
    .insert(T)
    .values({
      id,
      nama: data.nama,
      email: data.email,
      hp: data.hp,
      universitas: data.universitas,
      jurusan: data.jurusan,
      durasi: data.durasi,
      kantor: data.kantor ?? null,
      tanggalMulai: data.tanggalMulai ?? null,
      tanggalSelesai: data.tanggalSelesai ?? null,
      status: "menunggu",
      zipUrl: blob.url,
    })
    .returning();
  return ke(r);
}

export async function ubahStatus(id: string, status: Status) {
  if (!/^[\w-]+$/.test(id)) return;
  const p = await getPendaftar(id);
  if (!p) return;
  const diterimaPada =
    status === "diterima" ? new Date(p.diterimaPada ?? Date.now()) : null;
  await db.update(T).set({ status, diterimaPada }).where(eq(T.id, id));
}

export async function hapusPendaftar(id: string) {
  if (!/^[\w-]+$/.test(id)) return;
  const p = await getPendaftar(id);
  if (p?.zipUrl) await del(p.zipUrl).catch(() => {});
  await db.delete(T).where(eq(T.id, id));
}

export async function hapusKadaluarsa(): Promise<number> {
  const today = hariIni();
  let n = 0;
  for (const p of await listPendaftar()) {
    if (p.tanggalSelesai && tambahBulan(p.tanggalSelesai, 1) < today) {
      await hapusPendaftar(p.id);
      n++;
    }
  }
  return n;
}

export const addPendaftar = simpanPendaftar;