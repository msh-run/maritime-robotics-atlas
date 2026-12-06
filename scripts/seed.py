# Seed data for the Maritime Robotics Atlas.
# Every organization and connection carries a public source. Assessments are labeled as such.
# Run: python3 scripts/seed.py  -> writes src/data/seed.json and supabase/seed.sql
import json, os, sys, uuid

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from offerings import OFFERINGS
from library import P as PUBS, TYPES as PUB_TYPES, OBJECTIVES as PUB_OBJ

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

S = dict(
    gao="https://www.gao.gov/assets/gao-26-109068.pdf",
    mib_yir="https://www.secnav.navy.mil/rda/sib/Documents/2025%20Year%20in%20Review%20Report.pdf",
    sib="https://www.secnav.navy.mil/rda/sib/Pages/resources.aspx",
    saronic392="https://maritime-executive.com/article/saronic-secures-392m-unmanned-vessel-contract-from-the-u-s-navy",
    saronicLCU="https://www.krgv.com/news/u-s-navy-awards-saronic-contract-to-build-landing-craft-at-port-of-brownsville-shipyard",
    portalpha="https://www.militarytimes.com/industry/techwatch/2026/07/17/saronic-picks-brownsville-texas-for-3-billion-port-alpha-shipyard/",
    saronicD="https://insidedefense.com/insider/saronic-raises-175b-expand-production-latest-financing-round",
    saronicC="https://techcrunch.com/2025/02/19/saronic-raises-600m-to-mass-produce-autonomous-warships/",
    workboat="https://www.workboat.com/short-staffed-shipyards-are-bringing-in-high-tech-helpers",
    hypr="https://www.globenewswire.com/news-release/2026/04/20/3277388/14858/en/HII-Launches-HYPR-Program-with-Path-Robotics-and-GrayMatter-Robotics-to-Accelerate-Production-at-Scale.html",
    hii_agree="https://www.hii.com/news/hii-signs-performance-based-production-agreements-with-path-robotics-and-graymatter-robotics",
    path600="https://www.ohiotechnews.com/path-robotics-lands-up-to-600m-share-of-massive-navy-deal/",
    hii900="https://www.therobotreport.com/hii-signs-up-to-900m-agreement-with-path-robotics-graymatter-robotics/",
    pathE="https://www.path-robotics.com/news/path-robotics-announces-300-million-series-e-led-by-georgian",
    pathD="https://www.therobotreport.com/path-robotics-raises-100m-to-automate-welding",
    gmB="https://www.prnewswire.com/news-releases/graymatter-raises-45m-series-b-to-accelerate-its-unique-ai-powered-robotics-solutions-for-manufacturings-hardest-problems-and-unique-challenges-302177566.html",
    gmNavy="https://www.defenseandmunitions.com/article/ai-powered-robotics-in-naval-manufacturing-gray-matter-robotics-hii/",
    arsenal2="https://breakingdefense.com/2026/10/anduril-establishes-new-shipyard-to-manufacture-components-for-virginia-class-subs/",
    arsenalEq="https://insidedefense.com/share/229043",
    geckoAnd="https://breakingdefense.com/2026/10/gecko-robotics-anduril-team-up-for-new-baltimore-county-shipyard/",
    geckoAndNews="https://www.geckorobotics.com/news/anduril-maritime-industrial-base",
    andurilG="https://techcrunch.com/2025/06/05/anduril-raises-2-5b-at-30-5b-valuation-led-by-founders-fund/",
    andurilH="https://fnex.com/anduril-stock/",
    geckoD="https://www.geckorobotics.com/news/gecko-reaches-unicorn-status",
    geckoIDIQ="https://www.geckorobotics.com/news/navy-idiq",
    geckoBPMI="https://www.geckorobotics.com/news/gecko-robotics-bpmi",
    geckoTrident="https://www.geckorobotics.com/news/gecko-robotics-and-trident-to-accelerate-u-s-navy-production-with-ai-and-robotics",
    geckoColumbia="https://www.geckorobotics.com/news/gecko-robotics-to-help-increase-speed-of-the-columbia-class-nuclear",
    geckoHII="https://www.robotics247.com/article/gecko_robotics_announces_5_million_u.s_navy_expansion_to_speed_maintenance_cycles",
    mesa="https://www.navy.mil/Press-Office/News-Stories/display-news/Article/4661966/us-navy-gecko-robotics-test-emat-technology-aboard-uss-mesa-verde",
    hadrianNavy="https://www.navy.mil/Press-Office/Press-Releases/display-pressreleases/Article/4439992/advanced-shipbuilding-factory-of-the-future-opens-in-alabama/",
    hadrianC="https://www.hadrian.co/blog/series-c",
    bwaA="https://fortune.com/2025/08/26/exclusive-blue-water-autonomy-raises-gv-led-50-million-series-a-to-build-unmanned-ships/",
    havocA="https://finance.yahoo.com/news/havocai-raises-85m-sell-autonomous-160000899.html",
    havocQ="https://quantlogix.ai/private-company/havocai",
    bfa951="https://insidedefense.com/insider/blueforge-awarded-951-million-continued-submarine-industrial-base-work",
    bfa400="https://insidedefense.com/insider/blueforge-alliance-wins-additional-400-million-sib-support",
    warp="https://maritime-executive.com/article/blueforge-and-palantir-to-create-warp-speed-for-warships-with-ai",
    shipos="https://www.navy.mil/Press-Office/Press-Releases/display-pressreleases/Article/4355823/navy-invests-448-million-in-ai-and-autonomy-to-accelerate-shipbuilding/",
    shiposMX="https://maritime-executive.com/article/u-s-navy-hires-palantir-to-reorganize-shipbuilding-supply-chain-with-ai",
    austal450="https://thebusinessview.com/austal-usa-awarded-us450-million-contract-to-expand-submarine-module-production-capacity/",
    austalAuto="https://www.austal.com/autonomy",
    vanguard="https://www.navsea.navy.mil/Media/News/Article-View/Article/3642890/us-navy-announces-launch-of-vanguard-unmanned-surface-vessel/",
    voyager="https://www.marinetechnologynews.com/news/c/austal",
    saildroneNav="https://www.saildrone.com/media-room/press-releases/navy-awards-10m-contract-seafloor-mapping-atlantic",
    saildroneCourt="https://insidedefense.com/share/229250",
    cofc="https://ecf.cofc.uscourts.gov/cgi-bin/show_public_doc?2026cv0936-111-0",
    ffg="https://www.navalnews.com/naval-news/2025/11/constellation-class-frigate-program-cancelled-u-s-navy-looking-for-faster-procurement-of-alternatives/",
    ffgCRS="https://www.congress.gov/crs_external_products/R/PDF/R44972/R44972.135.pdf",
    hanwhaLSM="https://insidedefense.com/share/229176",
    lsmTote="https://paemaritime.navy.mil/press-release/u-s-navy-announces-award-of-vessel-construction-manager-contract-to-accelerate-medium-landing-ship-acquisition",
    bollinger="https://www.war.gov/News/Contracts/Contract/Article/4496900/contracts-for-may-20-2026/",
    novarc="https://www.ship-technology.com/contractors/ps-ai/novarc-technologies/",
    novarcValstad="https://thedefensepost.com/2026/12/03/novarc-valstad-ai-welding-shipbuilding/",
    canada="https://www.canada.ca/en/department-national-defence/corporate/reports-publications/proactive-disclosure/2026/nddn-defence-industrial-strategy.html",
    neit="https://portal.ct.gov/oma/in-the-news/2026-news/electric-boat-new-england-institute-of-technology-announce-expansion-of-shipbuilding-training",
    diuRep="https://www.diu.mil/latest/autonomous-maritime-domain-capabilities-awarded-in-support-of-replicator",
    diuPrime="https://insidedefense.com/insider/hii-drone-boat-completes-diu-prime-initiative-opening-door-potential-ota-award",
    eo="https://www.whitehouse.gov/presidential-actions/2025/04/restoring-americas-maritime-dominance/",
    siop="https://www.navfac.navy.mil/PEO-Infrastructure-and-Expeditionary/PMO-555-SIOP/",
    mantech="https://www.onr.navy.mil/media/document/navy-mantech-sbaa-opportunity-guide",
    eddyNavsea="https://govtribe.com/award/federal-contract-award/purchase-order-n6449825p0006",
    spot="https://www.navsea.navy.mil/Media/News/Article-View/Article/3196085/robot-dogs-and-drones-3d-mapping-ghost-ships-with-laser-based-sensors/",
    bathUnion="https://postlaboreconomics.com/posts/bath-iron-works-union-say-before-robots",
    bathST="https://www.seattletimes.com/business/unions-rally-around-the-threat-of-ai/",
    nassco="https://nassco.com/about-us/",
    nsrpNassco="https://www.nsrp.org/nassco/",
    cobot="https://www.nsrp.org/wp-content/uploads/2026/07/1-07_Shipbuilding-Cobot-Alliance.pdf",
    gdShutdown="https://insidedefense.com/share/225524",
    hanwhaMagnet="https://breakingdefense.com/2026/04/exclusive-hanwha-defense-usa-magnet-defense-partner-to-build-musvs-robotic-shipyards/",
    navyNavRobots="https://www.nationaldefensemagazine.org/articles/2026/7/24/navy-shipbuilders-bringing-robots-online-to-build-maintain-fleet",
    bpmiPlant="https://www.geckorobotics.com/news/gecko-robotics-bpmi",
    blueforge="https://www.blueforgealliance.us/who-we-are",
    mandatory="https://comptroller.war.gov/Portals/45/Documents/defbudget/FY2026/DoD_FY2026_Mandatory_Funding_Overview.pdf",
    ingalls="https://www.hii.com/divisions/ingalls-shipbuilding/",
)

