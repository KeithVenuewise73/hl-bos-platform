-- HL-BOS 0071: btree_gist, for BarberOS booking (0072).
--
-- The booking exclusion constraint ("one barber, one appointment at a time")
-- needs it. It is available but was not installed in production when the
-- recovery of 2026-11-04 read it, so it is enabled in a file of its own.
--
-- NOT APPLIED anywhere.
--
-- rollback:
--   drop extension if exists btree_gist;

create extension if not exists btree_gist with schema extensions;
