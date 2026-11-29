# Guide pages for honestclaim.in/guides. Content only; tools/build_guides.py turns it into HTML.
# Facts come from docs/audit-kit/1-rules.md, 2-deductions.md and 3-non-payables.md (sources listed there).
# Keep sentences short. Never promise an outcome. Say plainly when a cut is valid.

UPDATED = "2026-11-29"
UPDATED_TEXT = "29 November 2026"

GUIDES = [
# ---------------------------------------------------------------------------------------------
{
"slug": "proportionate-deduction",
"short": "Proportionate deduction",
"title": "Proportionate deduction in health insurance: when the cut is wrong",
"h1": "Proportionate deduction: when the room-rent cut goes too far",
"desc": "Took a room above your policy’s room-rent limit? See how proportionate deduction works, what it can never touch (medicines, implants, tests, ICU) and how to check your settlement letter.",
"lead": "If your hospital room cost more than your policy allows, the insurer can cut the extra room rent and reduce some other charges in the same proportion. That part is often fair. But the cut is only allowed on certain charges, and insurers often apply it to items IRDAI rules keep out of it.",
"verdict": ("depends", "The room-rent difference is usually valid. The cut on medicines, implants, tests or ICU charges is often challengeable."),
"sections": [
("What a proportionate deduction is", """
<p>Many policies cap room rent, for example at 1% of the sum insured per day. If you stay in a costlier room, the insurer says the other room-linked charges (doctor visits, nursing, operation theatre) were also higher because of the room. So it pays those charges only in the ratio of <b>eligible rent ÷ actual rent</b>.</p>
<div class="gex"><p class="gex__t">Example</p>
<ul><li>Room-rent limit ₹5,000 a day; room taken ₹8,000 a day; 4 days.</li>
<li>Ratio: 5,000 ÷ 8,000 = 62.5%.</li>
<li>Room-rent difference: (8,000 − 5,000) × 4 = <b>₹12,000</b>. This part is a fair cut.</li>
<li>Surgeon and nursing charges ₹40,000 are paid at 62.5% = ₹25,000. Cut: <b>₹15,000</b>. This can be fair, if the hospital really charges more for these in costlier rooms.</li></ul></div>
"""),
("When the cut is fair", """
<ul>
<li><b>The room-rent difference itself</b> (actual rent minus your limit, for each day) is a valid deduction.</li>
<li>A proportionate cut on the charges your policy defines as “associated medical expenses”, at a hospital that charges different rates for different room types.</li>
</ul>
<p>If your room really was above the limit, expect part of the deduction to stay. We say so in the free check and in the kit.</p>
"""),
("What it can never touch", """
<p>Under IRDAI’s 2020 norms on proportionate deduction, the cut must not be applied to:</p>
<ul>
<li><b>Pharmacy and consumables</b> (medicines, drugs, surgical items used in treatment)</li>
<li><b>Implants and medical devices</b> (stents, plates, lenses, pacemakers)</li>
<li><b>Diagnostics</b> (blood tests, scans, X-rays)</li>
<li><b>ICU charges</b>: there are no ICU categories, so no proportionate cut on ICU days</li>
</ul>
<p>It also should not be applied at a hospital that charges the same doctor, nursing and theatre rates whatever the room, or on any charge the hospital doesn’t price by room type. And if your policy has <b>no room-rent limit</b>, or a room-rent waiver add-on, there should be no proportionate deduction at all.</p>
"""),
("How to check your settlement letter", """
<ol>
<li>Find your room-rent limit on the policy schedule (a rupee amount, a % of sum insured, a room type, or “no limit”).</li>
<li>Check the room rent per day and the number of days on the hospital bill.</li>
<li>Look at which bill heads were cut. Any cut on medicines, consumables, implants, tests or ICU days is a red flag.</li>
<li>Ask the hospital for its tariff card. If doctor and nursing rates are the same for every room, the proportionate part is arguable.</li>
<li>Ask the insurer for its calculation sheet if the letter shows only one total.</li>
</ol>
"""),
("What to do next", """
<p>Write to the insurer’s grievance officer, name the heads that were wrongly cut, and cite the 2020 IRDAI proportionate-deduction norms. Ask for the clause they relied on: IRDAI’s 2024 Master Circular on Health requires insurers to give the specific policy terms when they cut or reject a claim. If they don’t reply in 14 days, you can escalate. See <a href="/guides/how-to-complain-health-insurance">how to complain</a>.</p>
"""),
],
"faq": [
("Is a room-rent cut always valid?", "The room-rent difference usually is, when your room was above the limit. The proportionate cut on other charges is only allowed on the charges your policy defines, and never on medicines, consumables, implants, tests or ICU charges."),
("Can the insurer apply proportionate deduction to ICU charges?", "No. IRDAI’s 2020 norms say there is no proportionate deduction on ICU charges, because ICUs have no room categories."),
("My policy has no room-rent limit. Can they still cut?", "No. With no room-rent limit, or with a room-rent waiver add-on, a room-rent or proportionate deduction should not be there. Point to the policy schedule in your complaint."),
],
},
# ---------------------------------------------------------------------------------------------
{
"slug": "non-payable-items-consumables",
"short": "Consumables and non-payable items",
"title": "Consumables and non-payable items in health insurance: which cuts are fair",
"h1": "Consumables and “non-payable items”: which deductions are fair",
"desc": "Gloves, masks, admission kits, consumables: see what IRDAI’s non-payable list really says, which items must be paid anyway, and what to ask the hospital to waive.",
"lead": "Almost every settlement letter has a “non-payable” or “consumables” line. Many of these items are fairly excluded. But IRDAI’s list also names items that must be paid in some situations, and medicines or items used in your treatment are not on the list at all.",
"verdict": ("depends", "Food, toiletries and similar items are usually valid cuts. Medicines, surgical items and some listed items often are not."),
"sections": [
("What the insurer means by “non-payable”", """
<p>In 2019 IRDAI standardised the list of non-medical items for all health policies (Annexure I, IRDAI/HLT/REG/CIR/176/09/2019). It has four lists:</p>
<ul>
<li><b>List I: optional items.</b> Not paid unless your policy has a consumables add-on. Examples: food other than the patient’s diet, laundry, toiletries, attendant charges.</li>
<li><b>List II: part of room charges.</b> Examples: gown, caps, shoe covers, admission kit, housekeeping, unexplained “misc.” charges.</li>
<li><b>List III: part of procedure charges.</b> Examples: gauze, cotton, surgical tape, drapes, blades.</li>
<li><b>List IV: part of the cost of treatment.</b> Examples: registration charges, urine bag, glucometer strips, alcohol swabs.</li>
</ul>
"""),
("When the cut is fair", """
<p>Items on List I, with no consumables add-on on your policy, are usually a fair deduction. So are List II–IV items that the hospital billed as separate lines: the insurer treats them as already covered in the room, procedure or treatment charge.</p>
"""),
("Items that should be paid anyway", """
<p>The same 2019 list says some List I items are payable when a condition is met, even without an add-on. For example:</p>
<ul>
<li><b>Sterilised gloves</b> (unsterilised ones are not payable)</li>
<li><b>ECG electrodes</b>: up to 5 per OT or ICU visit</li>
<li><b>Nebulisation kit</b>, if nebulisation was needed during the stay</li>
<li><b>Lumbo-sacral belt or spine braces</b> after spine surgery</li>
<li><b>Sugar-free versions</b> of medicines that are otherwise payable</li>
<li><b>Prescribed creams and lotions</b> (not toiletries)</li>
</ul>
<p>And anything that is <b>not on any of the four lists</b> is a medical expense: medicines, implants, sutures and staplers, catheters, IV sets, syringes, cannulas and wound dressings. A “non-payable” cut on these is often challengeable, unless your policy excludes the item by name.</p>
"""),
("If your policy has a consumables add-on", """
<p>Add-ons go by names like consumables cover, “non-payable items” cover or claim protector. If you have one, these items should be paid as the add-on says. Check the add-on page of your policy schedule.</p>
"""),
("Charges the hospital should not have billed you", """
<p>List II–IV items are meant to be part of the room, procedure or treatment price. IRDAI asks insurers to make sure network hospitals don’t bill them separately. If you were treated cashless at a network hospital and paid for these items yourself, raise it with the hospital and the TPA in writing. That money is recoverable from the hospital, not the insurer.</p>
"""),
("How to check your settlement letter", """
<ol>
<li>Check your policy schedule for a consumables add-on.</li>
<li>Ask the hospital for the item-wise pharmacy and consumables bill if the letter shows only a total.</li>
<li>Match each deducted item to the lists above.</li>
<li>Challenge medicines and treatment items, and listed items whose condition was met. Accept the rest.</li>
</ol>
"""),
],
"faq": [
("Are gloves non-payable in health insurance?", "Unsterilised gloves are not payable. Sterilised gloves are payable under IRDAI’s 2019 list, even without a consumables add-on."),
("Are medicines ever non-payable?", "Medicines used in your treatment are not on IRDAI’s non-payable lists. They are medical expenses, unless your policy excludes a specific item by name."),
("What does “misc. charges” on my bill mean?", "An unexplained miscellaneous charge is on List II, so it is treated as part of the room charge. Ask the hospital what it contains: medicines or surgical items inside it are payable."),
],
},
# ---------------------------------------------------------------------------------------------
{
"slug": "reasonable-and-customary-charges",
"short": "“Reasonable and customary” cuts",
"title": "“Reasonable and customary” deduction: what the insurer must prove",
"h1": "“Reasonable and customary” cuts: the insurer has to show its working",
"desc": "Insurer paid less saying the hospital overcharged? See what “reasonable and customary charges” means, what proof the insurer must give, and how consumer commissions have ruled.",
"lead": "A “reasonable and customary” (R&C) cut means the insurer thinks the hospital charged more than is usual in your area. The insurer can do this, but only with evidence. A one-line statement is not enough, and consumer commissions have ordered refunds where no basis was given.",
"verdict": ("challengeable", "Often challengeable when no comparison was given. It can hold when the insurer shows rates of similar hospitals nearby."),
"sections": [
("What “reasonable and customary” means", """
<p>The standard policy definition: charges that are standard for that hospital and in line with what is usually charged in the same area for the same or similar treatment, taking the illness into account. Insurers use it mostly to cut surgeon, operation theatre and package charges.</p>
"""),
("What the insurer has to show", """
<p>If the insurer relies on this clause, it has to prove it: for example, rate charts of comparable hospitals in the same city. Consumer commissions have found against insurers that didn’t. In <i>Sabu U v Oriental Insurance</i> (Ernakulam District Commission, August 2024), relying on the clause without evidence was held to be a deficiency in service. Ombudsman awards have gone the same way.</p>
"""),
("When the cut can hold", """
<p>If the insurer produced documents comparing your hospital’s rates with similar hospitals in the area, the Ombudsman may uphold the cut. Then it comes down to whether that comparison is fair: same city, same type of hospital, same procedure.</p>
"""),
("How to check your settlement letter", """
<ol>
<li>Look for words like “R&amp;C”, “excess charges”, “not reasonable” or “as per customary rates”.</li>
<li>Check whether the letter gives any basis: a rate chart, a package rate, a list of other hospitals.</li>
<li>If not, ask the insurer in writing for the basis of the figure.</li>
<li>If they do give one, compare it with your hospital’s published tariff. Government CGHS rates for your city are a useful reference point, though private insurers aren’t bound by them.</li>
</ol>
"""),
("What to do next", """
<p>Write to the grievance officer asking for the evidence behind the cut, and ask for the full amount if none is given. See <a href="/guides/how-to-complain-health-insurance">how to complain</a> for the steps after that.</p>
"""),
],
"faq": [
("Can the insurer cut charges because the hospital is expensive?", "Only with evidence that the charges are above what similar hospitals in the same area charge. A bare statement that the charges are unreasonable has been rejected by consumer commissions."),
("Are CGHS rates binding on private insurers?", "No. They are a reference point you can use to show a charge is in line, not a cap the insurer can apply."),
],
},
# ---------------------------------------------------------------------------------------------
{
"slug": "claim-rejected-pre-existing-disease-waiting-period",
"short": "Pre-existing disease and waiting periods",
"title": "Health claim rejected for pre-existing disease or waiting period: what the rules say",
"h1": "Claim rejected for a pre-existing disease or waiting period",
"desc": "Rejected as pre-existing, within the waiting period or for non-disclosure? See the IRDAI limits (36 months, 30 days, the 60-month moratorium) and when the rejection can be challenged.",
"lead": "Waiting periods are a normal part of health policies, and some rejections under them are correct. But IRDAI caps how long they can be, renewals and porting count, and the insurer has to prove a condition really was pre-existing.",
"verdict": ("depends", "Valid if you are genuinely inside a waiting period. Often challengeable after 3 years of continuous cover, for accidents, or on weak evidence."),
"sections": [
("The limits IRDAI sets", """
<ul>
<li><b>Pre-existing disease (PED):</b> a condition diagnosed, treated or advised on in the 36 months before your first policy started. The PED waiting period can be <b>at most 36 months</b>.</li>
<li><b>Specific diseases or procedures</b> (cataract, hernia and so on): waiting period of <b>at most 36 months</b>.</li>
<li><b>First 30 days:</b> illnesses in the first 30 days of a new policy aren’t covered. <b>Accidents are not excluded.</b></li>
</ul>
<p>These limits come from IRDAI’s 2024 product rules. Older policy years may still say 48 months; the wording in force when you were treated decides.</p>
"""),
("Renewals and porting count", """
<p>Time you have already served carries over when you renew without a break, port to another insurer or migrate to another plan. So the 30-day wait applies only at the very start of your first policy, not after each renewal.</p>
"""),
("When the rejection is fair", """
<p>If you were treated for an illness in the first 30 days of a brand-new policy, or for a listed condition while still inside its waiting period, the rejection is usually valid. We’ll tell you that rather than sell you a letter.</p>
"""),
("When it can be challenged", """
<ul>
<li>You have had <b>more than 36 months</b> of continuous cover, and the insurer still applies a PED or specific-disease wait.</li>
<li>The treatment was because of an <b>accident</b>.</li>
<li>The insurer’s only evidence is a vague “known case of” note in the hospital file. It must show the condition was diagnosed or treated in the 36 months before cover started.</li>
<li>For hypertension, diabetes and heart conditions, IRDAI’s 2019 exclusion guidelines limit a waiting period to <b>90 days</b> unless the condition was pre-existing and disclosed.</li>
</ul>
"""),
("If the reason is “non-disclosure”", """
<p>After <b>60 months</b> of continuous cover (the moratorium), a claim cannot be refused for non-disclosure or misrepresentation except for proven fraud. Before that, the insurer must prove the fact was material and that you knew it. If the insurer issued the policy after checking your medical condition, it generally cannot reject later on that ground (Supreme Court, <i>Manmohan Nanda v United India Assurance</i>, 2021).</p>
"""),
("How to check your rejection letter", """
<ol>
<li>Note the exact reason and clause. If no clause is named, ask for it.</li>
<li>Work out your continuous cover from your first policy start date, including porting.</li>
<li>Check whether the treatment was for an accident.</li>
<li>Ask the insurer what evidence it has that the condition was pre-existing.</li>
</ol>
"""),
],
"faq": [
("How long is the pre-existing disease waiting period?", "At most 36 months of continuous cover under IRDAI’s 2024 rules. Older policy years may say 48 months; check the wording in force when you were treated."),
("Does the 30-day waiting period apply after renewal?", "No. It applies only at the start of your first policy. Renewals without a break and porting carry your time over."),
("What is the 60-month moratorium?", "After 60 months of continuous cover, the insurer cannot contest your policy or a claim for non-disclosure, except for proven fraud."),
],
},
# ---------------------------------------------------------------------------------------------
{
"slug": "claim-rejected-hospitalisation-not-required",
"short": "“Hospitalisation not required”",
"title": "Claim rejected as “hospitalisation not required” or “could be OPD”",
"h1": "Rejected as “hospitalisation not required” or “could be OPD”",
"desc": "Insurer says admission wasn’t needed? See why your treating doctor's decision carries weight, when the insurer needs a specialist opinion, and what papers to collect.",
"lead": "This is one of the most common rejection reasons, and one of the most often overturned. Consumer commissions consistently hold that the treating doctor decides whether a patient needs admission, not the insurer, unless the insurer has medical evidence to the contrary.",
"verdict": ("challengeable", "Often challengeable when your doctor advised admission and the insurer has no contrary specialist opinion."),
"sections": [
("Why the doctor’s decision matters", """
<p>The doctor who saw you decided admission was needed. To override that, the insurer needs a contrary medical opinion, ideally from a specialist in the same field. Commissions in Delhi, Kurukshetra and Gujarat, among others, have set aside rejections that rested only on the insurer’s own view. A Gujarat ruling held that an Ayurveda doctor’s opinion could not override allopathic treatment.</p>
"""),
("Day care is not OPD", """
<p>Day-care procedures listed in your policy don’t need 24 hours of admission. If your treatment is on the policy’s day-care list, a rejection for “less than 24 hours” is weak.</p>
"""),
("When the rejection can hold", """
<p>Standard exclusion Excl04 covers admission <b>primarily for investigation or evaluation</b>: you were admitted only for tests, with no active treatment. If that is what happened, the rejection may be valid.</p>
"""),
("What to collect", """
<ul>
<li>A short certificate from your treating doctor explaining why admission was needed (symptoms, risk, what couldn’t be done as an outpatient).</li>
<li>The discharge summary, treatment chart and vitals record.</li>
<li>The insurer’s reasons, and any doctor’s opinion it relied on. Ask for it in writing.</li>
</ul>
"""),
("What to do next", """
<p>Send the doctor’s certificate with your grievance and ask the insurer to share any contrary specialist opinion. See <a href="/guides/how-to-complain-health-insurance">how to complain</a>.</p>
"""),
],
"faq": [
("Can the insurer decide hospitalisation wasn’t needed?", "Not on its own view alone. Consumer commissions hold that the treating doctor decides, and the insurer needs contrary medical evidence to override that."),
("My stay was under 24 hours. Is the claim valid?", "It can be, if the procedure is on your policy’s day-care list. Day-care procedures don’t need 24 hours of admission."),
],
},
# ---------------------------------------------------------------------------------------------
{
"slug": "how-to-complain-health-insurance",
"short": "How to complain",
"title": "How to complain about a health insurance claim in India (2026)",
"h1": "How to complain about a health insurance claim: insurer, Bima Bharosa, Ombudsman",
"desc": "Step-by-step: write to the insurer’s grievance officer, escalate on IRDAI’s Bima Bharosa portal, then the Insurance Ombudsman (free, up to ₹50 lakh). Deadlines and what to attach.",
"lead": "You don’t need a lawyer or an agent to challenge a claim decision. There is a fixed route with clear deadlines, and every step is free. You file in your own name.",
"verdict": None,
"sections": [
("Step 1: Write to the insurer’s grievance officer", """
<p>Send a written complaint by email or on the insurer’s grievance portal. Say which deductions or which rejection you dispute, why, and what amount you are asking for. The insurer should acknowledge it and resolve it within <b>14 days</b>. Keep the complaint reference number.</p>
<p>Attach the settlement or rejection letter, the final hospital bill, the discharge summary and the relevant policy pages.</p>
"""),
("Step 2: Escalate on Bima Bharosa", """
<p>If there is no reply in 14 days, or the reply doesn’t resolve it, use IRDAI’s complaint portal, <b>Bima Bharosa</b> (bimabharosa.irdai.gov.in, toll-free 155255). It connects directly to the insurer’s complaint system.</p>
"""),
("Step 3: The Insurance Ombudsman", """
<ul>
<li>You can go to the Ombudsman once the insurer has rejected your complaint, not replied within <b>one month</b>, or replied in a way you don’t accept.</li>
<li>File within <b>one year</b> of the insurer’s reply (or of that month ending).</li>
<li>Claims up to <b>₹50 lakh</b>. It is free and you don’t need a lawyer.</li>
<li>File online at cioins.co.in, with the office for your area or the insurer’s branch.</li>
<li>If the award goes your way, the insurer must comply within 30 days.</li>
</ul>
"""),
("The other route: Consumer Commission", """
<p>Instead of the Ombudsman, you can file with the District Consumer Commission (claims up to ₹50 lakh) through e-Daakhil. The usual time limit is two years. It is a separate route, not a step after the Ombudsman.</p>
"""),
("Rules worth quoting", """
<ul>
<li>The insurer must name the specific policy terms for every cut or rejection (IRDAI Master Circular on Health, 29 May 2024).</li>
<li>For cashless claims, the insurer or TPA must collect documents from the hospital, not you.</li>
<li>Late settlement carries interest at 2% above the bank rate under standard policy terms.</li>
</ul>
"""),
],
"faq": [
("How long does the insurer have to reply to a grievance?", "14 days. If it doesn’t reply or you’re not satisfied, escalate on Bima Bharosa, then the Insurance Ombudsman."),
("Is the Insurance Ombudsman free?", "Yes. There is no fee and you don’t need a lawyer. It handles claims up to ₹50 lakh."),
("When can I go to the Ombudsman?", "After a written complaint to the insurer is rejected, goes unanswered for one month, or gets a reply you don’t accept. File within one year of that."),
],
},
]