# role: government | shipyard | autonomy | robotics | enabler | capital
# segment: crewed | uncrewed | both | sustainment | cross | submarine
ORGS = [
    # ---- Government and program buyers
    ("navy", "U.S. Department of the Navy", "Navy", "government", "both", "Washington, DC", "US", 38.8719, -77.0563,
     "The buyer. Funds new construction, sustainment and industrial-base investment, and sets the shipbuilding plan.", "https://www.navy.mil", [S["gao"], S["shipos"]]),
    ("navsea", "Naval Sea Systems Command (NAVSEA)", "NAVSEA", "government", "both", "Washington Navy Yard, DC", "US", 38.8745, -76.9950,
     "Technical authority and contracting command for ships and shipyards; buys inspection equipment and runs industrial-base solicitations.", "https://www.navsea.navy.mil", [S["eddyNavsea"], "https://sam.gov/opp/bd450ca28a9e4a43a5be9a6882bb86f4/view"]),
    ("mib", "Maritime Industrial Base (MIB) Program", "MIB Program", "government", "crewed", "Washington, DC", "US", 38.8790, -77.0200,
     "Navy program (grew out of the Submarine Industrial Base office) that funds supplier development, workforce and new technology for shipbuilders.", "https://www.secnav.navy.mil/rda/sib", [S["mib_yir"], S["sib"]]),
    ("pae_ras", "Navy PAE Robotic & Autonomous Systems", "PAE RAS", "government", "uncrewed", "Washington Navy Yard, DC", "US", 38.8735, -76.9975,
     "Portfolio acquisition executive buying medium unmanned surface vessels (MUSV) and other autonomous systems.", "https://www.navsea.navy.mil", [S["cofc"]]),
    ("diu", "Defense Innovation Unit (DIU)", "DIU", "government", "uncrewed", "Mountain View, CA", "US", 37.4110, -122.0598,
     "DoD unit that prototypes commercial technology fast; partnered with the Navy on small USVs under Replicator.", "https://www.diu.mil", [S["diuRep"], S["diuPrime"]]),
    ("onr_mantech", "Navy ManTech (Office of Naval Research)", "Navy ManTech", "government", "both", "Arlington, VA", "US", 38.8816, -77.1166,
     "Funds manufacturing technology for shipbuilders and sustainment, including plate automation and robotics.", "https://www.onr.navy.mil", [S["mantech"]]),
    ("siop", "Shipyard Infrastructure Optimization Program (SIOP)", "SIOP", "government", "sustainment", "Washington Navy Yard, DC", "US", 38.8752, -76.9930,
     "NAVFAC/NAVSEA program recapitalizing drydocks, facilities and equipment at the four public naval shipyards.", "https://www.navfac.navy.mil", [S["siop"]]),
    ("osc", "DoD Office of Strategic Capital", "OSC", "government", "cross", "Arlington, VA", "US", 38.8710, -77.0560,
     "DoD lender for critical-technology and industrial-base companies; Executive Order 14269 directs it toward shipbuilding.", "https://www.cto.mil/osc/", [S["eo"]]),
    ("uscg", "U.S. Coast Guard", "Coast Guard", "government", "crewed", "Washington, DC", "US", 38.8560, -77.0010,
     "Second federal buyer of U.S.-built ships; faces the same workforce and schedule problems GAO reports for the Navy.", "https://www.uscg.mil", [S["gao"]]),
    ("canada_nss", "Canada National Shipbuilding Strategy", "Canada NSS", "government", "crewed", "Ottawa, ON", "CA", 45.4215, -75.6972,
     "Canada's long-term program renewing Royal Canadian Navy and Coast Guard fleets through three strategic-partner shipyards.", "https://www.canada.ca", [S["canada"]]),

    # ---- Public naval shipyards (sustainment)
    ("nnsy", "Norfolk Naval Shipyard", "Norfolk NSY", "shipyard", "sustainment", "Portsmouth, VA", "US", 36.8195, -76.2966,
     "Public yard for carrier and submarine maintenance; covered by the SIOP recapitalization plan.", "https://www.navsea.navy.mil/Home/Shipyards/Norfolk/", [S["siop"]]),
    ("psnsy", "Puget Sound Naval Shipyard & IMF", "Puget Sound NSY", "shipyard", "sustainment", "Bremerton, WA", "US", 47.5615, -122.6326,
     "Public yard for carrier and submarine maintenance and inactivation; a SIOP yard.", "https://www.navsea.navy.mil/Home/Shipyards/PSNS-IMF/", [S["siop"], S["eddyNavsea"]]),
    ("pnsy", "Portsmouth Naval Shipyard", "Portsmouth NSY", "shipyard", "sustainment", "Kittery, ME", "US", 43.0806, -70.7380,
     "Public yard for attack-submarine maintenance; a SIOP yard.", "https://www.navsea.navy.mil/Home/Shipyards/Portsmouth/", [S["siop"]]),
    ("phnsy", "Pearl Harbor Naval Shipyard & IMF", "Pearl Harbor NSY", "shipyard", "sustainment", "Pearl Harbor, HI", "US", 21.3530, -157.9580,
     "Public yard for submarine and surface maintenance in the Pacific; a SIOP yard.", "https://www.navsea.navy.mil/Home/Shipyards/PHNSY-IMF/", [S["siop"]]),

    # ---- Private crewed shipyards
    ("eb", "General Dynamics Electric Boat", "Electric Boat", "shipyard", "crewed", "Groton, CT", "US", 41.3443, -72.0832,
     "Prime for Columbia-class and co-builder of Virginia-class submarines; investing in automation, robotics and training.", "https://www.gdeb.com", [S["gao"], S["gdShutdown"]]),
    ("hii_nns", "HII Newport News Shipbuilding", "HII Newport News", "shipyard", "crewed", "Newport News, VA", "US", 36.9871, -76.4352,
     "Builds carriers and co-builds Virginia-class subs; launched the HYPR robotics program with Path and GrayMatter.", "https://www.hii.com", [S["hypr"], S["hii_agree"]]),
    ("hii_ingalls", "HII Ingalls Shipbuilding", "HII Ingalls", "shipyard", "crewed", "Pascagoula, MS", "US", 30.3524, -88.5590,
     "Builds destroyers and amphibious ships for the Navy; part of HII.", "https://www.hii.com/divisions/ingalls-shipbuilding/", [S["ingalls"]]),
    ("bath", "General Dynamics Bath Iron Works", "Bath Iron Works", "shipyard", "crewed", "Bath, ME", "US", 43.9081, -69.8137,
     "Destroyer builder; its 2026 union contract requires telling the union about new AI and robots at the idea stage.", "https://www.gdbiw.com", [S["bathUnion"], S["bathST"]]),
    ("nassco", "General Dynamics NASSCO", "NASSCO", "shipyard", "crewed", "San Diego, CA", "US", 32.6900, -117.1400,
     "West Coast builder of Navy auxiliary and support ships; runs a robotic thin-plate panel line.", "https://nassco.com", [S["nassco"]]),
    ("austal", "Austal USA", "Austal USA", "shipyard", "both", "Mobile, AL", "US", 30.6810, -88.0390,
     "Builds small surface ships, submarine modules for Electric Boat and autonomous vessels with L3Harris and Saildrone.", "https://www.austal.com", [S["austal450"], S["austalAuto"]]),
    ("fmm", "Fincantieri Marinette Marine", "Fincantieri Marinette", "shipyard", "crewed", "Marinette, WI", "US", 45.0989, -87.6201,
     "Frigate builder; the Navy cut the Constellation class to two ships in Nov 2025 after delays of 3+ years driven largely by workforce.", "https://fincantierimarinegroup.com", [S["ffg"]]),
    ("bollinger", "Bollinger Shipyards", "Bollinger", "shipyard", "crewed", "Lockport, LA", "US", 29.6466, -90.5390,
     "Gulf Coast builder of Navy towing, salvage and rescue ships and Coast Guard cutters.", "https://www.bollingershipyards.com", [S["bollinger"]]),
    ("hanwha_philly", "Hanwha Philly Shipyard", "Hanwha Philly", "shipyard", "crewed", "Philadelphia, PA", "US", 39.8900, -75.1760,
     "Korean-owned commercial yard with a $5B expansion plan; bid its first Navy work (Landing Ship Medium) in 2026.", "https://hanwhaphillyshipyard.com", [S["hanwhaLSM"]]),
    ("irving", "Irving Shipbuilding", "Irving", "shipyard", "crewed", "Halifax, NS", "CA", 44.6650, -63.6040,
     "Canada's combat-ship partner: Arctic and Offshore Patrol Ships and the River-class destroyers.", "https://shipbuilding.irving.com", [S["canada"]]),
    ("seaspan", "Seaspan Shipyards", "Seaspan", "shipyard", "crewed", "North Vancouver, BC", "CA", 49.3100, -123.0820,
     "Canada's non-combat partner (Joint Support Ships); installed Novarc's spool welding robot at Victoria.", "https://www.seaspan.com", [S["canada"], S["novarc"]]),
    ("davie", "Chantier Davie Canada", "Davie", "shipyard", "crewed", "Lévis, QC", "CA", 46.8030, -71.1700,
     "Third strategic partner under Canada's National Shipbuilding Strategy.", "https://davie.ca", [S["canada"]]),

    # ---- Uncrewed and new-entrant builders
    ("saronic", "Saronic Technologies", "Saronic", "autonomy", "uncrewed", "Austin, TX", "US", 30.2672, -97.7431,
     "Autonomous surface vessels (Corsair, Marauder); yards in Franklin, LA and planned $3B Port Alpha in Brownsville, TX.", "https://www.saronic.com", [S["saronic392"], S["portalpha"], S["saronicD"]]),
    ("anduril", "Anduril Industries", "Anduril", "autonomy", "both", "Costa Mesa, CA", "US", 33.6411, -117.9187,
     "Defense tech company building Arsenal-2 in Baltimore County to make Virginia-class components; also builds undersea vehicles.", "https://www.anduril.com", [S["arsenal2"], S["arsenalEq"]]),
    ("bwa", "Blue Water Autonomy", "Blue Water Autonomy", "autonomy", "uncrewed", "Boston, MA", "US", 42.3601, -71.0589,
     "Building long-range uncrewed ships for the Navy; raised a $50M Series A led by GV.", "https://www.bluewaterautonomy.com", [S["bwaA"]]),
    ("havoc", "HavocAI", "HavocAI", "autonomy", "uncrewed", "Providence, RI", "US", 41.8240, -71.4128,
     "Autonomous small boats and autonomy software; raised an $85M Series A led by Lockheed Martin Ventures.", "https://www.havocai.com", [S["havocA"], S["havocQ"]]),
    ("saildrone", "Saildrone", "Saildrone", "autonomy", "uncrewed", "Alameda, CA", "US", 37.7652, -122.2416,
     "Long-endurance USVs for ocean mapping and surveillance; won a court ruling to re-enter the Navy MUSV competition.", "https://www.saildrone.com", [S["saildroneNav"], S["saildroneCourt"]]),
    ("l3harris", "L3Harris Technologies", "L3Harris", "autonomy", "uncrewed", "Melbourne, FL", "US", 28.0836, -80.6081,
     "Prime contractor and autonomy integrator; teamed with Austal on the Navy's Vanguard USV.", "https://www.l3harris.com", [S["vanguard"]]),

    # ---- Robotics and automation
    ("gecko", "Gecko Robotics", "Gecko", "robotics", "both", "Pittsburgh, PA", "US", 40.4406, -79.9959,
     "Robotic inspection and data (Cantilever) for ships, suppliers and shipyards; Navy IDIQ for fleet assessment.", "https://www.geckorobotics.com", [S["geckoIDIQ"], S["geckoD"]]),
    ("path", "Path Robotics", "Path", "robotics", "both", "Columbus, OH", "US", 39.9612, -82.9988,
     "AI robotic welding; Rove mobile welder on Boston Dynamics Spot; up to $600M share of HII's HYPR deal.", "https://www.path-robotics.com", [S["path600"], S["workboat"]]),
    ("graymatter", "GrayMatter Robotics", "GrayMatter", "robotics", "both", "Carson, CA", "US", 33.8317, -118.2817,
     "Physical-AI robots for grinding, blasting, coating and inspection; HYPR partner with HII.", "https://graymatter-robotics.com", [S["gmNavy"], S["hii_agree"]]),
    ("hadrian", "Hadrian", "Hadrian", "robotics", "crewed", "Torrance, CA", "US", 33.8358, -118.3406,
     "Automated precision factories; opened a Navy-backed 2.2M sq ft plant in Cherokee, AL for submarine components.", "https://www.hadrian.co", [S["hadrianNavy"], S["hadrianC"]]),
    ("machina", "Machina Labs", "Machina Labs", "robotics", "cross", "Los Angeles, CA", "US", 34.0522, -118.2437,
     "Robotic sheet-metal forming; defense work runs through its Machina Bellator subsidiary (drone airframes, missile parts).", "https://machinalabs.ai", ["https://www.laurenceo.com/intelligence/story/2026-11-08/pentagon-gives-machina-labs-9m-trial-to-mass-produce-airfram"]),
    ("novarc", "Novarc Technologies", "Novarc", "robotics", "crewed", "North Vancouver, BC", "CA", 49.3200, -123.0700,
     "Spool welding robots and NovAI adaptive welding for shipyards; partnered with Valstad in 2026.", "https://www.novarctech.com", [S["novarc"], S["novarcValstad"]]),
    ("bostondyn", "Boston Dynamics", "Boston Dynamics", "robotics", "cross", "Waltham, MA", "US", 42.3765, -71.2356,
     "Mobile robots; Spot carries Path's Rove welder and has been tested aboard Navy ships.", "https://bostondynamics.com", [S["workboat"], S["spot"]]),
    ("eddyfi", "Eddyfi Technologies", "Eddyfi", "robotics", "sustainment", "Québec City, QC", "CA", 46.8139, -71.2080,
     "Robotic NDT crawlers and eddy-current tools; NAVSEA purchase orders delivered to Puget Sound.", "https://www.eddyfi.com", [S["eddyNavsea"]]),
    ("palantir", "Palantir Technologies", "Palantir", "robotics", "both", "Denver, CO", "US", 39.7392, -104.9903,
     "Software behind the Navy's ShipOS and BlueForge's Warp Speed for Warships program.", "https://www.palantir.com", [S["shipos"], S["warp"]]),

    # ---- Suppliers, integrators, nonprofits, workforce
    ("blueforge", "BlueForge Alliance", "BlueForge", "enabler", "crewed", "Texas", "US", 30.6280, -96.3344,
     "Navy-funded nonprofit coordinating the submarine industrial base: suppliers, workforce and technology pilots.", "https://www.blueforgealliance.us", [S["bfa951"], S["blueforge"]]),
    ("bpmi", "Bechtel Plant Machinery, Inc. (BPMI)", "BPMI", "enabler", "crewed", "Monroeville, PA", "US", 40.4212, -79.7881,
     "Supplies naval nuclear propulsion components; uses robotic inspection on forged parts.", "https://www.bechtel.com", [S["geckoBPMI"]]),
    ("trident", "Trident Maritime Systems", "Trident", "enabler", "crewed", "Chesapeake, VA", "US", 36.7682, -76.2875,
     "Supplier of shipboard systems with about 20 fabrication facilities; deploying robots and Cantilever with Gecko.", "https://www.tridentms.com", [S["geckoTrident"]]),
    ("nsrp", "National Shipbuilding Research Program (NSRP)", "NSRP", "enabler", "crewed", "Charleston, SC", "US", 32.7765, -79.9311,
     "Industry-Navy research collaboration; hosts the Shipbuilding CoBot Alliance on collaborative welding robots.", "https://www.nsrp.org", [S["cobot"], S["nsrpNassco"]]),
    ("neit", "New England Institute of Technology", "NEIT", "enabler", "crewed", "East Greenwich, RI", "US", 41.6620, -71.4570,
     "Training partner tripling Electric Boat's shipbuilding training capacity to 3,000 people a year.", "https://www.neit.edu", [S["neit"]]),
    ("tote", "TOTE Services", "TOTE Services", "enabler", "crewed", "Jacksonville, FL", "US", 30.3322, -81.6557,
     "Vessel construction manager for the Navy's Landing Ship Medium program ($2.2B).", "https://www.toteservices.com", [S["lsmTote"]]),

    # ---- Capital
    ("a16z", "Andreessen Horowitz (a16z)", "a16z", "capital", "cross", "Menlo Park, CA", "US", 37.4530, -122.1817,
     "American Dynamism investor in Saronic and Anduril (co-led Anduril's 2026 Series H).", "https://a16z.com", [S["saronicC"], S["andurilH"]]),
    ("founders", "Founders Fund", "Founders Fund", "capital", "cross", "San Francisco, CA", "US", 37.7749, -122.4194,
     "Anduril's largest investor; co-led Hadrian's Series C; continuing investor in Gecko.", "https://foundersfund.com", [S["andurilG"], S["hadrianC"], S["geckoD"]]),
    ("lux", "Lux Capital", "Lux", "capital", "cross", "New York, NY", "US", 40.7505, -73.9934,
     "Co-led Hadrian's Series C; reported investor in HavocAI.", "https://www.luxcapital.com", [S["hadrianC"], S["havocQ"]]),
    ("8vc", "8VC", "8VC", "capital", "cross", "Austin, TX", "US", 30.2700, -97.7500,
     "Repeat Saronic investor across Series C and D.", "https://www.8vc.com", [S["saronicC"], S["saronicD"]]),
    ("gc", "General Catalyst", "General Catalyst", "capital", "cross", "Cambridge, MA", "US", 42.3736, -71.1097,
     "Joined Saronic's Series C.", "https://www.generalcatalyst.com", [S["saronicC"]]),
    ("kleiner", "Kleiner Perkins", "Kleiner", "capital", "cross", "Menlo Park, CA", "US", 37.4249, -122.2077,
     "Led Saronic's $1.75B Series D.", "https://www.kleinerperkins.com", [S["saronicD"]]),
    ("eladgil", "Elad Gil", "Elad Gil", "capital", "cross", "San Francisco, CA", "US", 37.7850, -122.4000,
     "Individual investor who led Saronic's $600M Series C.", "https://eladgil.com", [S["saronicC"]]),
    ("lmv", "Lockheed Martin Ventures", "LM Ventures", "capital", "cross", "Bethesda, MD", "US", 38.9847, -77.0947,
     "Corporate venture arm; led HavocAI's Series A and invested in Path Robotics.", "https://www.lockheedmartin.com/ventures", [S["havocA"], S["pathE"]]),
    ("gv", "GV", "GV", "capital", "cross", "Mountain View, CA", "US", 37.4220, -122.0841,
     "Led Blue Water Autonomy's $50M Series A.", "https://www.gv.com", [S["bwaA"]]),
    ("eclipse", "Eclipse", "Eclipse", "capital", "cross", "Palo Alto, CA", "US", 37.4419, -122.1430,
     "Existing Blue Water Autonomy investor.", "https://eclipse.vc", [S["bwaA"]]),
    ("usit", "U.S. Innovative Technology Fund (USIT)", "USIT", "capital", "cross", "United States", "US", None, None,
     "Continuing Gecko investor.", "https://www.usitfund.com", [S["geckoD"]]),
    ("drive", "Drive Capital", "Drive Capital", "capital", "cross", "Columbus, OH", "US", 39.9650, -83.0050,
     "Early Path Robotics backer; co-led its $100M Series D.", "https://www.drivecapital.com", [S["pathD"]]),
    ("georgian", "Georgian", "Georgian", "capital", "cross", "Toronto, ON", "CA", 43.6532, -79.3832,
     "Led Path Robotics' $300M Series E.", "https://georgian.io", [S["pathE"]]),
    ("wellington", "Wellington Management", "Wellington", "capital", "cross", "Boston, MA", "US", 42.3550, -71.0500,
     "Led GrayMatter Robotics' $45M Series B.", "https://www.wellington.com", [S["gmB"]]),
]

