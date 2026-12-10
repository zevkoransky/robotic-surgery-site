// All surgery content for the site. Edit text and numbers here; layout code lives in app.js.
// Items marked TODO are open questions from the brief review. Numbers are copied from the brief as written.

window.SITE = {
  title: "Is Robotic Surgery Beneficial?",
  subtitle: "You're the surgeon. Pick an operation, choose how to do it, and see who gains and who pays.",
  // Shown under the operating room before an operation is picked, and when gallbladder removal is picked.
  // Other operations have their own "hook" line below.
  hook: "Robotic gallbladder removals rose 37-fold in a decade. Did patients come out ahead?",
  takeaway: "Robotic surgery helps patients most when it replaces open surgery. When it replaces laparoscopy for routine operations like hernia repair and gallbladder removal, it usually adds cost and time without helping the patient, and sometimes adds risk.",
  bigPictureUnlockAfter: 3,

  approaches: {
    robotic: { label: "Robotic", color: "#257de0" },
    laparoscopic: { label: "Laparoscopic", color: "#f47230" },
    open: { label: "Open", color: "#00b894" }
  },

  // Verdict badges: every badge has an icon and a word, never color alone.
  // Icons: check, warn, cost, approx, half, line (drawn in app.js).
  verdicts: {
    worth: { label: "Worth it", icon: "check", tone: "good" },
    risk: { label: "Adds risk", icon: "warn", tone: "bad" },
    costs: { label: "Costs more, no clear gain", icon: "cost", tone: "gray" },
    even: { label: "About even", icon: "approx", tone: "even" },
    mixed: { label: "Mixed", icon: "half", tone: "mixed" },
    baseline: { label: "Baseline", icon: "line", tone: "plain" }
  },

  // "How sure are we?" levels. bars = how many of the 3 meter bars are filled.
  strength: {
    strong: { label: "Strong", meaning: "randomized trials", bars: 3 },
    moderate: { label: "Moderate", meaning: "large hospital-record studies", bars: 2 },
    limited: { label: "Limited", meaning: "one hospital's records", bars: 1 },
    contested: { label: "Moderate – trials disagree", meaning: "randomized trials with conflicting results", bars: 2, disagree: true }
  },

  // chartClaim / chartLimit: the short line under each chart, about what it shows and what it can't show.
  // Cards (patient, hospital, surgeon) hold one fact each.
  // hotspot: where the spot sits on the patient in the operating-room drawing (1000 x 545 canvas).
  operations: [
    {
      id: "bladder",
      name: "Bladder removal",
      treats: "Removes the bladder to treat bladder cancer.",
      hook: "Robotic bladder removal sent fewer patients back to the hospital: 22% vs. 32% with open surgery. Is that worth the robot's cost?", // the fact-and-question line under the operating room
      hookSrc: "catto2022",
      standard: "open", // the usual method for this operation, marked "Standard" on screen
      hotspot: { x: 548, y: 325 },
      // charts: the chart version for each picked approach (the picked approach's bars are colored).
      // An approach with no entry shows no chart.
      charts: { robotic: "images/1-bladder-removal-robotic.png", open: "images/1-bladder-removal-open.png" },
      chartAlt: "Robotic bladder removal had fewer readmissions (22% vs 32%), wound problems (5.6% vs 17.3%) and blood clots (1.9% vs 8.3%) than open.",
      chartClaim: "Robotic patients had fewer readmissions, wound problems and blood clots than open patients.",
      chartLimit: "Counts only the first 90 days, and no full cost study exists yet.",
      chartClaims: { open: "Open patients had more readmissions, wound problems and blood clots than robotic patients." }, // replaces chartClaim for these picked approaches
      strength: [{ level: "strong", note: "iROC randomized trial, 338 patients (Catto et al., 2022)." }],
      replaces: "open",
      map: { benefit: 0.88, cost: 0.38, key: "Readmissions 22% robotic vs. 32% open", source: "catto2022" },
      disabled: {
        laparoscopic: "Rarely done this way. Most bladder removals are open or robotic."
      },
      results: {
        robotic: {
          verdict: "worth",
          headline: "Robotic bladder removal: fewer complications and readmissions than open",
          patient: { text: "Fewer readmissions than open: 22% vs. 32%.", src: ["catto2022"] },
          hospital: { text: "Pays about $1,701 a case for the robot, partly offset by fewer readmissions.", src: ["childers2018", "catto2022"] },
          surgeon: { text: "Needs robotic training to operate from the console.", src: [] }
        },
        open: {
          verdict: "baseline",
          headline: "Open bladder removal: the long-standing standard, with more complications",
          patient: { text: "More readmissions than robotic: 32% vs. 22%.", src: ["catto2022"] },
          hospital: { text: "No robot cost, but more complications and readmissions to treat.", src: ["catto2022"] },
          surgeon: { text: "No robot training needed.", src: [] }
        }
      }
    },
    {
      id: "rectal",
      name: "Rectal cancer surgery",
      treats: "Removes part of the rectum to treat rectal cancer.",
      hook: "Small-incision rectal surgery cut the hospital stay from 8.5 days to 4.4. Does the robot add anything over laparoscopy?", // the fact-and-question line under the operating room
      hookSrc: "cooper2023",
      standard: "open", // the usual method for this operation, marked "Standard" on screen
      hotspot: { x: 598, y: 336 },
      charts: { robotic: "images/2-rectal-cancer-surgery-small-incision.png", laparoscopic: "images/2-rectal-cancer-surgery-small-incision.png", open: "images/2-rectal-cancer-surgery-open.png" },
      chartAlt: "Average hospital stay was 4.4 days with small-incision rectal surgery vs 8.5 days open.",
      chartClaim: "Small-incision surgery, robotic or laparoscopic, about halved the hospital stay compared with open.",
      chartLimit: "Records from one hospital, not a randomized trial, and robotic and laparoscopic share one bar.",
      chartClaims: { open: "Open surgery about doubled the hospital stay compared with small-incision surgery." }, // replaces chartClaim for these picked approaches
      // TODO: "UM BWMC" may need spelling out for general readers.
      strength: [{ level: "limited", note: "One hospital, 122 operations over 10 years, at UM BWMC (Cooper et al., 2023)." }],
      replaces: "open",
      map: { benefit: 0.74, cost: 0.3, key: "Hospital stay 4.4 days small-incision vs. 8.5 days open", source: "cooper2023" },
      results: {
        robotic: {
          verdict: "worth",
          verdictNote: "vs. open",
          headline: "Robotic rectal surgery: half the hospital stay of open surgery",
          patient: { text: "Average stay about 4.4 days with small-incision surgery vs. 8.5 days open.", src: ["cooper2023"] },
          hospital: { text: "Lowest charges of the three, but the robot's purchase cost isn't counted.", src: ["cooper2023"] },
          surgeon: { text: "Less back and forearm strain than laparoscopy.", src: ["shugaba2022"] }
        },
        laparoscopic: {
          verdict: "even",
          verdictNote: "with robotic",
          headline: "Laparoscopic rectal surgery: the same short stay as robotic, without the robot",
          patient: { text: "Same short stay as robotic (about 4.4 days).", src: ["cooper2023"] },
          hospital: { text: "Charges well below open, with no robot cost.", src: ["cooper2023"] },
          surgeon: { text: "More back and forearm strain than robotic.", src: ["shugaba2022"] }
        },
        open: {
          verdict: "baseline",
          headline: "Open rectal surgery: about twice as long in the hospital",
          patient: { text: "About twice as long in the hospital (8.5 days).", src: ["cooper2023"] },
          hospital: { text: "Highest charges of the three.", src: ["cooper2023"] },
          surgeon: { text: "No special equipment needed.", src: [] }
        }
      }
    },
    {
      id: "ventral",
      name: "Belly-wall hernia repair",
      treats: "Fixes a bulge through the belly wall, often near the belly button (ventral hernia).",
      hook: "Robotic belly-wall hernia repair takes 52 minutes longer than laparoscopic. Do patients get anything for the extra time?", // the fact-and-question line under the operating room
      hookSrc: "petro2020",
      standard: "laparoscopic", // the usual method for this operation, marked "Standard" on screen
      hotspot: { x: 500, y: 325 },
      charts: { robotic: "images/3-belly-wall-hernia-robotic.png", laparoscopic: "images/3-belly-wall-hernia-laparoscopic.png" },
      chartAlt: "Robotic belly-wall hernia repair took a median 146 minutes vs 94 laparoscopic, with the same recovery.",
      chartClaim: "Robotic repair took 52 minutes longer than laparoscopic, with the same recovery.",
      chartLimit: "Compares only robotic and laparoscopic, and shows operating time rather than full cost.",
      chartClaims: { laparoscopic: "Laparoscopic repair took 52 minutes less than robotic, with the same recovery." }, // replaces chartClaim for these picked approaches
      strength: [
        { level: "strong", note: "Robotic vs. laparoscopic: two randomized trials (Olavarria et al., 2020; Petro et al., 2020)." },
        { level: "moderate", note: "Open vs. robotic: a review of 25 studies (Ye et al., 2021)." }
      ],
      replaces: "laparoscopic",
      map: { benefit: 0.38, cost: 0.74, key: "Median 146 vs. 94 minutes, same recovery", source: "petro2020" },
      results: {
        robotic: {
          verdict: "costs",
          headline: "Robotic belly-wall hernia repair: longer and costlier, with the same recovery",
          patient: { text: "Same recovery as laparoscopic: no difference in pain or complications.", src: ["olavarria2020", "petro2020"] },
          hospital: { text: "Longer operations: median 146 vs. 94 minutes.", src: ["petro2020"] },
          surgeon: { text: "Less back and forearm strain, but more neck strain.", src: ["shugaba2022"] }
        },
        laparoscopic: {
          verdict: "baseline",
          headline: "Laparoscopic belly-wall hernia repair: same recovery, shorter and cheaper",
          patient: { text: "Same recovery as robotic.", src: ["olavarria2020", "petro2020"] },
          hospital: { text: "Shorter operations: median 94 vs. 146 minutes.", src: ["petro2020"] },
          surgeon: { text: "More back and forearm strain than robotic.", src: ["shugaba2022"] }
        },
        open: {
          verdict: "baseline",
          verdictNote: "vs. robotic",
          headline: "Open belly-wall hernia repair: longer stay, more complications, similar cost",
          patient: { text: "More complications than robotic repair.", src: ["ye2021"] },
          hospital: { text: "Costs about the same as robotic.", src: ["ye2021"] },
          surgeon: { text: "Shorter operation than robotic.", src: ["ye2021"] }
        }
      }
    },
    {
      id: "groin",
      name: "Groin hernia repair",
      treats: "Fixes a bulge in the groin (inguinal hernia).",
      hook: "Robotic groin hernia repair went from 0.7% to 28.8% of cases in 73 Michigan hospitals in six years. Did patients come out ahead?", // the fact-and-question line under the operating room
      hookSrc: "sheetz2020",
      standard: "laparoscopic", // the usual method for this operation, marked "Standard" on screen
      hotspot: { x: 568, y: 352 },
      charts: { robotic: "images/4-groin-hernia-robotic.png", laparoscopic: "images/4-groin-hernia-laparoscopic.png" },
      chartAlt: "Robotic groin hernia repair cost $3,258 per case vs $1,421 laparoscopic.",
      chartClaim: "Robotic repair cost more than twice as much per case as laparoscopic.",
      chartLimit: "Costs come from one trial (RIVAL). A third trial found fewer complications with robotic repair, but only with very experienced robotic surgeons.",
      chartClaims: { laparoscopic: "Laparoscopic repair cost less than half as much per case as robotic." }, // replaces chartClaim for these picked approaches
      strength: [{ level: "contested", note: "Three randomized trials disagree (Prabhu et al., 2020; Angehrn et al., 2026; Valorenzos et al., 2025)." }],
      replaces: "laparoscopic",
      map: { benefit: 0.4, cost: 0.86, key: "$3,258 robotic vs. $1,421 laparoscopic per case", source: "prabhu2020" },
      results: {
        robotic: {
          verdict: "costs",
          verdictNote: "contested",
          headline: "Robotic groin hernia repair: more than twice the cost, with disputed benefit",
          patient: { text: "Two of three trials found no difference in complications (10% vs. 11%).", src: ["prabhu2020", "valorenzos2025"] },
          hospital: { text: "$3,258 vs. $1,421 per case.", src: ["prabhu2020"] },
          surgeon: { text: "Workload score about half that of laparoscopy: 18.4 vs. 34.0 out of 100.", src: ["angehrn2026"] }
        },
        laparoscopic: {
          verdict: "baseline",
          headline: "Laparoscopic groin hernia repair: same outcomes in most trials, less than half the cost",
          patient: { text: "Same outcomes as robotic in two of three trials.", src: ["prabhu2020", "valorenzos2025"] },
          hospital: { text: "Less than half the robotic cost per case.", src: ["prabhu2020"] },
          surgeon: { text: "Higher workload score (34.0 vs. 18.4).", src: ["angehrn2026"] }
        },
        open: {
          verdict: "baseline",
          verdictNote: "vs. laparoscopic",
          headline: "Open groin hernia repair: same recurrence, more chronic pain than laparoscopic",
          patient: { text: "More chronic groin pain: laparoscopy cuts that risk by 26–46%.", src: ["haladu2022"] },
          hospital: { text: "Can be done under local anesthesia, as the international guideline recommends.", src: ["herniasurge2018"] },
          surgeon: { text: "Easier to learn: laparoscopy takes about 100 supervised repairs to match open results.", src: ["herniasurge2018"] }
        }
      }
    },
    {
      id: "gallbladder",
      name: "Gallbladder removal",
      treats: "Removes the gallbladder, usually because of painful gallstones.",
      standard: "laparoscopic", // the usual method for this operation, marked "Standard" on screen
      hotspot: { x: 440, y: 346 },
      charts: { robotic: "images/5-gallbladder-removal-robotic.png", laparoscopic: "images/5-gallbladder-removal-laparoscopic.png" },
      chartAlt: "Bile duct injuries needing repair: 0.7% robotic vs 0.2% laparoscopic in 2010–2019, and 0.38% vs 0.18% in 2020–2023.",
      chartClaim: "Robotic removal had more bile duct injuries than laparoscopic in both periods, though the gap narrowed in 2020–2023.",
      chartLimit: "Based on Medicare records, not a randomized trial, and these injuries are rare with either approach (under 1%).",
      chartClaims: { laparoscopic: "Laparoscopic removal had fewer bile duct injuries than robotic in both periods." }, // replaces chartClaim for these picked approaches
      strength: [{ level: "moderate", note: "Large Medicare record studies (Kalata et al., 2023; Mullens et al., 2025, 2026; Woldehana et al., 2025)." }],
      replaces: "laparoscopic",
      map: { benefit: 0.12, cost: 0.8, key: "Bile duct injuries 0.7% robotic vs. 0.2% laparoscopic", source: "kalata2023" },
      approachNote: { open: "Open gallbladder removal is rare today." },
      results: {
        robotic: {
          verdict: "risk",
          headline: "Robotic gallbladder removal: more bile duct injuries, no gain for the patient",
          patient: { text: "Bile duct injuries needing repair: 0.38% vs. 0.18% laparoscopic (2020–2023).", src: ["mullens2026"] },
          hospital: { text: "Pays the robot's cost with no offsetting benefit.", src: ["childers2018"] },
          surgeon: { text: "Less physical strain than laparoscopy.", src: ["shugaba2022"] }
        },
        laparoscopic: {
          verdict: "baseline",
          verdictNote: "the standard",
          headline: "Laparoscopic gallbladder removal: the standard, with the fewest bile duct injuries",
          patient: { text: "Lowest bile duct injury rate in the studies.", src: ["kalata2023", "mullens2026"] },
          hospital: { text: "No robot cost.", src: [] },
          surgeon: { text: "The approach most surgeons trained on.", src: [] }
        },
        open: {
          verdict: "baseline",
          verdictNote: "vs. laparoscopic",
          headline: "Open gallbladder removal: about 3 more days in the hospital",
          patient: { text: "About 3 more days in the hospital than laparoscopic.", src: ["keus2006"] },
          hospital: { text: "Pays for the longer stays.", src: ["keus2006"] },
          surgeon: { text: "Operating time about the same as laparoscopic.", src: ["keus2006"] }
        }
      }
    },
    {
      id: "prostate",
      name: "Prostate removal",
      treats: "Removes the prostate to treat prostate cancer.",
      hook: "Hospitals that bought a robot saw prostate removals rise 114% a year. Who came out ahead: patients, hospitals or surgeons?", // the fact-and-question line under the operating room
      hookSrc: "neuner2012",
      standard: "open", // the usual method for this operation, marked "Standard" on screen
      hotspot: { x: 575, y: 314 },
      charts: { robotic: "images/6-prostate-removal.png", open: "images/6-prostate-removal.png" }, // no difference: both bars yellow either way
      chartAlt: "Urinary function scores were about the same for robotic and open prostate removal at 6 weeks (71.1 vs 74.5) and 12 weeks (82.5 vs 83.8).",
      chartClaim: "Robotic and open patients had about the same urinary function at 6 and 12 weeks.",
      chartLimit: "Shows early results only, up to 12 weeks, and the trial didn't include laparoscopic surgery.",
      strength: [
        { level: "strong", note: "For patients: randomized trial of 308 men (Yaxley et al., 2016)." },
        { level: "limited", note: "For money: one hospital (Lotan et al., 2010)." }
      ],
      replaces: "open",
      map: { benefit: 0.55, cost: 0.82, key: "Hospital lost $4,000+ per robotic Medicare case", source: "lotan2010" },
      // To gray out an approach instead, add it here with a tooltip, e.g. laparoscopic: "Not compared in these sources."
      disabled: {},
      results: {
        robotic: {
          verdict: "mixed",
          verdictNote: "hospital vs. surgeon",
          headline: "Robotic prostate removal: an easier first week, but the hospital loses money",
          patient: { text: "Same urinary and sexual function as open at 12 weeks.", src: ["yaxley2016"] },
          hospital: { text: "Lost more than $4,000 per robotic Medicare case at one hospital.", src: ["lotan2010"] },
          surgeon: { text: "Earned more per robotic case, even while the hospital lost money.", src: ["lotan2010"] }
        },
        laparoscopic: {
          verdict: "costs",
          headline: "Laparoscopic prostate removal: the hospital loses money, and more research on patients is needed",
          patient: { text: "Not compared with robotic or open in these sources, so more research on patients is needed.", src: [] },
          hospital: { text: "Loses money on every case, like robotic.", src: ["lotan2010"] },
          surgeon: { text: "Paid less than for robotic.", src: ["lotan2010"] }
        },
        open: {
          verdict: "baseline",
          headline: "Open prostate removal: more blood loss, same function at 12 weeks",
          patient: { text: "About 3 times more blood loss than robotic.", src: ["yaxley2016"] },
          hospital: { text: "The only approach that made the hospital money.", src: ["lotan2010"] },
          surgeon: { text: "Paid less than for robotic.", src: ["lotan2010"] }
        }
      }
    }
  ],

  // Sources page, grouped by operation. "short" is the in-text citation.
  sourceGroups: [
    { title: "Bladder removal", ids: ["catto2022"] },
    { title: "Rectal cancer surgery", ids: ["cooper2023"] },
    { title: "Belly-wall hernia repair", ids: ["olavarria2020", "petro2020", "ye2021"] },
    { title: "Groin hernia repair", ids: ["prabhu2020", "angehrn2026", "valorenzos2025", "haladu2022", "herniasurge2018"] },
    { title: "Gallbladder removal", ids: ["kalata2023", "mullens2025", "mullens2026", "woldehana2025", "keus2006"] },
    { title: "Prostate removal", ids: ["yaxley2016", "lotan2010", "neuner2012"] },
    { title: "Costs, adoption and surgeon strain", ids: ["childers2018", "sheetz2020", "horn2022", "shugaba2022"] }
  ],

  sources: {
    angehrn2026: { short: "Angehrn et al., 2026", strength: "strong", apa: "Angehrn, F. V., Süsstrunk, J., Schneider, R., Baltzer, K., Müller, B. P., Baur, J., & Steinemann, D. C. (2026). Robotic versus laparoscopic minimally invasive inguinal hernia repair: Randomized clinical trial (the ROGER trial). <i>BJS, 113</i>(1), znaf283.", url: "https://doi.org/10.1093/bjs/znaf283" },
    catto2022: { short: "Catto et al., 2022", strength: "strong", apa: "Catto, J. W. F., Khetrapal, P., Ricciardi, F., Ambler, G., Williams, N. R., Al-Hammouri, T., Khan, M. S., [remaining authors to confirm]. (2022). Effect of robot-assisted radical cystectomy with intracorporeal urinary diversion vs open radical cystectomy on 90-day morbidity and mortality among patients with bladder cancer: A randomized clinical trial. <i>JAMA, 327</i>(21), 2092–2103.", url: "https://doi.org/10.1001/jama.2022.7393" },
    childers2018: { short: "Childers & Maggard-Gibbons, 2018", strength: "moderate", apa: "Childers, C. P., & Maggard-Gibbons, M. (2018). Estimation of the acquisition and operating costs for robotic surgery. <i>JAMA, 320</i>(8), 835–836.", url: "https://doi.org/10.1001/jama.2018.9219" },
    cooper2023: { short: "Cooper et al., 2023", strength: "limited", apa: "Cooper, L. E., Morant, L., Anderson, M., Bedra, M., & Boutros, C. N. (2023). Analysis of 10 years of open, laparoscopic, and robotic rectal surgeries in the community setting. <i>Surgery Open Science, 16</i>, 165–170.", url: "https://doi.org/10.1016/j.sopen.2023.10.011" },
    haladu2022: { short: "Haladu et al., 2022", strength: "strong", apa: "Haladu, N., Alabi, A., Brazzelli, M., Imamura, M., Ahmed, I., Ramsay, G., & Scott, N. W. (2022). Open versus laparoscopic repair of inguinal hernia: An overview of systematic reviews of randomised controlled trials. <i>Surgical Endoscopy, 36</i>(7), 4685–4700.", url: "https://doi.org/10.1007/s00464-022-09161-6" },
    herniasurge2018: { short: "HerniaSurge Group, 2018", strength: "strong", apa: "HerniaSurge Group. (2018). International guidelines for groin hernia management. <i>Hernia, 22</i>(1), 1–165.", url: "https://doi.org/10.1007/s10029-017-1668-x" },
    horn2022: { short: "Horn et al., 2022", strength: "moderate", apa: "Horn, D., Sacarny, A., & Zhou, A. (2022). Technology adoption and market allocation: The case of robotic surgery. <i>Journal of Health Economics, 86</i>. [Article number to confirm]", url: "" },
    kalata2023: { short: "Kalata et al., 2023", strength: "moderate", apa: "Kalata, S., Thumma, J. R., Norton, E. C., Dimick, J. B., & Sheetz, K. H. (2023). Comparative safety of robotic-assisted vs laparoscopic cholecystectomy. <i>JAMA Surgery, 158</i>(12), 1303–1310.", url: "https://doi.org/10.1001/jamasurg.2023.4389" },
    keus2006: { short: "Keus et al., 2006", strength: "strong", apa: "Keus, F., de Jong, J., Gooszen, H. G., & van Laarhoven, C. J. H. M. (2006). Laparoscopic versus open cholecystectomy for patients with symptomatic cholecystolithiasis. <i>Cochrane Database of Systematic Reviews</i>, CD006231.", url: "https://doi.org/10.1002/14651858.CD006231" },
    lotan2010: { short: "Lotan et al., 2010", strength: "limited", apa: "Lotan, Y., Bolenz, C., Gupta, A., Hotze, T., Ho, R., Cadeddu, J. A., & Roehrborn, C. (2010). The effect of the approach to radical prostatectomy on the profitability of hospitals and surgeons. <i>BJU International, 105</i>(11), 1531–1535.", url: "https://doi.org/10.1111/j.1464-410X.2009.08996.x" },
    mullens2025: { short: "Mullens et al., 2025", strength: "moderate", apa: "Mullens, C. L., Sheskey, S., Thumma, J. R., Dimick, J. B., Norton, E. C., & Sheetz, K. H. (2025). Patient complexity and bile duct injury after robotic-assisted vs laparoscopic cholecystectomy. <i>JAMA Network Open, 8</i>(3), e251705.", url: "https://doi.org/10.1001/jamanetworkopen.2025.1705" },
    mullens2026: { short: "Mullens et al., 2026", strength: "moderate", apa: "Mullens, C. L., [remaining authors to confirm]. (2026). Comparative safety of robotic-assisted vs laparoscopic cholecystectomy in contemporary practice. <i>JAMA Surgery</i>. [Volume, issue, and pages to confirm]", url: "https://jamanetwork.com/journals/jamasurgery/fullarticle/2849504" },
    neuner2012: { short: "Neuner et al., 2012", strength: "moderate", apa: "Neuner, J. M., See, W. A., Pezzin, L. E., Tarima, S., & Nattinger, A. B. (2012). The association of robotic surgical technology and hospital prostatectomy volumes: Increasing market share through the adoption of technology. <i>Cancer, 118</i>(2), 371–377.", url: "" },
    olavarria2020: { short: "Olavarria et al., 2020", strength: "strong", apa: "Olavarria, O. A., [remaining authors to confirm]. (2020). Robotic versus laparoscopic ventral hernia repair: Multicenter, blinded randomized controlled trial. <i>BMJ, 370</i>, m2457.", url: "https://doi.org/10.1136/bmj.m2457" },
    petro2020: { short: "Petro et al., 2020", strength: "strong", apa: "Petro, C. C., [remaining authors to confirm]. (2020). Patient-reported outcomes of robotic vs laparoscopic ventral hernia repair with intraperitoneal mesh: The PROVE-IT randomized clinical trial. <i>JAMA Surgery</i>.", url: "https://doi.org/10.1001/jamasurg.2020.4569" },
    prabhu2020: { short: "Prabhu et al., 2020", strength: "strong", apa: "Prabhu, A. S., Carbonell, A., Hope, W., [remaining authors to confirm]. (2020). Robotic inguinal vs transabdominal laparoscopic inguinal hernia repair: The RIVAL randomized clinical trial. <i>JAMA Surgery, 155</i>(5), 380–387.", url: "" },
    sheetz2020: { short: "Sheetz et al., 2020", strength: "moderate", apa: "Sheetz, K. H., Claflin, J., & Dimick, J. B. (2020). Trends in the adoption of robotic surgery for common surgical procedures. <i>JAMA Network Open, 3</i>(1), e1918911.", url: "https://doi.org/10.1001/jamanetworkopen.2019.18911" },
    shugaba2022: { short: "Shugaba et al., 2022", strength: "moderate", apa: "Shugaba, A., Lambert, J. E., Bampouras, T. M., Nuttall, H. E., Gaffney, C. J., & Subar, D. A. (2022). Should all minimal access surgery be robot-assisted? A systematic review into the musculoskeletal and cognitive demands of laparoscopic and robot-assisted laparoscopic surgery. <i>Journal of Gastrointestinal Surgery</i>.", url: "https://doi.org/10.1007/s11605-022-05319-8" },
    valorenzos2025: { short: "Valorenzos et al., 2025", strength: "strong", apa: "Valorenzos, A., Nielsen, K. A., Kaiser, K., Petersen, S. R., Helligsø, P., Dorfelt, A., Lambertsen, K. L., Ellebæk, M. B., & Nielsen, M. F. (2025). Inflammatory response and short-term outcomes after laparoscopic versus robotic transabdominal preperitoneal inguinal hernia repair: Randomized clinical trial (ROLAIS). <i>British Journal of Surgery, 112</i>(4), znaf074.", url: "https://doi.org/10.1093/bjs/znaf074" },
    woldehana2025: { short: "Woldehana et al., 2025", strength: "moderate", apa: "Woldehana, N. A., Jung, A., Parker, B. C., [remaining authors to confirm]. (2025). Clinical outcomes of laparoscopic vs robotic-assisted cholecystectomy in acute care surgery. <i>JAMA Surgery</i>.", url: "https://doi.org/10.1001/jamasurg.2025.1291" },
    yaxley2016: { short: "Yaxley et al., 2016", strength: "strong", apa: "Yaxley, J. W., Coughlin, G. D., Chambers, S. K., Occhipinti, S., Samaratunga, H., Zajdlewicz, L., Dunglison, N., Carter, R., Williams, S., Payton, D. J., Perry-Keene, J., Lavin, M. F., & Gardiner, R. A. (2016). Robot-assisted laparoscopic prostatectomy versus open radical retropubic prostatectomy: Early outcomes from a randomised controlled phase 3 study. <i>The Lancet, 388</i>(10049), 1057–1066.", url: "https://doi.org/10.1016/S0140-6736(16)30592-X" },
    ye2021: { short: "Ye et al., 2021", strength: "moderate", apa: "Ye, L., Childers, C. P., de Virgilio, M., Shenoy, R., Mederos, M. A., Mak, S., Begashaw, M. M., Booth, M., Shekelle, P. G., Wilson, M. C., Gunnar, W., Girgis, M. D., & Maggard-Gibbons, M. (2021). Clinical outcomes and cost of robotic ventral hernia repair: Systematic review. <i>BJS Open, 5</i>(6), zrab098.", url: "https://doi.org/10.1093/bjsopen/zrab098" }
  }
};
