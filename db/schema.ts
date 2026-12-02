import { pgTable, text, integer, timestamp, index } from "drizzle-orm/pg-core";

export const pendaftar = pgTable(
  "pendaftar",
  {
    id: text("id").primaryKey(),
    waktu: timestamp("waktu", { withTimezone: true }).notNull().defaultNow(),
    nama: text("nama").notNull(),
    email: text("email").notNull(),
    hp: text("hp").notNull(),
    universitas: text("universitas").notNull(),
    jurusan: text("jurusan").notNull(),
    durasi: integer("durasi").notNull(),
    kantor: text("kantor"),
    tanggalMulai: text("tanggal_mulai"), // yyyy-mm-dd
    tanggalSelesai: text("tanggal_selesai"), // yyyy-mm-dd
    status: text("status").notNull().default("menunggu"),
    diterimaPada: timestamp("diterima_pada", { withTimezone: true }),
    zipUrl: text("zip_url"),
  },
  (t) => [index("pendaftar_status_idx").on(t.status), index("pendaftar_kantor_idx").on(t.kantor)]
);