# (source, target, kind, label, detail, amount_usd, date_label, evidence, source_url)
# kind: contract | funding | investment | partnership | supply | deployment | workforce | oversight | bid
L = [
    # Navy oversight and program structure
    ("navy", "navsea", "oversight", "Systems command", "NAVSEA buys and certifies ships, parts and inspection methods for the Navy.", None, "", "reported", S["eddyNavsea"]),
    ("navy", "mib", "oversight", "Industrial-base program", "The MIB Program manages supplier, workforce and technology investments; 169 active supply-chain projects worth $648M.", 648e6, "2025", "reported", S["mib_yir"]),
    ("navy", "pae_ras", "oversight", "Unmanned acquisition", "PAE RAS ran the 2026 MUSV solicitation N00024-26-R-6326.", None, "2026", "reported", S["cofc"]),
    ("navy", "onr_mantech", "oversight", "Manufacturing tech", "ManTech special BAA: innovation in naval manufacturing, sustainment and industrial base.", None, "2026-08", "reported", S["mantech"]),
    ("navy", "siop", "oversight", "Public-yard recapitalization", "SIOP modernizes drydocks and equipment at the four public shipyards.", None, "since 2018", "reported", S["siop"]),
    ("siop", "nnsy", "funding", "Area development plan", "Norfolk's ADP is the SIOP master plan for carrier and submarine maintenance.", None, "2026-08", "reported", S["siop"]),
    ("siop", "psnsy", "funding", "Recapitalization", "SIOP yard.", None, "", "reported", S["siop"]),
    ("siop", "pnsy", "funding", "Recapitalization", "SIOP yard.", None, "", "reported", S["siop"]),
    ("siop", "phnsy", "funding", "Recapitalization", "SIOP yard.", None, "", "reported", S["siop"]),
    ("osc", "mib", "funding", "Loan authority (directed)", "EO 14269 directs the Secretary of Defense to use the OSC loan program for the shipbuilding industrial base. No specific loans are mapped here.", None, "2025-04", "announced", S["eo"]),
    ("diu", "navy", "partnership", "Replicator small USVs", "Navy and DIU partnered to prototype small unmanned surface vehicles.", None, "2024-08", "reported", S["diuRep"]),

    # Crewed new construction contracts
    ("navy", "eb", "contract", "Columbia & Virginia", "Lead Columbia boat at least 18 months late; Virginia class at about one per year vs. two.", None, "2026", "reported", S["gao"]),
    ("navy", "hii_nns", "contract", "Virginia co-builder & carriers", "EB and Newport News jointly build Virginia-class submarines.", None, "", "reported", S["arsenal2"]),
    ("navy", "fmm", "contract", "Constellation (cut to 2 ships)", "Last four ships canceled Nov 2025; lead-ship delivery slipped from Sep 2026 to late 2029.", None, "2025-11", "reported", S["ffg"]),
    ("navy", "bollinger", "contract", "Navajo-class T-ATS", "$95M modification for pre- and post-delivery work.", 95e6, "2026-05", "reported", S["bollinger"]),
    ("navy", "bath", "contract", "Destroyers", "BIW builds ships for the Navy; 4,400+ union workers.", None, "2026", "reported", S["bathST"]),
    ("navy", "nassco", "contract", "Auxiliary & support ships", "NASSCO designs and builds Navy auxiliary and support ships.", None, "", "reported", S["nassco"]),
    ("navy", "tote", "contract", "LSM construction manager", "$2.2B vessel construction management contract for the Landing Ship Medium.", 2.2e9, "2026-07", "reported", S["lsmTote"]),
    ("hanwha_philly", "navy", "bid", "LSM proposal", "First official Navy proposal since Hanwha bought the yard; $5B infrastructure plan.", None, "2026-10", "reported", S["hanwhaLSM"]),
    ("eb", "austal", "contract", "Submarine module facility", "$450M for a new module fabrication and outfitting building in Mobile.", 450e6, "", "reported", S["austal450"]),
    ("eb", "neit", "workforce", "Training expansion", "New facility to triple training capacity to 3,000 new employees a year.", None, "2026", "reported", S["neit"]),
    ("hii_nns", "hii_ingalls", "oversight", "Same parent (HII)", "Both are divisions of HII.", None, "", "reported", S["ingalls"]),
    ("canada_nss", "irving", "contract", "AOPS & River-class", "Six AOPS delivered; first River-class destroyer under way.", None, "2026-05", "reported", S["canada"]),
    ("canada_nss", "seaspan", "contract", "Joint Support Ships", "Sustains 1,000+ jobs at Vancouver Shipyard.", None, "2026-05", "reported", S["canada"]),
    ("canada_nss", "davie", "contract", "Umbrella agreement", "Third strategic-partner yard.", None, "2026-05", "reported", S["canada"]),

    # Uncrewed contracts and programs
    ("navy", "saronic", "contract", "Corsair production", "$392M production contract for the 24-ft Corsair ASV.", 392e6, "2025-12", "reported", S["saronic392"]),
    ("navy", "saronic", "contract", "Landing Craft Utility", "LCU vessels to be built at the Port of Brownsville yard.", None, "2026", "reported", S["saronicLCU"]),
    ("navy", "anduril", "funding", "Arsenal-2 (up to $2.9B)", "$6.6B shipyard for Virginia-class components: $3.7B private, up to $2.9B Navy; government takes 40% equity.", 2.9e9, "2026-10", "reported", S["arsenal2"]),
    ("navy", "austal", "contract", "Vanguard USV", "Overlord USV Vanguard launched from Austal's Mobile yard with L3Harris.", None, "2024-01", "reported", S["vanguard"]),
    ("navy", "saildrone", "contract", "NAVOCEANO mapping", "$10M task order for Saildrone Surveyor bathymetric surveys.", 10e6, "2026-09", "reported", S["saildroneNav"]),
    ("pae_ras", "saildrone", "bid", "MUSV re-evaluation", "Court of Federal Claims ordered the Navy to re-evaluate Saildrone's MUSV proposal.", None, "2026-11", "reported", S["cofc"]),
    ("navy", "bwa", "contract", "R&D contracts", "Blue Water reported Navy R&D contracts ahead of its first full-scale ship.", None, "2025-08", "reported", S["bwaA"]),
    ("diu", "hii_nns", "contract", "PRIME small USV", "HII's ROMULUS-based small USV completed DIU's PRIME prototyping project.", None, "", "reported", S["diuPrime"]),
    ("austal", "l3harris", "partnership", "Vanguard team", "Austal and L3Harris delivered the Vanguard USV.", None, "2024-05", "reported", S["austalAuto"]),
    ("austal", "saildrone", "supply", "Builds Voyager USV", "Austal USA builds Saildrone's Voyager.", None, "", "reported", S["voyager"]),
    ("anduril", "eb", "supply", "Virginia components", "Arsenal-2 to make torpedo tubes, modules and eventually full sections for the co-builders.", None, "2026-10", "announced", S["arsenal2"]),
    ("anduril", "hii_nns", "supply", "Virginia components", "Same Arsenal-2 output supports Newport News.", None, "2026-10", "announced", S["arsenal2"]),

    # Robotics deployments and deals
    ("hii_nns", "path", "contract", "HYPR welding (up to $600M)", "Performance-based production agreements; Path's share up to $600M of up to $900M over 7 years.", 600e6, "2026-08", "reported", S["path600"]),
    ("hii_nns", "graymatter", "contract", "HYPR surface prep", "GrayMatter handles grinding, blasting, coating and inspection in HYPR.", None, "2026-08", "reported", S["hii_agree"]),
    ("path", "graymatter", "partnership", "HYPR teammates", "Joint HII proof-of-concept demonstrations.", None, "2026-09", "reported", S["gmNavy"]),
    ("path", "saronic", "deployment", "Rove at Franklin, LA", "Saronic is a Rove launch partner at its Franklin shipyard.", None, "2026-09", "reported", S["workboat"]),
    ("bostondyn", "path", "supply", "Spot carries Rove", "Rove is built around Boston Dynamics' Spot.", None, "2026-09", "reported", S["workboat"]),
    ("navy", "graymatter", "deployment", "Live systems; challenge win", "Reported live Navy systems and a Maritime Readiness Challenge win.", None, "2026", "reported", S["gmNavy"]),
    ("navy", "gecko", "contract", "Fleet assessment IDIQ", "Hull, deck and weld assessment on Pacific Fleet ships.", None, "", "reported", S["geckoIDIQ"]),
    ("hii_nns", "gecko", "partnership", "Maintenance centers", "$5M Navy expansion with HII for ship inspection and digital models.", 5e6, "", "reported", S["geckoHII"]),
    ("gecko", "anduril", "deployment", "Arsenal-2 quality", "Robotic NDT in Anduril's protofactory, carried to Arsenal-2.", None, "2026-10", "reported", S["geckoAnd"]),
    ("gecko", "bpmi", "deployment", "Nuclear component inspection", "Robotic inspection of forged propulsion components.", None, "", "reported", S["geckoBPMI"]),
    ("gecko", "trident", "deployment", "20 fabrication sites", "Robots, sensors and Cantilever to find bottlenecks.", None, "", "reported", S["geckoTrident"]),
    ("gecko", "blueforge", "deployment", "Columbia supply chain", "Digital weld inspection across supplier tiers.", None, "", "reported", S["geckoColumbia"]),
    ("navy", "hadrian", "funding", "Factory 4, Cherokee AL", "Navy (OBBBA) funds part of a $2.4B public-private plant for submarine components.", None, "2026-03", "reported", S["hadrianNavy"]),
    ("hadrian", "eb", "supply", "Submarine components", "Frees EB yards to focus on modules.", None, "2026-03", "reported", S["hadrianNavy"]),
    ("hadrian", "hii_nns", "supply", "Submarine components", "Frees Newport News to focus on modules.", None, "2026-03", "reported", S["hadrianNavy"]),
    ("seaspan", "novarc", "deployment", "Spool welding robot", "Installed at Seaspan's Victoria Shipyard.", None, "", "reported", S["novarc"]),
    ("navsea", "eddyfi", "contract", "Pulsed eddy current", "Purchase order for a PEC unit; delivery to Puget Sound.", None, "2025-05", "reported", S["eddyNavsea"]),
    ("eddyfi", "psnsy", "deployment", "PEC delivery", "Delivery destination for the NAVSEA order.", None, "2025", "reported", S["eddyNavsea"]),
    ("navy", "bostondyn", "partnership", "Spot shipboard test", "LiDAR-mapping test aboard a ship (NISE-funded).", None, "2022-08", "reported", S["spot"]),
    ("navy", "palantir", "contract", "ShipOS ($448M)", "Shipbuilding Operating System to speed AI and autonomy adoption.", 448e6, "", "reported", S["shipos"]),
    ("palantir", "eb", "deployment", "ShipOS", "Parts ordering and delivery visibility for the sub primes.", None, "", "reported", S["shiposMX"]),
    ("palantir", "hii_nns", "deployment", "ShipOS", "Parts ordering and delivery visibility for the sub primes.", None, "", "reported", S["shiposMX"]),
    ("mib", "blueforge", "contract", "SIB support ($951M + $400M)", "Sole-source award to plan, resource and coordinate the SIB; $400M more in 2026.", 1.351e9, "2024-09", "reported", S["bfa951"]),
    ("blueforge", "palantir", "partnership", "Warp Speed for Warships", "MIB-funded program to accelerate warship production.", None, "", "reported", S["warp"]),
    ("nsrp", "nassco", "partnership", "NSRP member", "NASSCO is an NSRP member yard.", None, "", "reported", S["nsrpNassco"]),

    # Investment
    ("eladgil", "saronic", "investment", "Led Series C ($600M)", "$4B valuation.", 600e6, "2025-02", "reported", S["saronicC"]),
    ("a16z", "saronic", "investment", "Series C participant", "", None, "2025-02", "reported", S["saronicC"]),
    ("gc", "saronic", "investment", "Series C participant", "", None, "2025-02", "reported", S["saronicC"]),
    ("8vc", "saronic", "investment", "Series C & D", "", None, "2026-03", "reported", S["saronicD"]),
    ("kleiner", "saronic", "investment", "Led Series D ($1.75B)", "About $9.25B valuation.", 1.75e9, "2026-03", "reported", S["saronicD"]),
    ("founders", "anduril", "investment", "Led Series G ($2.5B)", "$1B check, $30.5B valuation.", 2.5e9, "2025-06", "reported", S["andurilG"]),
    ("a16z", "anduril", "investment", "Co-led Series H ($5B)", "About $61B valuation.", 5e9, "2026-05", "reported", S["andurilH"]),
    ("founders", "hadrian", "investment", "Co-led Series C ($260M)", "", 260e6, "2025-07", "reported", S["hadrianC"]),
    ("lux", "hadrian", "investment", "Co-led Series C ($260M)", "", 260e6, "2025-07", "reported", S["hadrianC"]),
    ("founders", "gecko", "investment", "Continuing investor", "Series D, $1.25B valuation.", None, "2025-06", "reported", S["geckoD"]),
    ("usit", "gecko", "investment", "Continuing investor", "Series D.", None, "2025-06", "reported", S["geckoD"]),
    ("georgian", "path", "investment", "Led Series E ($300M)", "", 300e6, "2026-11", "reported", S["pathE"]),
    ("drive", "path", "investment", "Co-led Series D ($100M)", "", 100e6, "2024-10", "reported", S["pathD"]),
    ("lmv", "path", "investment", "Strategic investment", "Amount not stated.", None, "2026-11", "reported", S["pathE"]),
    ("lmv", "havoc", "investment", "Led Series A ($85M)", "", 85e6, "2025-10", "reported", S["havocA"]),
    ("lux", "havoc", "investment", "Investor", "Per a private-market data profile.", None, "", "reported", S["havocQ"]),
    ("gv", "bwa", "investment", "Led Series A ($50M)", "Total raised $64M.", 50e6, "2025-08", "reported", S["bwaA"]),
    ("eclipse", "bwa", "investment", "Existing investor", "", None, "2025-08", "reported", S["bwaA"]),
    ("wellington", "graymatter", "investment", "Led Series B ($45M)", "", 45e6, "2024-06", "reported", S["gmB"]),
]

