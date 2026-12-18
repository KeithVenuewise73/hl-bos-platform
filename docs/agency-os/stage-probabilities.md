# Sales stage probabilities (planning assumptions)

Set by the owner on 2026-12-18. **These are planning assumptions, not measured conversion rates.** There is no sales history yet. They apply only where a person has not set a probability on a specific opportunity, and they are editable (`setStageProbability`).

| Engine stage       | Owner's name          | Probability | Note                        |
| ------------------ | --------------------- | ----------- | --------------------------- |
| discovered         | Discovered            | 5%          | Owner's value               |
| qualified          | Qualified             | 15%         | Owner's value               |
| contacted          | Contacted             | 25%         | Owner's value               |
| responded          | **Engaged**           | 40%         | Mapping approved 2026-12-18 |
| meeting_scheduled  | **Discovery meeting** | 50%         | Mapping approved 2026-12-18 |
| proposal_submitted | Proposal submitted    | 65%         | Owner's value               |
| negotiation        | Negotiation           | 80%         | Owner's value               |
| verbal_agreement   | Verbal agreement      | 90%         | New stage added for this    |
| closed_won         | Closed won            | 100%        | Fixed                       |
| closed_lost        | Closed lost           | 0%          | Fixed                       |

## Three stages the owner's list does not name

The engine has three extra stages. They inherit the nearest named stage's value. **Please confirm or change them.**

| Engine stage      | Probability | Reasoning                                                         |
| ----------------- | ----------- | ----------------------------------------------------------------- |
| researching       | 5%          | Before qualification, same as Discovered                          |
| outreach_approved | 15%         | Message approved but nothing sent yet, same as Qualified          |
| nurture           | 5%          | A parked opportunity; low until it re-engages, same as Discovered |

The probabilities do nothing until the revenue forecast has real opportunity values; they weight them.
