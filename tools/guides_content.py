# Guide pages for honestclaim.in/guides. Content only; tools/build_guides.py turns it into HTML.
#
# Every factual statement carries a [[n]] marker pointing at an official source in that guide's
# "sources" list (government websites only: irdai.gov.in, cioins.co.in, sci.gov.in, indiacode.nic.in,
# pib.gov.in, bimabharosa.irdai.gov.in, policyholder.gov.in, cghs). Each source carries the exact
# clause and a short verbatim quote, checked against the official page on 29 Nov 2026.
# Where IRDAI's own web page omits a column (the payable notes in the 2019 non-payable list), the source
# is a policy wording filed with IRDAI and hosted on irdai.gov.in, and the source says so.
# Keep sentences short. Never promise an outcome. Say plainly when a cut is valid.

UPDATED = "2026-11-29"
UPDATED_TEXT = "29 November 2026"

# ---------- Official documents (reused across guides) ----------
D = {
 "pd2020": ("IRDAI circular: Norms on Proportionate Deductions", "IRDAI/HLT/REG/CIR/151/06/2020, 11 June 2020",
            "https://irdai.gov.in/document-detail?documentId=394680"),
 "np2019": ("IRDAI circular: Modification Guidelines on Standardization in Health Insurance (non-payable items, Annexure I)",
            "IRDAI/HLT/REG/CIR/176/09/2019, 27 September 2019", "https://irdai.gov.in/document-detail?documentId=392476"),
 "np_uii": ("Annexure I list with IRDAI’s payable notes, as printed in a policy wording filed with IRDAI (United India Family Medicare, hosted on irdai.gov.in)",
            "List I, items 53–57",
            "https://irdai.gov.in/documents/37343/931203/UIIHLIP20013V032021_2020-2021.pdf/7b896646-41b9-24a4-17a9-f42fccc3c253?version=1.1&t=1668590188396&download=true"),
 "excl2019": ("IRDAI Guidelines on Standardization of Exclusions in Health Insurance Contracts", "IRDAI/HLT/REG/CIR/177/09/2019, 27 September 2019",
              "https://irdai.gov.in/en/document-detail?documentId=392498"),
 "mc2024": ("IRDAI Master Circular on Health Insurance Business", "IRDAI/HLT/CIR/PRO/84/5/2024, 29 May 2024",
            "https://irdai.gov.in/document-detail?documentId=4942918"),
 "std2020": ("IRDAI Master Circular on Standardization of Health Insurance Products (standard definitions and standard policy clauses)",
             "IRDAI/HLT/REG/CIR/193/07/2020, 22 July 2020",
             "https://irdai.gov.in/documents/37343/366029/Master+Circular+on+Standardization+of+Health+Insurance+Products.pdf/40548736-71a8-1b76-e28d-0df899407e1e?version=1.2&t=1665033878433&download=true"),
 "hfaq": ("IRDAI Health Department FAQs", "irdai.gov.in/health-dept", "https://irdai.gov.in/health-dept"),
 "regfaq": ("IRDAI FAQs on Health Insurance Regulations", "irdai.gov.in", "https://irdai.gov.in/faqs-on-health-insurance-regulations"),
 "sc_nanda": ("Supreme Court of India: Manmohan Nanda v. United India Assurance Co. Ltd.", "Civil Appeal No. 8386/2015, judgment of 6 December 2021",
              "https://api.sci.gov.in/supremecourt/2015/29525/29525_2015_43_1501_31837_Judgement_06-Dec-2021.pdf"),
 "igms": ("IRDAI: Bima Bharosa (grievance system) and call centre", "irdai.gov.in/igms1", "https://irdai.gov.in/igms1"),
 "ph_complaint": ("IRDAI Policyholder site: How to make a complaint", "policyholder.gov.in", "https://policyholder.gov.in/how-to-make-a-complaint"),
 "cio_faq": ("Council for Insurance Ombudsmen: General FAQs", "cioins.co.in", "https://www.cioins.co.in/Faqs"),
 "cpa69": ("Consumer Protection Act, 2019 (India Code)", "Section 69, Limitation period", "https://www.indiacode.nic.in/bitstream/123456789/15256/1/eng201935.pdf"),
 "pib_jur": ("Press Information Bureau: Consumer Protection (Jurisdiction…) Rules, 2021", "Ministry of Consumer Affairs, 30 December 2021",
             "https://www.pib.gov.in/PressReleasePage.aspx?PRID=1786342&reg=48&lang=2"),
 "pi_uii": ("Standard penal-interest clause, as printed in a policy wording filed with IRDAI (United India Uni Group Health, hosted on irdai.gov.in)", "Section H",
            "https://irdai.gov.in/documents/37343/931203/UIIHLGP21251V022021_2020-2021.pdf/1016f2e6-25fd-7f0e-a426-d71ac3813c48?version=1.1&t=1668590261125"),
 "cghs": ("CGHS rate list, Ministry of Health & Family Welfare", "cghs.mohfw.gov.in", "https://cghs.mohfw.gov.in/AHIMSG5/hissso/cghsRateListLogin"),
}