PROBLEMS = [
    ("workforce", "Skilled trades shortage", "Not enough welders, fitters and trades to hit build rates.",
     "GAO reports Navy and Coast Guard shipbuilders still struggle to train, recruit and retain trades workers. Workforce shortfalls drove the 3-year frigate slip that preceded the Constellation cut.",
     "3+ yrs", "Frigate lead-ship slip", S["gao"], 1),
    ("sub_rate", "Submarine build rate", "Virginia class at about one boat a year against a goal of two.",
     "The Navy wants one Columbia and two Virginia boats a year. GAO says the yards were at a one-per-year pace in June 2025.",
     "1 of 2", "Virginia boats per year", S["gao"], 2),
    ("supplier", "Supplier capacity", "Castings, forgings, heavy machining and mission systems arrive late.",
     "The MIB Program aimed 169 projects ($648M) at the exact constraints shipbuilders named: castings, heavy machining, mission systems.",
     "$648M", "169 supplier projects", S["mib_yir"], 3),
    ("quality", "Inspection and rework", "Defects found late cause months of rework; NDT is slow and manual.",
     "Robotic inspection is being pushed into production: nuclear forgings at BPMI, 20 Trident sites, and Arsenal-2 from day one.",
     "", "", S["geckoBPMI"], 4),
    ("weld", "Welding and surface-prep throughput", "Manual welding, grinding and coating gate every hull block.",
     "HII signed up to $900M over seven years with Path and GrayMatter to source welding and surface prep as a service.",
     "$900M", "HYPR ceiling, 7 years", S["hii900"], 5),
    ("visibility", "Supply-chain visibility", "Primes and the Navy can't see parts status across tiers.",
     "ShipOS ($448M) and Warp Speed for Warships put Palantir software across the sub primes and suppliers.",
     "$448M", "ShipOS", S["shipos"], 6),
    ("infra", "Shipyard infrastructure", "Century-old drydocks and equipment at public yards limit maintenance.",
     "SIOP is recapitalizing the four public shipyards; new private yards (Arsenal-2, Port Alpha, Hadrian F4) add capacity.",
     "4", "Public yards in SIOP", S["siop"], 7),
    ("usv_scale", "Scaling uncrewed production", "Building hundreds of autonomous vessels a year at low cost.",
     "Saronic has built 400+ Corsairs and is planning a $3B yard; the Navy is buying MUSVs through PAE RAS.",
     "400+", "Corsairs built", S["saronicLCU"], 8),
    ("adoption", "Workforce acceptance of automation", "Unions and yards must agree how robots enter the work.",
     "Bath Iron Works' 2026 contract requires notice to the union about new AI and robots at the idea stage.",
     "", "", S["bathUnion"], 9),
    ("capital", "Patient capital for yards", "Shipyards and plants need large, long-dated money.",
     "Arsenal-2 mixes $3.7B private with up to $2.9B Navy (40% government equity); EO 14269 points OSC loans at shipbuilding.",
     "$6.6B", "Arsenal-2 total", S["arsenalEq"], 10),
]

