# Backup and restore

Two things hold business data: the **PostgreSQL database** and the **upload folder** (`STORAGE_DIR`, with
`private/` customer documents and `public/` media). Back up both, keep copies off the hosting provider, and encrypt
them — they contain customer data.

## Database

Most managed providers (Neon, Supabase, RDS…) offer automatic daily backups and point-in-time recovery; enable it.
For manual or additional backups:

```bash
# Backup (custom format, compressed)
pg_dump --format=custom --no-owner --file=smartinnovate-$(date +%F).dump "$DATABASE_URL"

# Restore into an EMPTY database (never over the live one)
createdb smartinnovate_restore
pg_restore --no-owner --dbname="postgresql://.../smartinnovate_restore" smartinnovate-2026-12-21.dump
```

Check the restored copy (`npx prisma migrate status` with `DATABASE_URL` pointed at it, sign in, open a few records)
before switching the application to it.

## Files

```bash
# Backup
tar -czf storage-$(date +%F).tgz -C "$STORAGE_DIR" .
# Restore
mkdir -p "$STORAGE_DIR" && tar -xzf storage-2026-12-21.tgz -C "$STORAGE_DIR"
```

Database rows (`Document.key`, `MediaAsset.key`) point to files in this folder, so restore database and files from
the same point in time.

## Schedule

| What | How often | Keep |
| --- | --- | --- |
| Database | Daily automatic + before every migration | 30 days |
| Files | Daily | 30 days |
| Restore test | Quarterly | — |
