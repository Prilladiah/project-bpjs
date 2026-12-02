CREATE TABLE "pendaftar" (
	"id" text PRIMARY KEY NOT NULL,
	"waktu" timestamp with time zone DEFAULT now() NOT NULL,
	"nama" text NOT NULL,
	"email" text NOT NULL,
	"hp" text NOT NULL,
	"universitas" text NOT NULL,
	"jurusan" text NOT NULL,
	"durasi" integer NOT NULL,
	"kantor" text,
	"tanggal_mulai" text,
	"tanggal_selesai" text,
	"status" text DEFAULT 'menunggu' NOT NULL,
	"diterima_pada" timestamp with time zone,
	"zip_url" text
);
--> statement-breakpoint
CREATE INDEX "pendaftar_status_idx" ON "pendaftar" USING btree ("status");--> statement-breakpoint
CREATE INDEX "pendaftar_kantor_idx" ON "pendaftar" USING btree ("kantor");