# (problem, org, stance, note, source)  stance: affected | addressing | funding | owner
PO = [
    ("workforce", "eb", "affected", "Investing in workforce, automation and robotics to lift productivity.", S["gdShutdown"]),
    ("workforce", "fmm", "affected", "Failed to reach engineering and skilled workforce levels.", S["ffgCRS"]),
    ("workforce", "bath", "affected", "4,400+ union workers; new contract covers AI and robots.", S["bathST"]),
    ("workforce", "uscg", "affected", "Coast Guard builders face the same trades challenges.", S["gao"]),
    ("workforce", "navy", "owner", "Schedule and cost shortfalls trace to the trades workforce.", S["gao"]),
    ("workforce", "neit", "addressing", "Tripling EB training capacity.", S["neit"]),
    ("workforce", "path", "addressing", "Robotic welding to extend scarce welders.", S["path600"]),
    ("workforce", "novarc", "addressing", "Cobot pipe welding for shipyards.", S["novarcValstad"]),
    ("workforce", "nsrp", "addressing", "Shipbuilding CoBot Alliance pairs welders with robots.", S["cobot"]),
    ("workforce", "mib", "funding", "Workforce is a core MIB line of effort.", S["mib_yir"]),
    ("sub_rate", "navy", "owner", "Goal: one Columbia and two Virginia per year.", S["austal450"]),
    ("sub_rate", "eb", "affected", "Columbia lead boat at least 18 months late.", S["gao"]),
    ("sub_rate", "hii_nns", "affected", "Co-builder of Virginia class.", S["gao"]),
    ("sub_rate", "austal", "addressing", "New submarine module building in Mobile.", S["austal450"]),
    ("sub_rate", "anduril", "addressing", "Arsenal-2 components for Virginia class.", S["arsenal2"]),
    ("sub_rate", "hadrian", "addressing", "Factory 4 mass-produces submarine components.", S["hadrianNavy"]),
    ("sub_rate", "blueforge", "addressing", "Coordinates the SIB supplier base.", S["bfa951"]),
    ("sub_rate", "mib", "funding", "Funds the SIB investments.", S["bfa951"]),
    ("supplier", "mib", "funding", "Supplier Development Funding: 70 contracts, $210M.", S["mib_yir"]),
    ("supplier", "bpmi", "affected", "Nuclear component supplier.", S["geckoBPMI"]),
    ("supplier", "trident", "affected", "High-mix fabrication across 20 sites.", S["geckoTrident"]),
    ("supplier", "eb", "affected", "Late supplier material delays boats.", S["arsenal2"]),
    ("supplier", "hadrian", "addressing", "New automated component capacity.", S["hadrianNavy"]),
    ("supplier", "blueforge", "addressing", "Plans and resources the supplier base.", S["bfa951"]),
    ("supplier", "anduril", "addressing", "New component yard.", S["arsenal2"]),
    ("supplier", "gecko", "addressing", "Finds hidden bottlenecks at supplier sites.", S["geckoTrident"]),
    ("quality", "bpmi", "affected", "Forged propulsion components need inspection.", S["geckoBPMI"]),
    ("quality", "trident", "affected", "", S["geckoTrident"]),
    ("quality", "navsea", "owner", "Technical authority accepts inspection methods.", S["mesa"]),
    ("quality", "gecko", "addressing", "Robotic NDT and as-built data.", S["geckoAnd"]),
    ("quality", "eddyfi", "addressing", "Robotic and eddy-current NDT.", S["eddyNavsea"]),
    ("quality", "graymatter", "addressing", "Inspection within surface-prep cells.", S["gmNavy"]),
    ("weld", "hii_nns", "affected", "Sourcing welding work through HYPR.", S["hii_agree"]),
    ("weld", "saronic", "affected", "Adopting Rove at Franklin.", S["workboat"]),
    ("weld", "seaspan", "affected", "Installed a spool welding robot.", S["novarc"]),
    ("weld", "path", "addressing", "AI welding, Rove mobile welder.", S["workboat"]),
    ("weld", "graymatter", "addressing", "Grinding, blasting, coating.", S["gmNavy"]),
    ("weld", "novarc", "addressing", "Spool welding robots.", S["novarc"]),
    ("weld", "bostondyn", "addressing", "Mobile base for Rove.", S["workboat"]),
    ("weld", "onr_mantech", "funding", "Shaped-plate automation and other ManTech projects.", S["mantech"]),
    ("visibility", "navy", "owner", "Funds ShipOS.", S["shipos"]),
    ("visibility", "eb", "affected", "", S["shiposMX"]),
    ("visibility", "hii_nns", "affected", "", S["shiposMX"]),
    ("visibility", "palantir", "addressing", "ShipOS and Warp Speed for Warships.", S["warp"]),
    ("visibility", "blueforge", "addressing", "Runs Warp Speed for Warships.", S["warp"]),
    ("visibility", "gecko", "addressing", "Cantilever production data.", S["geckoTrident"]),
    ("infra", "siop", "owner", "Recapitalizes public yards.", S["siop"]),
    ("infra", "nnsy", "affected", "", S["siop"]),
    ("infra", "psnsy", "affected", "", S["siop"]),
    ("infra", "pnsy", "affected", "", S["siop"]),
    ("infra", "phnsy", "affected", "", S["siop"]),
    ("infra", "hanwha_philly", "addressing", "$5B plan with two new drydocks.", S["hanwhaLSM"]),
    ("infra", "saronic", "addressing", "Port Alpha shipyard.", S["portalpha"]),
    ("infra", "anduril", "addressing", "Arsenal-2 shipyard.", S["arsenal2"]),
    ("usv_scale", "pae_ras", "owner", "Buys MUSVs.", S["cofc"]),
    ("usv_scale", "diu", "owner", "Replicator small USVs.", S["diuRep"]),
    ("usv_scale", "saronic", "addressing", "", S["saronicLCU"]),
    ("usv_scale", "havoc", "addressing", "", S["havocA"]),
    ("usv_scale", "bwa", "addressing", "", S["bwaA"]),
    ("usv_scale", "saildrone", "addressing", "", S["saildroneNav"]),
    ("usv_scale", "austal", "addressing", "Built Vanguard and Voyager.", S["austalAuto"]),
    ("usv_scale", "kleiner", "funding", "Led Saronic's Series D.", S["saronicD"]),
    ("usv_scale", "lmv", "funding", "Led HavocAI's Series A.", S["havocA"]),
    ("usv_scale", "gv", "funding", "Led Blue Water's Series A.", S["bwaA"]),
    ("adoption", "bath", "affected", "Union notice at idea stage.", S["bathUnion"]),
    ("adoption", "hii_nns", "affected", "Robotics agreements could mean job changes.", "http://virginiabusiness.com/hii-partners-path-robotics-ai-welding-newport-news/"),
    ("adoption", "nsrp", "addressing", "CoBot model keeps welders in the loop.", S["cobot"]),
    ("capital", "navy", "funding", "Up to $2.9B for Arsenal-2.", S["arsenal2"]),
    ("capital", "osc", "funding", "Directed to the shipbuilding base.", S["eo"]),
    ("capital", "founders", "funding", "Anduril and Hadrian rounds.", S["andurilG"]),
    ("capital", "a16z", "funding", "Saronic and Anduril.", S["andurilH"]),
    ("capital", "kleiner", "funding", "Saronic Series D.", S["saronicD"]),
    ("capital", "anduril", "affected", "$3.7B private capital into Arsenal-2.", S["arsenal2"]),
    ("capital", "saronic", "affected", "Raising to fund Port Alpha.", S["saronicD"]),
]

