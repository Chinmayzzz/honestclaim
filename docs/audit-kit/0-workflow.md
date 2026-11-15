# HonestClaim audit kit: workflow

The kit has five files. Read this one first, then use the others while working a case.

| File | Use it for |
|---|---|
| `0-workflow.md` | The steps for every case, and the house rules |
| `1-rules.md` | Regulations, circulars and rulings, with sources. Cite these in reports and letters |
| `2-deductions.md` | Playbook for each deduction or rejection type: what to check, verdict, evidence |
| `3-non-payables.md` | IRDAI 2019 non-payable lists, including items payable under conditions |
| `4-templates.md` | Intake checklist, case worksheet, WhatsApp estimate, full report, grievance letters |
| `tools/audit_calc.py` | Recomputes proportionate deduction and totals the estimate range |

## House rules (never break these)

1. **No promises.** Say "may be recoverable" and "worth challenging", never "you will get". The insurer or Ombudsman decides.
2. **Say when a deduction is valid**, even if that leaves nothing to recover. If nothing is worth challenging, tell the user not to buy the report.
3. **The user files in their own name.** We never contact the insurer, the TPA, IRDAI or the Ombudsman for them, and we never sign for them.
4. **Every claim of a rule cites its source** (circular and clause, or ruling). If unsure a rule still applies, check before citing it.
5. **Figures are computed, not eyeballed.** Run `audit_calc.py`; reconcile bill − paid against the deduction lines.
6. **A person checks every figure.** AI can read documents and draft, but the owner confirms each number against the documents before anything is sent.
7. **Health data stays minimal.** Work from the private storage. Don't paste documents into tools that keep them. Case notes hold amounts and verdicts, not diagnoses beyond what the letter needs. Documents auto-delete after 29 days.
8. **Not legal advice.** Reports carry the disclaimer in `4-templates.md` D7.

## Steps for each case

**0. Pick up the case.** In the dashboard (honestclaim.netlify.app/admin.html), open the case and download the documents. Links last 10 minutes.

**1. Intake (10 min).** Extract the fields in `4-templates.md` A into the case worksheet (B). If a document is missing or only a summary bill was sent, send WhatsApp C3 and pause. The 12-hour clock restarts when the user replies.

**2. Reconcile (5 min).** Bill total − amount paid = total deducted. List every deduction line from the settlement letter. Find any gap before going further: co-pay, deductible, discount and GST are the usual missing lines.

**3. Audit each line (15–30 min).** For each line, follow the matching section of `2-deductions.md`:
- Find the policy clause the insurer relied on, or note that none was cited.
- Test it against the rule in `1-rules.md`.
- Give a verdict (Strong / Arguable / Valid), the recoverable amount and the evidence needed.

For a full rejection, use the "Rejected claims" section.

**4. Compute (2 min).** Put the bill heads, room data, insurer's proportionate deduction and your line verdicts into a JSON file. Run `python3 audit_calc.py case.json`. Fix any "Unreconciled" warning.

**5. Free estimate (within 12 h of complete upload).**
- Send WhatsApp C1 (recoverable), or C2 (deductions valid).
- In the dashboard: fill the amounts and deduction types, then mark "Free estimate sent".

**6. On payment (₹299).**
- Mark "Paid" in the dashboard.
- Write the full report (`4-templates.md` D) and the grievance letter (E or F), with deadlines filled in.
- Deliver as PDF on WhatsApp within 48 h, then mark "Report and letter sent".

**7. Follow-up.**
- Send reminders H on day 15 and day 35.
- Record the outcome and the amount actually recovered.
- Close the case.

## Typical time

| Case | Audit time |
|---|---|
| Simple short-payment (non-payables, one cap) | about 30 min |
| Proportionate deduction or R&C dispute | 45–60 min |
| Full rejection (waiting period, non-disclosure, necessity) | 60–90 min |

## Keeping the kit current

- Rules change. When IRDAI issues a new master circular, update `1-rules.md` and add the date at the top.
- When a case teaches something new (a deduction wording, an insurer pattern, an outcome), add one line to the matching section of `2-deductions.md`.
- Never add a rule to the kit without a source link.
