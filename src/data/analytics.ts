/**
 * Analysis that sits on top of the atlas data for the Visual Analytics section.
 * Counts, roles and connections are read live from the atlas. Everything in this
 * file is judgment: it was written on 7 December 2026 and should be reviewed when
 * the underlying entries change.
 */

/** Makers formed in 2010 or later. Formation dates are from general knowledge, not atlas fields. */
export const NEW_ENTRANTS = new Set([
  "anduril", "bwa", "havoc", "saildrone", "saronic",
  "gecko", "graymatter", "hadrian", "machina", "novarc", "path", "radian", "vectis", "velo3d",
  "keel", "blueforge", "amcoe",
])

export const STAGES = ["None found", "Trial or qualification", "One site", "Repeat", "Production scale"]

export interface Proof {
  id: string
  /** Largest commitment signed in maritime production, 1 to 5. */
  signed: number
  /** Furthest stage of work shown in public reporting, 1 to 5. */
  shown: number
  evidence: string
  sources: { label: string; url: string }[]
}

/** Stage of proof for robotics companies, from public reporting. */
export const PROOF: Proof[] = [
  { id: "gecko", signed: 5, shown: 4,
    evidence: "Navy raised the ceiling on its inspection contract from $71M to $300M in 2026. The first award covered 18 Pacific Fleet ships. Also inspecting forged parts at BPMI.",
    sources: [
      { label: "Maritime Executive", url: "https://maritime-executive.com/article/u-s-navy-awards-300m-contract-to-robotic-inspection-startup-gecko" },
      { label: "TechCrunch", url: "https://techcrunch.com/2026/03/17/gecko-robotics-lands-the-largest-u-s-navy-robotics-deal-yet/" },
    ] },
  { id: "palantir", signed: 5, shown: 4,
    evidence: "ShipOS: up to $448M over two years from December 2025, aimed at two shipbuilders, three public yards and 100 suppliers. Results reported so far come from the earlier pilot at Electric Boat and Portsmouth.",
    sources: [
      { label: "USNI News", url: "https://news.usni.org/2025/12/09/navy-palantir-announce-448m-ship-os-ai-tool-for-shipbuilding-and-repair" },
      { label: "Navy", url: "https://www.navy.mil/Press-Office/Press-Releases/display-pressreleases/Article/4355823/navy-invests-448-million-in-ai-and-autonomy-to-accelerate-shipbuilding/" },
    ] },
  { id: "graymatter", signed: 5, shown: 3,
    evidence: "Shares HII's HYPR agreements, worth up to $900M over seven years with Path. Proof-of-concept demonstrations in 2026, full pilot in 2027. A trade report says it has live systems with the Navy.",
    sources: [
      { label: "HII", url: "https://www.hii.com/news/hii-signs-performance-based-production-agreements-with-path-robotics-and-graymatter-robotics" },
      { label: "Defense and Munitions", url: "https://www.defenseandmunitions.com/article/ai-powered-robotics-in-naval-manufacturing-gray-matter-robotics-hii/" },
    ] },
  { id: "hadrian", signed: 5, shown: 2,
    evidence: "Navy put $900M into a $2.4B submarine-parts plant that opened in March 2026. First components were expected by the end of 2026. Full-rate production is 18 to 24 months out, after SUBSAFE qualification.",
    sources: [
      { label: "Breaking Defense", url: "https://breakingdefense.com/2026/03/navy-hadrian-launch-public-private-partnership-open-facility-to-build-submarine-parts/" },
      { label: "Defense One", url: "https://www.defenseone.com/defense-systems/2026/03/navy-bets-900m-automated-factories-boost-submarine-production/412290/" },
    ] },
  { id: "path", signed: 5, shown: 2,
    evidence: "Shares HII's HYPR agreements, worth up to $900M over seven years with GrayMatter. Payment depends on performance. Proof-of-concept demonstrations in 2026, full pilot in 2027.",
    sources: [
      { label: "HII", url: "https://www.hii.com/news/hii-signs-performance-based-production-agreements-with-path-robotics-and-graymatter-robotics" },
      { label: "The Robot Report", url: "https://www.therobotreport.com/hii-signs-up-to-900m-agreement-with-path-robotics-graymatter-robotics/" },
    ] },
  { id: "novarc", signed: 4, shown: 4,
    evidence: "Spool welding robots installed at two Seaspan sites in Canada. Seaspan invested $5M in 2025. A December 2026 memorandum with Valstad targets US shipbuilding. No US Navy work found.",
    sources: [
      { label: "MarineLink", url: "https://www.marinelink.com/news/seaspan-boosts-investment-automated-523702" },
      { label: "The Defense Post", url: "https://thedefensepost.com/2026/12/03/novarc-valstad-ai-welding-shipbuilding/" },
    ] },
  { id: "phillips", signed: 4, shown: 4,
    evidence: "Hybrid metal printer installed aboard USS Bataan in 2022. Leads additive processes at the Navy AM Center of Excellence.",
    sources: [
      { label: "NAVSEA", url: "https://www.navsea.navy.mil/Media/News/Article/3209856/metal-3d-printer-installed-on-uss-bataan/" },
      { label: "IALR", url: "https://www.ialr.org/inside-the-navys-additive-manufacturing-center-of-excellence/" },
    ] },
  { id: "eddyfi", signed: 3, shown: 3,
    evidence: "NAVSEA purchase order for a pulsed eddy current unit, delivered to Puget Sound in 2025. No larger Navy award found.",
    sources: [{ label: "GovTribe", url: "https://govtribe.com/award/federal-contract-award/purchase-order-n6449825p0006" }] },
  { id: "vectis", signed: 3, shown: 3,
    evidence: "NAVSEA purchase order for a long-arm cobot welding cart in 2023. Nothing further found.",
    sources: [{ label: "GovTribe", url: "https://govtribe.com/vendors/vectis-automation-llc-8dwk6" }] },
  { id: "velo3d", signed: 3, shown: 2,
    evidence: "$6M Navy contract in 2025 to buy a Sapphire XC printer and qualify copper-nickel on it for ship repair. No qualification result found.",
    sources: [
      { label: "Velo3D", url: "https://ir.velo3d.com/news-events/press-releases/detail/181/velo3d-partners-with-u-s-navy-to-bolster-maritime" },
      { label: "Defense Daily", url: "https://www.defensedaily.com/navy-awards-small-contract-to-3d-printer-supplier-in-support-of-maritime-industrial-base/business-financial" },
    ] },
  { id: "radian", signed: 2, shown: 2,
    evidence: "Joint project with ABS, signed November 2026, to test qualifying printed parts from process data. Aimed at the Navy, but no Navy contract found.",
    sources: [
      { label: "WorkBoat", url: "https://www.workboat.com/abs-radian-forge-test-digital-qualification-for-additive-manufacturing" },
      { label: "Virginia EDP", url: "https://vedp.org/press-release/2026-02/radian-forge-portsmouth" },
    ] },
  { id: "bostondyn", signed: 2, shown: 2,
    evidence: "Navy tested Spot for shipboard mapping in 2022. Spot now carries Path's Rove mobile welder.",
    sources: [
      { label: "NAVSEA", url: "https://www.navsea.navy.mil/Media/News/Article-View/Article/3196085/robot-dogs-and-drones-3d-mapping-ghost-ships-with-laser-based-sensors/" },
      { label: "WorkBoat", url: "https://www.workboat.com/short-staffed-shipyards-are-bringing-in-high-tech-helpers" },
    ] },
  { id: "machina", signed: 1, shown: 1,
    evidence: "Defense work found is in aircraft and drone airframes. No shipbuilding work found.",
    sources: [{ label: "Army Technology", url: "https://www.army-technology.com/news/machina-us-lucas-drones/" }] },
]