PERSPECTIVES = [
    dict(id="buyer", label="Navy buyer", roles=["government"],
         question="How do I get more ships, sooner, for the money I'm already spending?",
         goals=["Hit build rates (1 Columbia + 2 Virginia a year)", "Show a return on industrial-base money", "Field uncrewed vessels at scale"],
         watch=["Delivery delay by program", "Supplier on-time delivery", "Cost per hull and per hour"],
         problems=["sub_rate", "workforce", "supplier", "usv_scale", "visibility", "quality", "infra", "capital", "weld", "adoption"],
         kinds=["contract", "funding", "oversight"],
         moves="Fund through programs that report measurable output (first-pass yield, accepted parts, labor hours) rather than activity. Assessment."),
    dict(id="shipyard", label="Prime shipyard", roles=["shipyard"],
         question="Where do I add capacity without hiring people I can't find?",
         goals=["Lift throughput per worker", "De-risk late supplier parts", "Keep the workforce on board"],
         watch=["Labor hours per ton", "Rework and NDE rejects", "Attrition in the first year"],
         problems=["workforce", "weld", "supplier", "quality", "adoption", "visibility", "sub_rate", "infra", "capital", "usv_scale"],
         kinds=["contract", "supply", "deployment", "workforce"],
         moves="Buy outcomes (welds, prepped surfaces, accepted parts) as a service, as HII did with HYPR, so risk sits with the vendor. Assessment."),
    dict(id="newbuilder", label="Uncrewed builder", roles=["autonomy"],
         question="How do I go from prototypes to hundreds of hulls a year?",
         goals=["Win production contracts", "Stand up yard capacity", "Keep unit cost low"],
         watch=["Hulls per month", "Contract backlog", "Cost per vessel"],
         problems=["usv_scale", "capital", "infra", "weld", "workforce", "supplier", "quality", "visibility", "adoption", "sub_rate"],
         kinds=["contract", "investment", "deployment", "bid"],
         moves="Design for automated production from day one. Saronic and Anduril bring robotics partners in before the yard is staffed. Assessment."),
    dict(id="robotics", label="Robotics company", roles=["robotics"],
         question="Which constraint can I own, and who will pay for proof?",
         goals=["Land a first production deployment", "Get the technical authority to accept the data", "Make each deployment cheaper than the last"],
         watch=["Time to first production value", "Engineering hours per deployment", "Share of reusable work"],
         problems=["weld", "quality", "workforce", "supplier", "visibility", "adoption", "sub_rate", "usv_scale", "infra", "capital"],
         kinds=["deployment", "contract", "partnership", "investment"],
         moves="Enter through a funded program (MIB, ManTech, a prime's HYPR-style deal) and a supplier or new yard where the baseline is easy to measure. Assessment."),
    dict(id="enabler", label="Supplier or integrator", roles=["enabler"],
         question="How do I grow capacity and qualify faster for the primes?",
         goals=["Win supplier development funding", "Cut rework", "Qualify new methods"],
         watch=["On-time delivery", "First-pass yield", "Qualification lead time"],
         problems=["supplier", "quality", "workforce", "visibility", "weld", "sub_rate", "adoption", "infra", "capital", "usv_scale"],
         kinds=["funding", "contract", "deployment", "workforce"],
         moves="Pair MIB or BlueForge funding with a robotics deployment that produces the quality data the prime needs. Assessment."),
    dict(id="investor", label="Investor", roles=["capital"],
         question="Where does private money unlock Navy demand that's already funded?",
         goals=["Back companies with production contracts", "Find the bottleneck with a budget line", "Pair with public money"],
         watch=["Contract value vs. capital raised", "Government co-investment", "Revenue per site"],
         problems=["capital", "usv_scale", "sub_rate", "infra", "weld", "supplier", "workforce", "quality", "visibility", "adoption"],
         kinds=["investment", "funding", "contract"],
         moves="Follow appropriated money: Arsenal-2, Hadrian F4 and HYPR show public dollars and private rounds landing on the same bottleneck. Assessment."),
]


