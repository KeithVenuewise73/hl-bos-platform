-- ===========================================================================
-- Review shop — migration 0061: paid downloads and printed novelty items.
--
--   1. Every shop function is service-role only; the tables admit nobody else.
--   2. The shop starts OFF with every product inactive.
--   3. Only an approved, public photo can be put on sale, and leaving public takes it off sale.
--   4. A visitor is offered products only when the shop is on and the photo is for sale;
--      a download needs a large copy.
--   5. Prices come from the products table; an order can only be started for something on offer.
--   6. A payment is recorded once, only for the exact amount, and a paid order cannot be rewritten.
--   7. Printed lines go to the print service once each.
-- ===========================================================================
begin;
select plan(35);

select is((select count(*)::int from pg_proc p where p.pronamespace = 'review'::regnamespace
            and p.proname in ('shop_settings','set_shop_enabled','set_for_sale','set_product','shop_offer','shop_products','order_download',
                              'start_order','order_session','order_paid','orders_to_print','line_printed')
            and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'))),
  0, 't_anon_and_authenticated_run_none_of_the_shop_functions');
select is((select count(*)::int from pg_proc p where p.pronamespace = 'review'::regnamespace
            and p.proname in ('shop_settings','set_shop_enabled','set_for_sale','set_product','shop_offer','shop_products','order_download',
                              'start_order','order_session','order_paid','orders_to_print','line_printed')
            and not has_function_privilege('service_role', p.oid, 'execute')), 0, 't_service_role_runs_them_all');
select is((select count(*)::int from information_schema.role_table_grants
            where table_schema = 'review' and table_name in ('shop_settings','products','orders','order_lines')
              and grantee in ('anon','authenticated','public')), 0, 't_the_shop_tables_admit_nobody_but_the_service');

-- 2. Starting state
select is((select enabled from review.shop_settings()), false, 't_the_shop_starts_off');
select is((select count(*)::int from review.products where active), 0, 't_every_product_starts_inactive');

-- fixture: one game, three photos; 1 and 2 approved + public, 3 only approved
create temp table ctx (k text primary key, v text);
grant all on ctx to public;
insert into ctx select 'b', batch_id::text from review.create_batch('Game one', 'Hockey', '2026-10-24', 'x', 3, 0,
  array[repeat('1', 64), repeat('2', 64), repeat('3', 64)]);
insert into storage.objects (bucket_id, name)
select 'review-photos', (select v from ctx where k = 'b') || '/' || repeat(n::text, 64) || '-' || kind || '.jpg'
  from generate_series(1, 3) n, (values ('web'), ('thumb'), ('large')) k(kind);
select review.commit_photos((select v from ctx where k = 'b')::uuid, jsonb_build_array(
  jsonb_build_object('hash', repeat('1', 64), 'filename', 'IMG_1.JPG', 'taken_at', '2026-10-24T10:00:00', 'web_bytes', 10),
  jsonb_build_object('hash', repeat('2', 64), 'filename', 'IMG_2.JPG', 'taken_at', '2026-10-24T10:01:00', 'web_bytes', 10),
  jsonb_build_object('hash', repeat('3', 64), 'filename', 'IMG_3.JPG', 'taken_at', '2026-10-24T10:02:00', 'web_bytes', 10)));
create temp table pid as select filename f, id from review.photos;
grant all on pid to public;
select review.set_folder_team((select id from review.folders where name = 'Game one'), (select id from review.teams where slug = 'cazenovia-chiefs'));
select review.decide(array(select id from pid), 'approved', null, null);
select review.mark_public(array(select id from pid where f in ('IMG_1.JPG', 'IMG_2.JPG')));
select review.attach_large(repeat('1', 64), 2500000);

-- 3. Putting photos on sale
select is(review.set_for_sale(array(select id from pid), true), 2, 't_only_the_two_public_photos_can_go_on_sale');
select is((select for_sale from review.photos where file_hash = repeat('3', 64)), false, 't_a_photo_that_is_not_public_stays_off_sale');
select is(review.set_for_sale(array(select id from pid), true), 0, 't_doing_it_twice_changes_nothing');
select throws_ok($$select review.set_for_sale(array[]::uuid[], null)$$, '22023', null, 't_on_or_off_is_required');
select is((select for_sale from review.shop_settings()), 2::bigint, 't_the_owner_sees_how_many_are_on_sale');

-- 4. What a visitor is offered
select is((select count(*)::int from review.shop_offer((select id from pid where f = 'IMG_1.JPG'))), 0, 't_nothing_is_offered_while_the_shop_is_off');
select review.set_shop_enabled(true);
select is((select count(*)::int from review.shop_offer((select id from pid where f = 'IMG_1.JPG'))), 0, 't_nothing_is_offered_while_every_product_is_inactive');
select review.set_product('download_large', 700, true);
select throws_ok($$select review.set_product('mug_11oz', null, true)$$, '22023', null, 't_a_printed_product_cannot_go_on_before_it_has_a_print_code');
select throws_ok($$select review.set_product('mug_11oz', null, true, 'MUG-ABC')$$, '22023', null, 't_a_print_code_must_be_a_number');
select review.set_product('mug_11oz', null, true, '4012');
select is((select partner_sku from review.shop_products() where key = 'mug_11oz'), '4012', 't_the_print_code_is_saved');
select is((select array_agg(key order by key) from review.shop_offer((select id from pid where f = 'IMG_1.JPG'))),
  array['download_large','mug_11oz'], 't_active_products_are_offered_for_a_photo_on_sale');
select is((select price_cents from review.shop_offer((select id from pid where f = 'IMG_1.JPG')) where key = 'download_large'),
  700, 't_the_price_is_the_one_the_owner_set');
select is((select array_agg(key) from review.shop_offer((select id from pid where f = 'IMG_2.JPG'))),
  array['mug_11oz'], 't_a_download_is_not_offered_for_a_photo_with_no_large_copy');
select is((select count(*)::int from review.shop_offer((select id from pid where f = 'IMG_3.JPG'))), 0, 't_a_photo_not_for_sale_has_no_offer');
select throws_ok($$select review.set_product('download_large', 5, null)$$, '22023', null, 't_a_price_under_a_dollar_is_refused');
select throws_ok($$select review.set_product('nope', 500, null)$$, '22023', null, 't_an_unknown_product_is_refused');

-- 5. Starting an order
select is((select count(*)::int from review.start_order((select id from pid where f = 'IMG_3.JPG'), 'mug_11oz', 1)), 0, 't_no_order_for_a_photo_not_on_offer');
select is((select count(*)::int from review.start_order((select id from pid where f = 'IMG_2.JPG'), 'tshirt', 1)), 0, 't_no_order_for_a_product_not_on_offer');
select throws_ok($$select review.start_order((select id from pid where f = 'IMG_2.JPG'), 'mug_11oz', 0)$$, '22023', null, 't_a_quantity_of_zero_is_refused');
create temp table ord as select * from review.start_order((select id from pid where f = 'IMG_2.JPG'), 'mug_11oz', 2);
grant all on ord to public;
select is((select total_cents from ord), 3600, 't_the_total_is_price_times_quantity_from_the_table');

-- 6. Payment
select review.order_session((select order_id from ord), 'cs_test_1');
select throws_ok($$select review.order_session((select order_id from ord), 'cs_test_2')$$, '22023', null, 't_an_order_takes_one_payment_session');
select is((select count(*)::int from review.order_paid('cs_unknown', 3600, 'a@b.co', null)), 0, 't_an_unknown_payment_is_ignored');
select throws_ok($$select review.order_paid('cs_test_1', 100, 'a@b.co', null)$$, '22023', null, 't_a_payment_of_the_wrong_amount_is_refused');

-- 7. Printing (a second order, paid correctly)
create temp table ord2 as select * from review.start_order((select id from pid where f = 'IMG_1.JPG'), 'mug_11oz', 1);
grant all on ord2 to public;
select review.order_session((select order_id from ord2), 'cs_test_9');
select is((select newly_paid from review.order_paid('cs_test_9', 1800, 'a@b.co', '{"name":"A"}'::jsonb)), true, 't_a_correct_payment_is_recorded');
select is((select newly_paid from review.order_paid('cs_test_9', 1800, 'a@b.co', '{"name":"A"}'::jsonb)), false, 't_a_repeated_payment_notice_changes_nothing');
select throws_ok($$update review.order_lines set qty = 9 where order_id = (select order_id from ord2)$$, '23514', null, 't_a_paid_order_cannot_be_rewritten');
select is((select count(*)::int from review.orders_to_print()), 1, 't_the_paid_printed_line_waits_to_be_printed');
select review.line_printed((select line_id from review.orders_to_print() limit 1), 'PF-1001');
select is((select status from review.orders where id = (select order_id from ord2)), 'fulfilling', 't_the_order_moves_on_once_every_line_is_with_the_printer');

-- 8. The paid download
select is((select count(*)::int from review.order_download('cs_test_9')), 0, 't_a_paid_printed_order_has_no_download');
select is((select count(*)::int from review.order_download('cs_nothing')), 0, 't_an_unknown_session_has_no_download');

select * from finish();
rollback;
