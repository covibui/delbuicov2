import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "recipes" ADD COLUMN "illustration_id" integer;
  ALTER TABLE "recipes" ADD CONSTRAINT "recipes_illustration_id_media_id_fk" FOREIGN KEY ("illustration_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "recipes_illustration_idx" ON "recipes" USING btree ("illustration_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "recipes" DROP CONSTRAINT "recipes_illustration_id_media_id_fk";
  
  DROP INDEX "recipes_illustration_idx";
  ALTER TABLE "recipes" DROP COLUMN "illustration_id";`)
}