# ---- Submarine industrial base layer (scripts/submarine.py)
import submarine as SUB
ORGS = [(o[0], o[1], o[2], o[3], SUB.SEGMENT_EDITS.get(o[0], o[4]), *o[5:9],
         SUB.SUMMARY_EDITS[o[0]][0] if o[0] in SUB.SUMMARY_EDITS else o[9], o[10],
         o[11] + SUB.SUMMARY_EDITS[o[0]][1] if o[0] in SUB.SUMMARY_EDITS else o[11]) for o in ORGS] + SUB.ORGS
L = L + SUB.LINKS
PROBLEMS = PROBLEMS + SUB.PROBLEMS
PO = PO + SUB.PO
OFFERINGS = OFFERINGS + SUB.OFFERINGS
PUBS = PUBS + SUB.PUBS
_order = {
    "buyer": ["sub_maint", "outsourcing", "castings", "sub_qualify"],
    "shipyard": ["outsourcing", "castings", "sub_qualify", "sub_maint"],
    "newbuilder": ["outsourcing", "castings", "sub_qualify", "sub_maint"],
    "robotics": ["sub_qualify", "castings", "sub_maint", "outsourcing"],
    "enabler": ["sub_qualify", "castings", "outsourcing", "sub_maint"],
    "investor": ["castings", "outsourcing", "sub_qualify", "sub_maint"],
}
for _p in PERSPECTIVES:
    _p["problems"] = _p["problems"] + [x for x in _order[_p["id"]] if x not in _p["problems"]]


