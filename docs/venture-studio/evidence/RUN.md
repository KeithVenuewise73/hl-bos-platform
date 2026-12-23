# Lifecycle test run

Products on record: 166

| Opportunity                                | Quality | Fit | Feasibility | Commercial | Action            | Qualified   | Tier |
| ------------------------------------------ | ------- | --- | ----------- | ---------- | ----------------- | ----------- | ---- |
| Small-fleet shop and DVIR log              | 50*     | 66  | 65          | 80         | build             | conditional | 3    |
| Youth team hub (HomeHuddle for teams)      | 48*     | 81  | 63          | 76         | complete_existing | conditional | 4    |
| Rink and facility booking                  | 48*     | 76  | 49          | 75         | complete_existing | conditional | 5    |
| Booking and reminders for home services    | 61      | 41  | 64          | 92         | build             | none        | 3    |
| AI receptionist with booking               | 59*     | 41  | 31          | 90         | defer             | none        | 4    |
| Goals, habits and accountability           | 31*     | 26  | 75          | 80         | reject            | none        | 2    |
| Family organizer (HomeHuddle)              | 55*     | 76  | 75          | 84         | complete_existing | conditional | 2    |
| Athlete development tracker                | 28*     | 76  | 60          | 90         | complete_existing | conditional | 3    |
| Guided journal                             | 40*     | 0   | 63          | 82         | defer             | none        | 2    |
| Savings goal tracker                       | 30*     | 16  | 77          | 92         | defer             | none        | 2    |
| Job search organizer with resume tailoring | 39*     | 38  | 67          | 90         | defer             | none        | 3    |
| TEST FIXTURE shop log                      | 51*     | 10  | 80          | 77         | reject            | none        | 1    |

\* incomplete grade

## Factory run on the nonproduction fixture

Status: released; commit 9477e2538aa5f5a7893f1ce1ff6180f8ff293c3d; branch factory/test-fixture-shop-log

- specification (attempt 1): passed. 3 record types specified; 0 requirements need a developer.
- reconciliation (attempt 1): passed. 0 reusable, 3 partial, 0 missing, 0 external.
- scaffold (attempt 1): passed. Repository ready on branch factory/test-fixture-shop-log.
- assemble (attempt 1): passed. 11 files written.
- unit_tests (attempt 1): failed. Simulated power cut.
- unit_tests (attempt 2): passed. 6 tests passed, 0 failed.
- integration_tests (attempt 2): passed. 2 tests passed, 0 failed.
- security (attempt 2): passed. 13 files scanned: no secrets, no code execution, no outside dependencies.
- acceptance (attempt 2): passed. All 3 required features are delivered and tested.
- artifacts (attempt 2): passed. Container file and deployment settings written. Nothing was deployed.
- documentation (attempt 2): passed. Product and operating notes written.
- report (attempt 2): passed. Committed 9477e253.
