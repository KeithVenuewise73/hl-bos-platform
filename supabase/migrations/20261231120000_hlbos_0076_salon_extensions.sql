-- hlbos_0076_salon_extensions — btree_gist, needed for the no-double-booking exclusion constraint.
-- Kept in its own file so the extension enable can be reviewed/approved separately.
-- BarberOS 0071 already enables it, so after that migration this is a no-op.
-- rollback: drop extension btree_gist (only if no other object uses it).
create extension if not exists btree_gist with schema extensions;