def main():
    orgs = [dict(id=o[0], name=o[1], short=o[2], role=o[3], segment=o[4], city=o[5], country=o[6], lat=o[7], lng=o[8],
                 summary=o[9], website=o[10], sources=o[11]) for o in ORGS]
    ids = {o["id"] for o in orgs}
    links = []
    for i, l in enumerate(L):
        assert l[0] in ids and l[1] in ids, l
        links.append(dict(id=str(uuid.uuid5(uuid.NAMESPACE_URL, f"atlas-link-{i}-{l[0]}-{l[1]}-{l[3]}")), source=l[0], target=l[1], kind=l[2], label=l[3],
                          detail=l[4], amount_usd=l[5], date_label=l[6], evidence=l[7], source_url=l[8]))
    problems = [dict(id=p[0], title=p[1], short=p[2], summary=p[3], metric=p[4], metric_label=p[5], source_url=p[6], sort=p[7]) for p in PROBLEMS]
    pids = {p["id"] for p in problems}
    po = []
    for p in PO:
        assert p[0] in pids and p[1] in ids, p
        po.append(dict(problem_id=p[0], org_id=p[1], stance=p[2], note=p[3], source_url=p[4]))
    for p in PERSPECTIVES:
        assert set(p["problems"]) == pids, p["id"]
    offerings, seen = [], {}
    for i, o in enumerate(OFFERINGS):
        assert o[0] in ids, o
        src = o[6] if o[6].startswith("http") else S[o[6]]
        assert "$" not in o[1] + o[4] + o[5], o  # no prices or dollar figures in listings
        seen[o[0]] = seen.get(o[0], 0) + 1
        offerings.append(dict(id=f"{o[0]}_{seen[o[0]]}", org_id=o[0], title=o[1], kind=o[2], status=o[3], summary=o[4],
                              for_whom=o[5], source_url=src, page_url=o[7], sort=i))
    tids = {t[0] for t in PUB_TYPES}
    oids = {o[0] for o in PUB_OBJ}
    pub_ids = set()
    publications = []
    for i, b in enumerate(PUBS):
        assert len(b) == 12, b[0]
        assert b[0] not in pub_ids and b[3] in tids and b[5] in ("US", "CA", "Intl"), b[0]
        assert set(b[7]) <= oids and set(b[8]) <= pids, b[0]
        assert "$" not in b[1] + b[9] + b[10], b[0]
        assert b[11].startswith("http"), b[0]
        pub_ids.add(b[0])
        publications.append(dict(id=b[0], title=b[1], issuer=b[2], type=b[3], date=b[4], jurisdiction=b[5], status=b[6],
                                 objectives=b[7], problems=b[8], tldr=b[9], why=b[10], url=b[11], sort=i))
    data = dict(orgs=orgs, links=links, problems=problems, problem_orgs=po, perspectives=PERSPECTIVES, offerings=offerings,
                publications=publications)
    os.makedirs(f"{ROOT}/src/data", exist_ok=True)
    json.dump(data, open(f"{ROOT}/src/data/seed.json", "w"), indent=1, ensure_ascii=False)

    def q(v):
        if v is None:
            return "null"
        if isinstance(v, (int, float)):
            return repr(v)
        if isinstance(v, list):
            return "array[" + ",".join(q(x) for x in v) + "]::text[]" if v else "'{}'::text[]"
        return "'" + str(v).replace("'", "''") + "'"
    out = ["begin;", "delete from publications where not added_on_site; delete from offerings; delete from problem_orgs; delete from links; delete from problems; delete from perspectives; delete from orgs;"]
    for o in orgs:
        out.append(f"insert into orgs (id,name,short,role,segment,city,country,lat,lng,summary,website,sources) values ({q(o['id'])},{q(o['name'])},{q(o['short'])},{q(o['role'])},{q(o['segment'])},{q(o['city'])},{q(o['country'])},{q(o['lat'])},{q(o['lng'])},{q(o['summary'])},{q(o['website'])},{q(o['sources'])});")
    for l in links:
        out.append(f"insert into links (id,source,target,kind,label,detail,amount_usd,date_label,evidence,source_url) values ({q(l['id'])},{q(l['source'])},{q(l['target'])},{q(l['kind'])},{q(l['label'])},{q(l['detail'])},{q(l['amount_usd'])},{q(l['date_label'])},{q(l['evidence'])},{q(l['source_url'])});")
    for p in problems:
        out.append(f"insert into problems (id,title,short,summary,metric,metric_label,source_url,sort) values ({q(p['id'])},{q(p['title'])},{q(p['short'])},{q(p['summary'])},{q(p['metric'])},{q(p['metric_label'])},{q(p['source_url'])},{p['sort']});")
    for p in po:
        out.append(f"insert into problem_orgs (problem_id,org_id,stance,note,source_url) values ({q(p['problem_id'])},{q(p['org_id'])},{q(p['stance'])},{q(p['note'])},{q(p['source_url'])});")
    for i, p in enumerate(PERSPECTIVES):
        out.append(f"insert into perspectives (id,label,roles,question,goals,watch,problems,kinds,moves,sort) values ({q(p['id'])},{q(p['label'])},{q(p['roles'])},{q(p['question'])},{q(p['goals'])},{q(p['watch'])},{q(p['problems'])},{q(p['kinds'])},{q(p['moves'])},{i});")
    for o in offerings:
        out.append(f"insert into offerings (id,org_id,title,kind,status,summary,for_whom,source_url,page_url,sort) values ({q(o['id'])},{q(o['org_id'])},{q(o['title'])},{q(o['kind'])},{q(o['status'])},{q(o['summary'])},{q(o['for_whom'])},{q(o['source_url'])},{q(o['page_url'])},{o['sort']});")
    for b in publications:
        out.append(f"insert into publications (id,title,issuer,type,date,jurisdiction,status,objectives,problems,tldr,why,url,sort) values ({q(b['id'])},{q(b['title'])},{q(b['issuer'])},{q(b['type'])},{q(b['date'])},{q(b['jurisdiction'])},{q(b['status'])},{q(b['objectives'])},{q(b['problems'])},{q(b['tldr'])},{q(b['why'])},{q(b['url'])},{b['sort']});")
    out.append("commit;")
    os.makedirs(f"{ROOT}/supabase", exist_ok=True)
    open(f"{ROOT}/supabase/seed.sql", "w").write("\n".join(out) + "\n")
    print(len(orgs), "orgs", len(links), "links", len(problems), "problems", len(po), "problem links", len(offerings), "offerings", len(publications), "publications")


main()