export interface GapGroup {
  label: string
  blurb: string
  rows: { id: string; reading: string }[]
}

/** How each atlas problem reads as a gap. Problems missing from this list show under "Not yet grouped". */
export const GAP_GROUPS: GapGroup[] = [
  { label: "Capability gaps", blurb: "The method is not yet proven or approved.", rows: [
    { id: "castings", reading: "Six organizations, but every robotic or printed alternative is still in qualification. Only three or four US plants can support Navy castings." },
    { id: "sub_qualify", reading: "One owner, NAVSEA, has to accept every new method. 101 printed parts are approved; each new process still waits on data. Gecko's stage 4 is for inspection, not for qualifying parts." },
    { id: "weld", reading: "The most crowded problem and the largest commitment, up to $900M. The two companies that hold it have shown stage 2 and 3. Stage 4 is Novarc, in Canadian yards." },
  ] },
  { label: "Capacity gaps", blurb: "Something works, but there is not enough of it.", rows: [
    { id: "sub_maint", reading: "More than 15,000 lost days and four public yards affected, with two organizations working on it. The thinnest cover for the size of the loss." },
    { id: "sub_rate", reading: "One Virginia boat a year against a goal of two. Six organizations are adding capacity, and the largest new plant is not yet at rate." },
    { id: "outsourcing", reading: "3.8M outsourced hours awarded against a 14M target. Four builders absorb the work. No robotics company is recorded." },
    { id: "infra", reading: "Four public yards are being rebuilt. New capacity is coming from private yards. No robotics company is recorded." },
    { id: "workforce", reading: "Five organizations, split between training people and automating welds. The shortage already cost the frigate program three years." },
  ] },
  { label: "Ownership gaps", blurb: "Nobody is recorded as accountable, or nobody is recorded as paying.", rows: [
    { id: "adoption", reading: "No owner, no payer and one research program. Every robot that enters a union yard depends on this." },
    { id: "capital", reading: "Five funders, and both yards recorded as affected are new builders. No established yard and no owner appear." },
    { id: "supplier", reading: "$648M across 169 projects and five organizations at work, but no single owner is recorded." },
  ] },
  { label: "Better covered", blurb: "Owner, workers and proof are all recorded. Watch for concentration.", rows: [
    { id: "quality", reading: "The best-proved problem: stage 4 work and a Navy contract ceiling of $300M. The Navy pays through that contract, so no separate payer is recorded." },
    { id: "visibility", reading: "Covered by one program of up to $448M. The risk is reliance on one main vendor." },
    { id: "usv_scale", reading: "Five builders, three funders and more than 400 boats built. No toolmaker is recorded, which may be an opening." },
  ] },
]
