\ir _fixtures.sql.inc

-- Agency OS pricing and payment terms (migration 0063): pricing is data, shapes are enforced,
-- only owner/admin manage the catalog, seeding is explicit, provisional and inactive.
begin;
select plan(10);
select tests.seed();

select tests.login_as(tests.uid('manager_a'));
select throws_ok($$select agency.save_offering(tests.uid('tenant_a'), 'x_offer', 'X', 'web', 'one_time')$$,
  '42501', null, 't_catalog_role: a manager cannot change the catalog');
select tests.logout();

select tests.login_as(tests.uid('owner_a'));
select is(agency.seed_launch_catalog(tests.uid('tenant_a')), 9, 't_seed: launch catalog loads nine offerings');
select tests.logout();

select is((select count(*)::int from agency.offerings where active), 0, 't_seed_inactive: nothing is active after seeding');
select is((select count(*)::int from agency.price_components where not provisional), 0, 't_seed_provisional: every seeded price is provisional');
select is((select amount_cents from agency.price_components pc join agency.offerings o on o.id=pc.offering_id
           where o.key='website_standard' and pc.kind='one_time'), 99500::bigint, 't_price_website: standard website is $995');
select is((select deposit_percent from agency.payment_terms pt join agency.offerings o on o.id=pt.offering_id
           where o.key='website_standard'), 50.00::numeric, 't_terms_website: 50% deposit');
select ok((select payment_before_start from agency.payment_terms pt join agency.offerings o on o.id=pt.offering_id
           where o.key='hscs_assessment'), 't_terms_assessment: payment due before the assessment starts');

select tests.login_as(tests.uid('owner_a'));
select throws_ok($$select agency.add_price_component(tests.uid('tenant_a'), (select id from agency.offerings where key='website_standard'), 'one_time', null)$$,
  '23514', null, 't_shape_amount: a fixed price without an amount is rejected');
select lives_ok($$select agency.add_price_component(tests.uid('tenant_a'), (select id from agency.offerings where key='website_standard'), 'deposit', null, 50)$$,
  't_shape_percent: a deposit may be a percent');
select tests.logout();

select tests.login_as(tests.uid('owner_b'));
select is((select count(*)::int from agency.offerings) + (select count(*)::int from agency.price_components), 0,
  't_isolation: tenant B sees none of tenant A''s catalog');
select tests.logout();

select * from finish();
rollback;
