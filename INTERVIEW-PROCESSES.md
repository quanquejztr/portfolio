# Hidden interview list

Edit `src/components/interviewProcesses.json` to add real current or past interviews:

```json
[
  {
    "id": "unique-entry-id",
    "company": "Company name",
    "logo": "/photos/companies/company-logo.png",
    "role": "Role title",
    "stage": "Current or final stage",
    "period": "current"
  }
]
```

Use `"period": "past"` for completed processes. Supply a logo for each entry; it appears beside the company name. Store local logo assets in `public/photos/companies/`. The supplied thirteen processes are included in one list, newest first. Array order controls display order; there are no Current/Past tabs.

The footer’s More content button opens an exact-match code prompt. Only a SHA-256 digest is stored in the app; input is not trimmed, lowercased, logged, or saved. Access resets on reload. The accepted code is fixed, not recalculated when the calendar year changes.

This is an Easter egg, not a private area: bundled interview data can be read without unlocking, and a guessable code can be checked against its hash. For confidential data, move both validation and data delivery to a server, use secure sessions, and do not commit the data to a public repository.

## Application chart

Edit `src/components/recruitingStats.json` for the overall application counts. These totals are separate from the thirteen listed interview processes. Applied is the overall total and includes rejected applications; the bars are comparisons, not mutually exclusive portions. Set `inProcess` to a nonnegative number when known; `null` displays an em dash without inventing a count.