def S(key, clause, quote):
    """One source entry: document key, clause/section, exact words from it."""
    title, ref, url = D[key]
    return {"title": title, "ref": ref, "clause": clause, "quote": quote, "url": url}

GUIDES = [
# ---------------------------------------------------------------------------------------------
{
"slug": "proportionate-deduction",
"short": "Proportionate deduction",
"title": "Proportionate deduction in health insurance: when the cut is wrong",
"h1": "Proportionate deduction: when the room-rent cut goes too far",
"desc": "Took a room above your policy’s room-rent limit? See how proportionate deduction works, what IRDAI says it can never touch (medicines, implants, tests, ICU) and how to check your settlement letter.",
"lead": "If your hospital room cost more than your policy allows, the insurer can cut the extra room rent and, if the policy says so, reduce some other charges in the same proportion. That part can be fair. But IRDAI limits which charges the proportionate cut may touch, and insurers sometimes apply it more widely.",
"verdict": ("depends", "The room-rent difference is usually valid. A proportionate cut on medicines, consumables, implants, tests or ICU charges goes against IRDAI’s 2020 norms."),
"sections": [
("What a proportionate deduction is", """
<p>Many policies cap room rent, for example at 1% of the sum insured per day. If you stay in a costlier room, the policy may pay its “associated medical expenses” (such as doctor visits or nursing) only in the ratio of <b>eligible rent ÷ actual rent</b>. IRDAI requires insurers to define those expenses in the policy wording.[[1]]</p>
<div class="gex"><p class="gex__t">Example</p>
<ul><li>Room-rent limit ₹5,000 a day; room taken ₹8,000 a day; 4 days.</li>
<li>Ratio: 5,000 ÷ 8,000 = 62.5%.</li>
<li>Room-rent difference: (8,000 − 5,000) × 4 = <b>₹12,000</b>. This part is a fair cut.</li>
<li>Associated expenses of ₹40,000 paid at 62.5% = ₹25,000. Cut: <b>₹15,000</b>. This can be fair if your policy defines these as associated expenses and the hospital charges more for them in costlier rooms.</li></ul></div>
"""),
("When the cut is fair", """
<ul>
<li><b>The room-rent difference itself</b> (actual rent minus your limit, for each day) when your room really was above the limit.</li>
<li>A proportionate cut on the charges your policy defines as associated medical expenses, at a hospital that bills those charges differently for different room categories.[[1]][[4]]</li>
</ul>
<p>If your room was above the limit, expect part of the deduction to stay. We say so in the free check and in the kit.</p>
"""),
("What it can never touch", """
<p>IRDAI’s 2020 norms say the following cannot be part of “associated medical expenses”, so no proportionate cut may be applied to them:[[2]]</p>
<ul>
<li><b>Pharmacy and consumables</b></li>
<li><b>Implants and medical devices</b></li>
<li><b>Diagnostics</b> (tests and scans)</li>
</ul>
<p>Insurers also may not recover anything else as a proportionate deduction beyond the defined expenses.[[3]] No proportionate cut is allowed on <b>ICU charges</b>.[[5]] And it must not be applied at hospitals that don’t bill differently by room category, or on charges that aren’t priced by room category.[[4]]</p>
<p>If your policy has no room-rent limit, or a room-rent waiver add-on, there is no room-rent cap to compare against, so a proportionate deduction has no basis. Check your policy schedule.</p>
"""),
("How to check your settlement letter", """
<ol>
<li>Find your room-rent limit on the policy schedule (a rupee amount, a % of sum insured, a room type, or “no limit”).</li>
<li>Check the room rent per day and the number of days on the hospital bill.</li>
<li>Look at which bill heads were cut. Any proportionate cut on medicines, consumables, implants, tests or ICU days is a red flag.[[2]][[5]]</li>
<li>Ask the hospital for its tariff. If doctor and nursing rates are the same for every room, the proportionate part is arguable.[[4]]</li>
<li>Ask the insurer for its calculation sheet if the letter shows only one total.</li>
</ol>
"""),
("What to do next", """
<p>Write to the insurer’s grievance officer, name the heads that were wrongly cut, and quote the 2020 IRDAI norms. Ask which policy clause the cut relies on: IRDAI’s 2024 Master Circular says that when a claim is rejected or partly disallowed, the insurer must give full details with reference to the specific policy terms.[[6]] See <a href="/guides/how-to-complain-health-insurance">how to complain</a>.</p>
"""),
],
"sources": [
 S("pd2020", "Clause 3", "insurers shall define ‘associate medical expenses’ in the terms and conditions of policy contract"),
 S("pd2020", "Clause 4 (a)–(c)", "Cost of pharmacy and consumables; Cost of implants and medical devices; Cost of diagnostics"),
 S("pd2020", "Clause 5", "shall not recover any expenses towards proportionate deductions other than the defined …"),
 S("pd2020", "Clause 6 (hospitals that do not follow differential billing by room category)", "Insurers shall ensure that proportionate deductions are not applied in respect of the hospitals …"),
 S("pd2020", "Clause 7", "Insurers are not permitted to apply proportionate deduction for ‘ICU charges’"),
 S("mc2024", "Settlement of Claims, clause 17(b)", "In case, the claim is repudiated or disallowed partially, details shall be conveyed to the claimant along with full details giving reference to the specific terms and conditions of the policy document."),
],
"faq": [
("Is a room-rent cut always valid?", "The room-rent difference usually is, when your room was above the limit. A proportionate cut is only allowed on the associated medical expenses your policy defines, and IRDAI’s 2020 norms exclude pharmacy, consumables, implants, medical devices, diagnostics and ICU charges."),
("Can the insurer apply proportionate deduction to ICU charges?", "No. IRDAI’s 2020 norms on proportionate deductions say insurers are not permitted to apply it to ICU charges."),
("My policy has no room-rent limit. Can they still cut?", "A proportionate deduction is triggered by choosing a room above your eligible category. With no room-rent limit, there is no eligible category to exceed. Point to your policy schedule in your complaint."),
],
},
# ---------------------------------------------------------------------------------------------
{
"slug": "non-payable-items-consumables",
"short": "Consumables and non-payable items",
"title": "Consumables and non-payable items in health insurance: which cuts are fair",
"h1": "Consumables and “non-payable items”: which deductions are fair",
"desc": "Gloves, masks, admission kits, consumables: see what IRDAI’s 2019 non-payable list says, which items carry a “payable” note, and what network hospitals should not bill you for.",
"lead": "Almost every settlement letter has a “non-payable” or “consumables” line. Many of these items are fairly excluded. But IRDAI’s list carries “payable” notes for some items, and some charges should never have been billed to you at all.",
"verdict": ("depends", "Food, toiletries and similar optional items are usually valid cuts unless you have a consumables add-on. Listed items with a “payable” note, and items the list doesn’t cover, are worth a second look."),
"sections": [
("What the insurer means by “non-payable”", """
<p>In 2019 IRDAI standardised the list of these items for health policies (Annexure I).[[1]] It has four lists:</p>
<ul>
<li><b>List I: optional items.</b> Not covered unless your policy offers cover for them, for example through a consumables add-on. Examples: food other than the patient’s diet, laundry, telephone charges.[[1]]</li>
<li><b>List II: part of room charges.</b> Examples: gown, admission kit, housekeeping.[[2]]</li>
<li><b>List III: part of procedure charges.</b> Examples: gauze, cotton, surgical tape.[[3]]</li>
<li><b>List IV: part of the cost of treatment.</b> Examples: registration charges, urine bag.[[4]]</li>
</ul>
"""),
("When the cut is fair", """
<p>List I items, when your policy has no consumables add-on, are usually a fair deduction. So are List II–IV items that the hospital billed as separate lines, because IRDAI treats them as part of the room, procedure or treatment charge.[[2]][[3]][[4]]</p>
"""),
("Items with a “payable” note", """
<p>The 2019 list, as printed in policy wordings filed with IRDAI, carries notes saying some List I items are payable:[[6]]</p>
<ul>
<li><b>Gloves:</b> sterilized gloves payable; unsterilized gloves not payable</li>
<li><b>ECG electrodes:</b> up to 5 for every case visiting OT or ICU; for a longer ICU stay, at least one set every second day</li>
<li><b>Nebulisation kit:</b> payable reasonably if used during hospitalisation</li>
<li><b>Sugar-free tablets:</b> sugar-free variants of admissible medicines are not excluded</li>
</ul>
<p>IRDAI’s own list also says, for creams, powders and lotions, that toiletries are not payable but prescribed medical pharmaceuticals are.[[5]]</p>
<p>The four lists name non-medical items. A cut on something that isn’t on them, such as a medicine or an implant used in your treatment, needs a different reason from your policy. IRDAI requires full details with reference to the specific policy terms when a claim is partly disallowed, so ask which clause it relied on.[[7]]</p>
"""),
("If your policy has a consumables add-on", """
<p>Add-ons go by names like consumables cover or “non-payable items” cover. If you have one, List I items should be paid as the add-on says. Check the add-on page of your policy schedule.</p>
"""),
("Charges the hospital should not have billed you", """
<p>IRDAI tells insurers to make sure hospitals don’t bill policyholders for items that are part of the room, procedure or treatment charge, and to put this in their agreements with network hospitals for cashless cases.[[8]] If you were treated cashless at a network hospital and paid for List II–IV items yourself, raise it in writing with the hospital and the insurer or TPA.</p>
"""),
("How to check your settlement letter", """
<ol>
<li>Check your policy schedule for a consumables add-on.</li>
<li>Ask the hospital for the item-wise pharmacy and consumables bill if the letter shows only a total.</li>
<li>Match each deducted item to the four lists.</li>
<li>Challenge items with a “payable” note whose condition was met, and items not on the lists. Accept the rest.</li>
</ol>
"""),
],
"sources": [
 S("np2019", "Annexure I, List I (optional items)", "Items for which optional cover may be offered by insurer"),
 S("np2019", "Annexure I, List II", "Items specified in the list shall form part of room charges"),
 S("np2019", "Annexure I, List III", "Items specified in the list shall be considered as part of procedure charges."),
 S("np2019", "Annexure I, List IV", "Items specified in the list shall be considered as part of costs of treatment."),
 S("np2019", "Annexure I, List I, item 54", "CREAMS POWDERS LOTIONS (Toiletries are not payable, only prescribed medical pharmaceuticals payable)"),
 S("np_uii", "List I, items 53, 55, 56, 57", "Sterilized Gloves payable / unsterilized gloves not payable"),
 S("mc2024", "Settlement of Claims, clause 17(b)", "In case, the claim is repudiated or disallowed partially, details shall be conveyed to the claimant along with full details giving reference to the specific terms and conditions of the policy document."),
 S("np2019", "Annexure I, paragraph 2", "shall not be billed to the policyholders by the hospitals"),
],
"faq": [
("Are gloves non-payable in health insurance?", "The 2019 list as printed in policy wordings filed with IRDAI says sterilized gloves are payable and unsterilized gloves are not."),
("Can a hospital charge me for an admission kit?", "Admission kits are on List II, which IRDAI says forms part of room charges. IRDAI asks insurers to ensure hospitals don’t bill such items to policyholders, and to include this in agreements with network hospitals for cashless cases."),
("Are prescribed creams and lotions payable?", "IRDAI’s list says toiletries are not payable, but prescribed medical pharmaceuticals are."),
],
},
# ---------------------------------------------------------------------------------------------
{
"slug": "reasonable-and-customary-charges",
"short": "“Reasonable and customary” cuts",
"title": "“Reasonable and customary” deduction: what the definition requires",
"h1": "“Reasonable and customary” cuts: ask the insurer to show its comparison",
"desc": "Insurer paid less saying the hospital overcharged? See IRDAI’s standard definition of reasonable and customary charges, what comparison it implies, and how to ask for the basis.",
"lead": "A “reasonable and customary” (R&C) cut means the insurer thinks the hospital charged more than is usual in your area. IRDAI’s standard definition sets the test: the hospital’s standard charges, compared with prevailing charges in the same area for similar services. If the letter doesn’t show that comparison, ask for it.",
"verdict": ("challengeable", "Often worth challenging when the letter gives no comparison. It can hold when the insurer shows rates of similar hospitals in your area."),
"sections": [
("What “reasonable and customary” means", """
<p>The standard definition used in health policies: charges that are the standard charges for the specific provider and consistent with the prevailing charges in the geographical area for identical or similar services, taking into account the nature of the illness or injury.[[1]] Insurers use it mostly to cut surgeon, operation theatre and package charges.</p>
"""),
("What to ask the insurer for", """
<p>The definition is a comparison: your hospital’s own standard charges, against prevailing charges in the same area for the same or similar treatment.[[1]] So the useful question is simple: <b>which hospitals and which rates did you compare with?</b> IRDAI also requires that when a claim is partly disallowed, the insurer gives full details with reference to the specific policy terms.[[2]]</p>
"""),
("When the cut can hold", """
<p>If the insurer produces a fair comparison, meaning same city, similar type of hospital and the same procedure, the cut may be valid. Then it comes down to whether that comparison really matches your treatment.</p>
"""),
("How to check your settlement letter", """
<ol>
<li>Look for words like “R&amp;C”, “excess charges”, “not reasonable” or “as per customary rates”.</li>
<li>Check whether the letter gives any basis: a rate chart, a package rate, a list of other hospitals.</li>
<li>If not, ask the insurer in writing for the basis of the figure and the policy clause it used.</li>
<li>If they do give one, compare it with your hospital’s published tariff. The government’s CGHS rate list can be a reference point for what a procedure costs, though private insurers aren’t bound by it.[[3]]</li>
</ol>
"""),
("What to do next", """
<p>Write to the grievance officer asking for the comparison behind the cut, and ask for the full amount if none is given. See <a href="/guides/how-to-complain-health-insurance">how to complain</a> for the next steps.</p>
"""),
],
"sources": [
 S("std2020", "Standard definition: Reasonable and Customary Charges", "standard charges for the specific provider and consistent with the prevailing charges in the geographical area for identical or similar services"),
 S("mc2024", "Settlement of Claims, clause 17(b)", "In case, the claim is repudiated or disallowed partially, details shall be conveyed to the claimant along with full details giving reference to the specific terms and conditions of the policy document."),
 S("cghs", "Rate list by procedure, city tier and ward type", ""),
],
"faq": [
("Can the insurer cut charges because the hospital is expensive?", "Only by the policy’s test: the hospital’s standard charges compared with prevailing charges in the same area for similar services. Ask the insurer to show the comparison it used."),
("Are CGHS rates binding on private insurers?", "No. They are a government reference point you can use to show a charge is in line, not a cap the insurer can apply."),
],
},
# ---------------------------------------------------------------------------------------------
{
"slug": "claim-rejected-pre-existing-disease-waiting-period",
"short": "Pre-existing disease and waiting periods",
"title": "Health claim rejected for pre-existing disease or waiting period: what the rules say",
"h1": "Claim rejected for a pre-existing disease or waiting period",
"desc": "Rejected as pre-existing, within the waiting period or for non-disclosure? See IRDAI’s limits (36-month maximum wait, 30-day rule with accident exception, 60-month moratorium) and the Supreme Court’s 2021 ruling.",
"lead": "Waiting periods are a normal part of health policies, and some rejections under them are correct. But IRDAI caps how long they can be, accidents are treated differently, and renewals and porting carry your waiting time over.",
"verdict": ("depends", "Valid if you are genuinely inside a waiting period. Worth a second look for accidents, after long continuous cover, or when the condition was disclosed and accepted."),
"sections": [
("What counts as pre-existing", """
<p>IRDAI’s standard definition: a condition diagnosed by a physician, or for which medical advice or treatment was recommended or received, within 48 months before the policy started.[[1]] Your policy may use a shorter look-back; check its definitions page.</p>
"""),
("The limits IRDAI sets", """
<ul>
<li><b>Maximum waiting period:</b> not more than 36 months, for example for pre-existing diseases.[[2]]</li>
<li><b>Specific waiting period</b> for listed diseases or treatments: up to 36 months, and it does not apply to conditions caused by an accident.[[3]]</li>
<li><b>First 30 days:</b> illnesses in the first 30 days of a new policy are excluded, <b>except claims arising from an accident</b>. The standard wording also says this exclusion doesn’t apply once you have had continuous cover for more than twelve months.[[4]]</li>
<li><b>Hypertension, diabetes and heart conditions:</b> a waiting period of more than 90 days isn’t allowed unless the condition was pre-existing and disclosed when you bought the policy.[[5]]</li>
</ul>
<p>Older policy years may still show 48 months for pre-existing diseases; the wording in force when you were treated decides.[[1]]</p>
"""),
("Renewals and porting count", """
<p>When you port to another insurer or migrate to another plan with the same insurer, the waiting time you have already served for pre-existing diseases and specific waiting periods carries over.[[6]]</p>
"""),
("When the rejection is fair", """
<p>If you were treated for an illness in the first 30 days of a brand-new policy, or for a listed condition while still inside its waiting period, the rejection is usually valid. We’ll tell you that rather than sell you a letter.</p>
"""),
("If the reason is “non-disclosure”", """
<p>After <b>sixty continuous months</b> of cover (including portability and migration), no policy or claim can be contested for non-disclosure or misrepresentation, except for established fraud.[[7]]</p>
<p>And in 2021 the Supreme Court held that once a policy has been issued after assessing the insured’s medical condition, the insurer cannot reject a claim by citing a condition that was disclosed in the proposal form.[[8]]</p>
"""),
("How to check your rejection letter", """
<ol>
<li>Note the exact reason and clause. If no clause is named, ask for it: IRDAI requires full details with reference to the specific policy terms.[[9]]</li>
<li>Work out your continuous cover from your first policy start date, including porting.</li>
<li>Check whether the treatment was because of an accident.</li>
<li>Check what you disclosed in the proposal form, and whether there was a medical check-up before the policy was issued.</li>
</ol>
"""),
],
"sources": [
 S("regfaq", "What is pre-existing disease?", "diagnosed by a physician within 48 months prior to the effective date of the policy"),
 S("hfaq", "What is the waiting period and specific waiting period?", "Maximum waiting period under health insurance policy shall not be more than 36 months."),
 S("hfaq", "What is the waiting period and specific waiting period?", "a period up to 36 months from the commencement of a health insurance policy … (except due to an accident)"),
 S("excl2019", "Chapter III, standard exclusion Code-Excl03 (30-day waiting period)", "within 30 days from the first policy commencement date shall be excluded except claims arising due to an accident"),
 S("excl2019", "Chapter VI, clause 5", "Waiting period for life style conditions namely, Hypertension, Diabetes, Cardiac conditions is not allowed for more than 90 days"),
 S("hfaq", "Portability", "to transfer the credits gained for, pre-existing diseases and specific waiting periods from one insurer to another insurer"),
 S("hfaq", "Moratorium period", "no policy and claim shall be contestable by the insurer on grounds of non-disclosure, misrepresentation, except on grounds of established fraud"),
 S("sc_nanda", "Judgment (Nagarathna J.)", "Once the policy has been issued after assessing the medical condition of the insured, the insurer cannot repudiate the claim by citing an existing medical condition which was disclosed"),
 S("mc2024", "Settlement of Claims, clause 17(b)", "In case, the claim is repudiated or disallowed partially, details shall be conveyed to the claimant along with full details giving reference to the specific terms and conditions of the policy document."),
],
"faq": [
("How long can the pre-existing disease waiting period be?", "IRDAI says the maximum waiting period under a health insurance policy shall not be more than 36 months. Older policy years may show 48 months; the wording in force when you were treated decides."),
("Does the 30-day waiting period apply to accidents?", "No. The standard exclusion excludes illnesses in the first 30 days except claims arising due to an accident."),
("What is the moratorium period?", "After sixty continuous months of cover, including portability and migration, the insurer cannot contest the policy or a claim for non-disclosure or misrepresentation, except on grounds of established fraud."),
],
},
# ---------------------------------------------------------------------------------------------
{
"slug": "claim-rejected-hospitalisation-not-required",
"short": "“Hospitalisation not required”",
"title": "Claim rejected as “hospitalisation not required” or “could be OPD”",
"h1": "Rejected as “hospitalisation not required” or “could be OPD”",
"desc": "Insurer says admission wasn’t needed? See IRDAI’s standard definitions of hospitalisation and day care, when the ‘investigation only’ exclusion applies, and what papers to collect.",
"lead": "This is one of the most common rejection reasons. Whether it holds depends on what actually happened in hospital: active treatment on your doctor’s advice, a listed day-care procedure, or an admission only for tests.",
"verdict": ("depends", "Worth challenging when your doctor advised admission and you received active treatment. Often valid when the stay was only for tests."),
"sections": [
("What counts as hospitalisation", """
<p>IRDAI’s standard definition: admission for at least 24 consecutive in-patient care hours, <b>except for specified procedures or treatments</b>, where admission can be shorter.[[1]]</p>
<p>Day-care treatment is a procedure done under general or local anaesthesia in less than 24 hours because of technological advancement, which would otherwise have needed more than 24 hours in hospital.[[2]] If your procedure is on your policy’s day-care list, a rejection for “less than 24 hours” is weak.</p>
"""),
("When the rejection can hold", """
<p>The standard exclusion Code-Excl04 excludes admissions <b>primarily for diagnostics and evaluation</b>: you were admitted only for tests, with no active treatment. If that is what happened, the rejection may be valid.[[3]]</p>
"""),
("What makes your case stronger", """
<p>Your treating doctor’s written advice is your main evidence. The insurer has to give full details with reference to the specific policy terms it relied on, so you can see exactly what you are answering.[[4]]</p>
<ul>
<li>A short certificate from your treating doctor explaining why admission was needed (symptoms, risk, what couldn’t be done as an outpatient).</li>
<li>The discharge summary, treatment chart and vitals record, showing the treatment given.</li>
<li>The insurer’s reasons in writing, and any medical opinion it relied on.</li>
</ul>
"""),
("What to do next", """
<p>Send the doctor’s certificate with your grievance and ask the insurer which clause and which medical opinion it relied on. See <a href="/guides/how-to-complain-health-insurance">how to complain</a>.</p>
"""),
],
"sources": [
 S("std2020", "Standard definition: Hospitalization", "admission in a Hospital for a minimum period of 24 consecutive ‘In-patient Care’ hours except for specified procedures/ treatments"),
 S("std2020", "Standard definition: Day Care Treatment", "undertaken under General or Local Anesthesia in a hospital/day care centre in less than 24 hrs because of technological advancement"),
 S("excl2019", "Chapter III, standard exclusion Code-Excl04 (Investigation & Evaluation)", "Expenses related to any admission primarily for diagnostics and evaluation purposes only are excluded"),
 S("mc2024", "Settlement of Claims, clause 17(b)", "In case, the claim is repudiated or disallowed partially, details shall be conveyed to the claimant along with full details giving reference to the specific terms and conditions of the policy document."),
],
"faq": [
("My stay was under 24 hours. Is the claim valid?", "It can be. IRDAI’s standard definition of hospitalisation allows shorter admission for specified procedures, and day-care procedures don’t need 24 hours."),
("When is an ‘investigation only’ rejection valid?", "The standard exclusion Code-Excl04 excludes admissions primarily for diagnostics and evaluation purposes only. If you received active treatment, that exclusion shouldn’t apply."),
],
},
# ---------------------------------------------------------------------------------------------
{
"slug": "how-to-complain-health-insurance",
"short": "How to complain",
"title": "How to complain about a health insurance claim in India (2026)",
"h1": "How to complain about a health insurance claim: insurer, Bima Bharosa, Ombudsman",
"desc": "Step by step: write to the insurer’s grievance officer, escalate through IRDAI’s Bima Bharosa, then the Insurance Ombudsman (free, up to ₹50 lakh, within one year). With official links.",
"lead": "You don’t need a lawyer or an agent to challenge a claim decision. There is a fixed route with clear time limits, and the insurer and Ombudsman stages are free. You file in your own name.",
"verdict": None,
"sections": [
("Step 1: Write to the insurer’s grievance officer", """
<p>Send a written complaint to the insurer’s grievance redressal officer. Say which deductions or which rejection you dispute, why, and what amount you are asking for. Take a dated acknowledgement. IRDAI says the insurer should resolve it within two weeks (14 days).[[1]][[2]]</p>
<p>Attach the settlement or rejection letter, the final hospital bill, the discharge summary and the relevant policy pages.</p>
"""),
("Step 2: Escalate through Bima Bharosa", """
<p>If there is no reply in time, or the reply doesn’t resolve it, use IRDAI’s grievance system, <b>Bima Bharosa</b> (bimabharosa.irdai.gov.in), call the toll-free number <b>155255</b> or 1800 4254 732, or email complaints@irdai.gov.in.[[3]]</p>
"""),
("Step 3: The Insurance Ombudsman", """
<ul>
<li>File within <b>one year</b> of the insurer rejecting your complaint, or of one month passing without a reply.[[4]]</li>
<li>For a loss of up to <b>₹50 lakh</b> under the policy.[[5]]</li>
<li><b>No charges</b> for lodging a complaint, and the rules make no provision for engaging a lawyer.[[6]]</li>
<li>File online at cioins.co.in, with the Ombudsman office for your area or the insurer’s branch.[[4]]</li>
<li>If the award goes your way, the insurer must comply within 30 days of receiving it.[[7]]</li>
</ul>
"""),
("The other route: Consumer Commission", """
<p>You can also file with a Consumer Commission. The District Commission hears complaints where the value paid for the service is up to ₹50 lakh; the test is the value “paid as consideration”, not the size of the claim.[[8]] The complaint must normally be filed within two years of the cause of action.[[9]] You can file online on the government’s e-Jagriti portal.</p>
"""),
("Rules worth quoting", """
<ul>
<li>No claim can be rejected without the approval of the insurer’s PMC or a three-member sub-group of it called the Claims Review Committee.[[13]]</li>
<li>When a claim is rejected or partly disallowed, the insurer must give full details with reference to the specific policy terms.[[10]]</li>
<li>For claims, insurers and TPAs must collect the required documents from the hospital; the policyholder is not required to submit them.[[11]]</li>
<li>The standard claim-settlement clause printed in policy wordings says late payment carries interest at 2% above the bank rate, from the date of the last necessary document.[[12]]</li>
</ul>
"""),
],
"sources": [
 S("ph_complaint", "How to make a complaint, step 3", "The insurance company should resolve your complaint in any case not later than two weeks of receipt of complaint."),
 S("hfaq", "Grievance redressal timelines", "Action on Complaint & Intimation of Decision to the complainant – 14 Days"),
 S("igms", "Bima Bharosa System", "Can call Toll Free No. 155255 or 1800 4254 732"),
 S("cio_faq", "FAQ 8: time limit", "within one year from a) date of rejection of the complaint by the Insurance Company … OR (b) expiry of one month of filing the complaint"),
 S("cio_faq", "FAQ 9: maximum amount", "where the quantum of loss payable under the insurance policy does not exceed rupees 50 Lakhs"),
 S("cio_faq", "FAQs 11 and 15: lawyer and charges", "No charges are required to be paid for lodging a complaint with the Insurance Ombudsman."),
 S("hfaq", "Insurance Ombudsman awards", "Insurer is required to comply with the award of the Insurance Ombudsman within 30 days of receipt of award"),
 S("pib_jur", "District Commission jurisdiction", "District Commissions shall have jurisdiction to entertain complaints where value of the goods or services paid as consideration does not exceed 50 lakh rupees."),
 S("cpa69", "Section 69(1)", "shall not admit a complaint unless it is filed within two years from the date on which the cause of action has arisen"),
 S("mc2024", "Settlement of Claims, clause 17(b)", "In case, the claim is repudiated or disallowed partially, details shall be conveyed to the claimant along with full details giving reference to the specific terms and conditions of the policy document."),
 S("mc2024", "Claims section", "Insurers and Third Party Administrators (TPAs) shall collect the required documents from the Hospitals. Policyholder shall not be required to submit the documents."),
 S("pi_uii", "Standard clause: Claim Settlement (provision for Penal Interest), H.2", "liable to pay interest … from the date of receipt of last necessary document to the date of payment of claim at a rate 2% above the bank rate"),
 S("mc2024", "Settlement of Claims, clause 17(a)", "No claim shall be repudiated without the approval of PMC or a three-member sub-group of PMC called the Claims Review Committee (CRC)."),
],
"faq": [
("How long does the insurer have to reply to a grievance?", "IRDAI says the insurer should resolve your complaint within two weeks (14 days). If it doesn’t, or you’re not satisfied, escalate through Bima Bharosa and then the Insurance Ombudsman."),
("Is the Insurance Ombudsman free?", "Yes. The Council for Insurance Ombudsmen says no charges are required to lodge a complaint, and the rules make no provision for engaging a lawyer. It handles losses of up to ₹50 lakh."),
("When can I go to the Ombudsman?", "Within one year of the insurer rejecting your complaint, or of one month passing after you complained with no reply."),
],
},
]
