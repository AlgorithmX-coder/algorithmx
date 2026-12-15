import { JOB_TITLES } from "@/app/ai-cleared/engine/jobTitles";
import { ON_FEET_REASON, reasonFor } from "./reasons";

/* The job map for the AI Fluent picker: everyday UK job titles, each with
 * the words people also type for it, its SOC 2020 sub-major group (so no
 * part of the workforce is missed: research note 09, section 1) and the
 * library modules suggested for it. Data and plain functions only, safe on
 * the server and the client.
 *
 * A title points at a profile, a short list of job modules then skills,
 * most useful first. Every title has at least one job module. While none
 * of a job's modules is available, and for a job typed in that is not on
 * the list, the picker tops up from the skills and says they help in
 * almost any job. */

export interface Profile {
  jobs: readonly number[];
  skills: readonly number[];
}

export const PROFILES = {
  /* office */
  pa: { jobs: [301, 315], skills: [201, 205, 209] },
  admin: { jobs: [301, 302], skills: [201, 203, 204] },
  officeManager: { jobs: [301, 314], skills: [201, 203, 209] },
  reception: { jobs: [302, 336], skills: [201, 208, 212] },
  medReception: { jobs: [302, 340], skills: [201, 208, 212] },
  /* finance */
  financeAssistant: { jobs: [303, 305], skills: [203, 201, 202] },
  payables: { jobs: [303], skills: [203, 201, 210, 209] },
  creditControl: { jobs: [303, 319], skills: [201, 203, 209] },
  mgmtAccountant: { jobs: [304, 303], skills: [203, 204, 202] },
  financeLead: { jobs: [304, 316, 306], skills: [203, 204] },
  bookkeeper: { jobs: [305, 303, 327], skills: [203, 201] },
  payroll: { jobs: [305], skills: [203, 201, 202, 209] },
  audit: { jobs: [306, 304], skills: [202, 203, 206] },
  tax: { jobs: [305, 317], skills: [206, 202, 203] },
  treasury: { jobs: [304], skills: [203, 206, 204, 209] },
  insurance: { jobs: [350, 319, 336], skills: [202, 203, 201] },
  moneyAdvice: { jobs: [350, 336], skills: [202, 201, 203] },
  actuary: { jobs: [350, 304], skills: [203, 206, 204] },
  /* law and governance */
  solicitor: { jobs: [307, 308], skills: [202, 206, 204] },
  litigator: { jobs: [307], skills: [202, 206, 204, 205] },
  paralegal: { jobs: [307, 309, 308], skills: [202, 201] },
  conveyancer: { jobs: [309, 307], skills: [202, 201, 203] },
  inhouse: { jobs: [308, 317, 307], skills: [202, 206] },
  compliance: { jobs: [317, 306, 315], skills: [202, 206] },
  dataProtection: { jobs: [317], skills: [202, 206, 208, 204] },
  cosec: { jobs: [315, 317], skills: [205, 202, 204] },
  contracts: { jobs: [308, 314], skills: [202, 203, 204] },
  /* people */
  hr: { jobs: [311, 310, 312], skills: [202, 208] },
  recruiter: { jobs: [310], skills: [201, 204, 208, 202] },
  learning: { jobs: [312], skills: [204, 208, 205, 202] },
  /* projects, buying and leading */
  pm: { jobs: [313, 314], skills: [205, 203, 209] },
  analyst: { jobs: [313, 318], skills: [205, 202, 204] },
  buyer: { jobs: [314, 308], skills: [203, 202, 201] },
  leader: { jobs: [316, 313, 315], skills: [204, 205] },
  consultant: { jobs: [318, 316], skills: [206, 204, 202] },
  teamLeader: { jobs: [313, 316], skills: [201, 205, 209] },
  /* customers, sales and marketing */
  sales: { jobs: [332], skills: [201, 205, 203, 204] },
  bid: { jobs: [314, 332], skills: [202, 204, 206] },
  marketing: { jobs: [333, 334], skills: [206, 204, 211] },
  comms: { jobs: [333, 318], skills: [204, 206, 205] },
  creative: { jobs: [334, 333], skills: [211, 204, 207] },
  journalist: { jobs: [333, 318], skills: [206, 205, 202] },
  support: { jobs: [336, 302], skills: [201, 208, 205] },
  success: { jobs: [336, 332], skills: [201, 205, 208] },
  estate: { jobs: [335], skills: [211, 201, 212, 204] },
  complaints: { jobs: [319, 336, 311], skills: [202, 201, 205] },
  travel: { jobs: [336, 352], skills: [201, 207, 203] },
  /* IT and digital */
  developer: { jobs: [337], skills: [208, 210, 209, 206] },
  itSupport: { jobs: [337], skills: [208, 209, 201, 211] },
  data: { jobs: [337], skills: [203, 206, 204, 209] },
  product: { jobs: [337, 313], skills: [205, 206, 204] },
  itLeader: { jobs: [337, 316], skills: [209, 210, 204] },
  /* engineering and construction */
  structural: { jobs: [320, 321], skills: [202, 203, 211] },
  civil: { jobs: [320, 321, 324], skills: [202, 203] },
  services: { jobs: [320, 321, 328], skills: [202, 203] },
  architect: { jobs: [320, 323], skills: [202, 204, 211] },
  cad: { jobs: [320], skills: [203, 202, 211, 208] },
  qs: { jobs: [322, 320], skills: [203, 202, 204] },
  surveyor: { jobs: [323, 320], skills: [211, 212, 204] },
  site: { jobs: [324, 325, 313], skills: [211, 212] },
  safety: { jobs: [325, 317], skills: [211, 202, 205] },
  planner: { jobs: [344, 320], skills: [202, 206, 204] },
  /* trades and your own business */
  trade: { jobs: [326, 328, 325], skills: [212, 211] },
  ownTrade: { jobs: [326, 327, 328], skills: [212, 211] },
  builder: { jobs: [326, 327, 325], skills: [212, 211] },
  mechanic: { jobs: [328, 326], skills: [211, 212, 207] },
  soleTrader: { jobs: [327, 352], skills: [212, 211, 201, 207] },
  personalService: { jobs: [352, 327], skills: [212, 211, 207, 201] },
  tutor: { jobs: [352, 343, 327], skills: [204, 212, 207] },
  funeral: { jobs: [352, 336], skills: [201, 204, 207] },
  smallBusiness: { jobs: [327, 316], skills: [203, 201, 212] },
  freelanceCreative: { jobs: [327, 334, 352], skills: [211, 204, 201] },
  grower: { jobs: [351, 326, 327], skills: [212, 211, 203, 207] },
  farm: { jobs: [351, 327], skills: [203, 212, 211, 207] },
  /* factories, buildings and labs */
  maintenance: { jobs: [328, 329, 325], skills: [211, 212] },
  production: { jobs: [329, 325], skills: [203, 211, 205] },
  quality: { jobs: [329, 317], skills: [203, 202, 211] },
  facilities: { jobs: [330, 314], skills: [203, 211, 209] },
  housing: { jobs: [330, 344], skills: [201, 211, 202] },
  lab: { jobs: [331], skills: [203, 206, 202, 211] },
  scientist: { jobs: [331, 318], skills: [206, 202, 203] },
  energy: { jobs: [330, 329], skills: [203, 206, 204] },
  /* hands-on work on a floor, a round or a farm */
  operative: { jobs: [346, 329], skills: [212, 211, 207] },
  labourer: { jobs: [346, 325], skills: [212, 211, 207] },
  goodsOperative: { jobs: [346, 338], skills: [212, 211, 207] },
  cleaning: { jobs: [346], skills: [212, 211, 207, 201] },
  kitchenPorter: { jobs: [346, 347], skills: [212, 211, 207] },
  cleaningLead: { jobs: [339, 346, 330], skills: [212, 203, 211] },
  farmWorker: { jobs: [351, 346], skills: [212, 211, 207] },
  /* shops, hospitality and logistics */
  warehouse: { jobs: [338, 339], skills: [203, 211, 212] },
  warehouseOp: { jobs: [338, 346], skills: [212, 211, 203] },
  logistics: { jobs: [338, 314], skills: [203, 201, 209] },
  driver: { jobs: [338], skills: [212, 211, 207] },
  shopManager: { jobs: [339, 338], skills: [212, 211, 203] },
  shopFloor: { jobs: [346, 339], skills: [212, 211, 207] },
  hospitality: { jobs: [347, 339, 338], skills: [212, 211, 203] },
  kitchen: { jobs: [347], skills: [212, 211, 203, 207] },
  tableService: { jobs: [347], skills: [212, 207, 211] },
  venue: { jobs: [339, 336, 330], skills: [212, 203, 201] },
  /* security, enforcement and travel crews */
  security: { jobs: [348], skills: [212, 211, 207] },
  securityLead: { jobs: [348, 339, 325], skills: [212, 211, 203] },
  enforcement: { jobs: [348, 344], skills: [212, 211, 207] },
  cabinCrew: { jobs: [348, 339], skills: [212, 207] },
  passengerDriver: { jobs: [346, 348], skills: [212, 207] },
  events: { jobs: [333, 339], skills: [201, 204, 203] },
  /* health and care */
  clinicAdmin: { jobs: [340], skills: [205, 204, 201, 202] },
  clinician: { jobs: [349, 340], skills: [202, 206, 212, 211] },
  nurse: { jobs: [349, 341], skills: [212, 202, 206, 211] },
  paramedic: { jobs: [349, 348], skills: [212, 211, 206] },
  alliedHealth: { jobs: [349, 342], skills: [202, 206, 204, 212] },
  healthOther: { jobs: [349], skills: [206, 202, 212, 211] },
  pharmacyCounter: { jobs: [349, 339], skills: [212, 211] },
  careWorker: { jobs: [341], skills: [212, 211, 207] },
  careManager: { jobs: [341, 339], skills: [204, 205, 212] },
  social: { jobs: [342], skills: [205, 202, 212] },
  therapist: { jobs: [342], skills: [205, 207, 202] },
  /* schools, public service and charities */
  teacher: { jobs: [343], skills: [204, 211, 206] },
  schoolSupport: { jobs: [343], skills: [211, 212, 204] },
  schoolOffice: { jobs: [343, 302], skills: [201, 203] },
  schoolLeader: { jobs: [343, 316], skills: [204, 205, 202] },
  lecturer: { jobs: [343, 312], skills: [204, 206, 202] },
  earlyYears: { jobs: [343], skills: [211, 212, 207] },
  civilService: { jobs: [344, 317], skills: [202, 206, 205] },
  council: { jobs: [344], skills: [201, 202, 206, 205] },
  police: { jobs: [344, 348], skills: [202, 205, 212, 211] },
  policeStaff: { jobs: [344], skills: [202, 201, 203, 205] },
  fire: { jobs: [325, 348, 344], skills: [212, 211, 205] },
  forces: { jobs: [325, 348, 313], skills: [212, 205, 202] },
  charity: { jobs: [345], skills: [206, 204, 201] },
  volunteer: { jobs: [345], skills: [201, 212, 204] },
  faith: { jobs: [345], skills: [204, 205, 201, 206] },
  /* new to work */
  newStarter: { jobs: [353], skills: [201, 202, 203, 204] },
} as const satisfies Record<string, Profile>;

export type ProfileKey = keyof typeof PROFILES;

/* What the picker ticks when a job has nothing suitable: core plus these,
 * said honestly. */
export const FALLBACK_SKILLS: readonly number[] = [212, 211];

export interface JobTitle {
  title: string;
  profile: ProfileKey;
  /* SOC 2020 sub-major group, two digits. */
  soc: number;
  /* Other words people type for it. */
  also?: readonly string[];
  /* Said "people in procurement", not "a procurement". */
  work?: boolean;
}

type R = [title: string, profile: ProfileKey, soc: number, also?: readonly string[], work?: boolean];

const ROWS: R[] = [
  /* 11 Corporate managers and directors */
  ["Director", "leader", 11, ["company director"]],
  ["Managing director", "leader", 11, ["md"]],
  ["Chief executive", "leader", 11, ["ceo", "chief exec"]],
  ["Chief operating officer", "leader", 11, ["coo"]],
  ["Chief financial officer", "financeLead", 11, ["cfo"]],
  ["Finance director", "financeLead", 11, ["fd"]],
  ["Head of department", "leader", 11, ["head of"]],
  ["Operations manager", "teamLeader", 11, ["ops manager", "head of operations"]],
  ["Sales director", "sales", 11, ["head of sales"]],
  ["Marketing manager", "marketing", 11, ["head of marketing", "marketing director"]],
  ["HR manager", "hr", 11, ["human resources manager", "personnel manager", "hr director"]],
  ["IT director", "itLeader", 11, ["head of it"]],
  ["Chief technology officer", "itLeader", 11, ["cto"]],
  ["Retail manager", "shopManager", 11, ["area manager", "regional manager"]],
  ["Warehouse manager", "warehouse", 11, ["distribution manager", "depot manager"]],
  ["Purchasing manager", "buyer", 11, ["procurement manager", "head of procurement"]],
  ["Production manager", "production", 11, ["plant manager", "factory manager"]],
  ["Construction manager", "site", 11, ["construction director"]],
  ["Logistics manager", "logistics", 11, ["transport manager", "fleet manager"]],
  ["Customer service manager", "support", 11, ["head of customer service", "contact centre manager"]],
  ["Non-executive director", "leader", 11, ["ned"]],
  ["Board member", "leader", 11, ["trustee board"]],
  ["Managing partner", "leader", 11, ["senior partner"]],
  ["Partner", "leader", 11, ["equity partner"]],
  ["Financial controller", "financeLead", 11, ["head of finance"]],
  ["Programme manager", "pm", 11, ["programme director"]],

  /* 12 Other managers and proprietors */
  ["Owner", "smallBusiness", 12, ["business owner", "proprietor"]],
  ["Founder", "smallBusiness", 12, ["co-founder", "startup founder"]],
  ["Small business owner", "smallBusiness", 12, ["shop owner", "own business", "run my own business"]],
  ["Property manager", "facilities", 12, ["block manager", "estates manager"]],
  ["Restaurant manager", "hospitality", 12, ["cafe manager", "general manager restaurant"]],
  ["Pub landlord", "hospitality", 12, ["publican", "pub manager", "bar manager"]],
  ["Hotel manager", "venue", 12, ["front office manager", "guest house owner"]],
  ["Care home manager", "careManager", 12, ["registered manager", "home manager", "nursing home manager"]],
  ["GP practice manager", "clinicAdmin", 12, ["practice manager", "surgery manager"]],
  ["Shop manager", "shopManager", 12, ["store manager", "branch manager"]],
  ["Leisure centre manager", "venue", 12, ["gym manager", "duty manager"]],
  ["Garage owner", "mechanic", 12, ["garage manager"]],
  ["Farm manager", "farm", 12, ["estate manager farm"]],
  ["Letting agency owner", "estate", 12, ["estate agency owner"]],

  /* 21 Science, research, engineering and technology professionals */
  ["Structural engineer", "structural", 21, ["structures engineer", "structural design engineer", "chartered structural engineer"]],
  ["Civil engineer", "civil", 21, ["highways engineer", "infrastructure engineer", "geotechnical engineer"]],
  ["Mechanical engineer", "services", 21, ["mechanical design engineer"]],
  ["Electrical engineer", "services", 21, ["electrical design engineer", "power engineer"]],
  ["Building services engineer", "services", 21, ["m&e engineer", "mep engineer", "hvac engineer"]],
  ["Design engineer", "cad", 21, ["product design engineer"]],
  ["Engineering manager", "civil", 21, ["chief engineer"]],
  ["Architect", "architect", 21, ["chartered architect", "riba architect"]],
  ["Landscape architect", "architect", 21],
  ["Town planner", "planner", 21, ["planning officer", "planner", "planning consultant"]],
  ["Quantity surveyor", "qs", 21, ["qs", "commercial manager construction", "cost consultant"]],
  ["Building surveyor", "surveyor", 21, ["chartered surveyor", "rics surveyor"]],
  ["Land surveyor", "surveyor", 21, ["topographical surveyor", "geomatics surveyor"]],
  ["Environmental consultant", "scientist", 21, ["ecologist", "sustainability consultant"]],
  ["Software developer", "developer", 21, ["programmer", "coder", "developer"]],
  ["Software engineer", "developer", 21, ["full stack developer", "backend engineer", "frontend engineer"]],
  ["Web developer", "developer", 21, ["web designer"]],
  ["DevOps engineer", "developer", 21, ["site reliability engineer", "sre", "platform engineer"]],
  ["Cloud engineer", "developer", 21, ["azure engineer", "aws engineer"]],
  ["Data scientist", "data", 21, ["machine learning engineer"]],
  ["Data engineer", "data", 21],
  ["Technical architect", "developer", 21, ["solutions architect", "enterprise architect"]],
  ["IT manager", "itLeader", 21, ["it lead"]],
  ["Cyber security analyst", "itSupport", 21, ["cyber security", "infosec analyst"]],
  ["Security analyst", "itSupport", 21, ["soc analyst"]],
  ["Network engineer", "itSupport", 21, ["network administrator"]],
  ["Database administrator", "data", 21, ["dba"]],
  ["QA tester", "developer", 21, ["software tester", "test engineer", "qa engineer"]],
  ["Graphic designer", "creative", 21, ["designer", "visual designer"]],
  ["UX designer", "product", 21, ["user experience designer", "ui designer", "product designer"]],
  ["Research scientist", "scientist", 21, ["scientist", "researcher", "chemist", "biologist", "physicist"]],

  /* 22 Health professionals */
  ["Nurse", "nurse", 22, ["registered nurse", "staff nurse", "rgn", "ward sister", "charge nurse"]],
  ["District nurse", "nurse", 22, ["community nurse"]],
  ["Practice nurse", "nurse", 22, ["gp nurse"]],
  ["Midwife", "nurse", 22, ["community midwife"]],
  ["Doctor", "clinician", 22, ["gp", "general practitioner", "consultant doctor", "junior doctor", "physician", "surgeon"]],
  ["Pharmacist", "healthOther", 22, ["community pharmacist", "hospital pharmacist"]],
  ["Physiotherapist", "alliedHealth", 22, ["physio"]],
  ["Occupational therapist", "alliedHealth", 22, ["ot"]],
  ["Paramedic", "paramedic", 22, ["ambulance paramedic"]],
  ["Dentist", "clinician", 22, ["dental surgeon"]],
  ["Optometrist", "clinician", 22, ["optician"]],
  ["Radiographer", "alliedHealth", 22, ["sonographer"]],
  ["Speech and language therapist", "alliedHealth", 22, ["salt"]],
  ["Psychologist", "therapist", 22, ["clinical psychologist"]],
  ["Dietitian", "alliedHealth", 22, ["nutritionist"]],
  ["Vet", "healthOther", 22, ["veterinary surgeon"]],

  /* 23 Teaching and other educational professionals */
  ["Teacher", "teacher", 23, ["school teacher", "classroom teacher"]],
  ["Primary teacher", "teacher", 23, ["primary school teacher", "infant teacher"]],
  ["Secondary teacher", "teacher", 23, ["secondary school teacher", "maths teacher", "english teacher", "science teacher"]],
  ["SEN teacher", "teacher", 23, ["special needs teacher", "send teacher", "senco"]],
  ["Head teacher", "schoolLeader", 23, ["headteacher", "head", "principal", "deputy head", "assistant head"]],
  ["Lecturer", "lecturer", 23, ["university lecturer", "college lecturer", "professor", "academic"]],
  ["Further education tutor", "lecturer", 23, ["fe tutor", "college tutor"]],
  ["Private tutor", "tutor", 23, ["tutor", "home tutor"]],
  ["Nursery teacher", "earlyYears", 23, ["early years teacher"]],

  /* 24 Business, media and public service professionals */
  ["Accountant", "mgmtAccountant", 24, ["chartered accountant", "aca", "acca"]],
  ["Management accountant", "mgmtAccountant", 24, ["cima", "fp&a", "financial analyst"]],
  ["Auditor", "audit", 24, ["external auditor", "audit senior"]],
  ["Internal auditor", "audit", 24, ["internal audit"]],
  ["Tax adviser", "tax", 24, ["tax advisor", "tax accountant"]],
  ["Treasury analyst", "treasury", 24, ["treasurer"]],
  ["Actuary", "actuary", 24],
  ["Solicitor", "solicitor", 24, ["lawyer", "attorney"]],
  ["Barrister", "litigator", 24, ["advocate", "counsel"]],
  ["Litigation solicitor", "litigator", 24, ["litigator", "dispute resolution lawyer"]],
  ["Trainee solicitor", "solicitor", 24, ["trainee lawyer"]],
  ["In-house counsel", "inhouse", 24, ["in house lawyer", "legal counsel"]],
  ["General counsel", "inhouse", 24, ["head of legal"]],
  ["Project manager", "pm", 24, ["project lead", "project coordinator"]],
  ["Business analyst", "analyst", 24, ["ba"]],
  ["Management consultant", "consultant", 24, ["strategy consultant"]],
  ["Consultant", "consultant", 24, ["adviser", "advisor"]],
  ["Social worker", "social", 24, ["children's social worker", "adult social worker", "family social worker"]],
  ["Probation officer", "social", 24, ["probation"]],
  ["Journalist", "journalist", 24, ["reporter", "news reporter"]],
  ["Editor", "journalist", 24, ["sub-editor", "news editor"]],
  ["PR manager", "comms", 24, ["public relations", "press officer", "pr officer"]],
  ["Communications manager", "comms", 24, ["comms manager", "internal communications"]],
  ["Economist", "consultant", 24],
  ["Policy adviser", "civilService", 24, ["policy officer", "policy advisor"]],
  ["Minister of religion", "faith", 24, ["vicar", "priest", "imam", "rabbi", "chaplain", "pastor"]],

  /* 31 Science, engineering and technology associate professionals */
  ["IT support", "itSupport", 31, ["it technician", "desktop support", "it support technician"], true],
  ["Service desk analyst", "itSupport", 31, ["service desk"]],
  ["Help desk", "itSupport", 31, ["helpdesk"], true],
  ["Systems administrator", "itSupport", 31, ["sysadmin", "systems admin"]],
  ["Support engineer", "itSupport", 31, ["technical support engineer", "application support"]],
  ["CAD technician", "cad", 31, ["cad designer", "draughtsman", "draughtsperson", "drafter", "autocad"]],
  ["BIM coordinator", "cad", 31, ["bim manager", "bim technician", "revit technician"]],
  ["Architectural technologist", "architect", 31, ["architectural technician", "architectural assistant"]],
  ["Engineering technician", "maintenance", 31, ["electrical technician", "mechanical technician"]],
  ["Laboratory technician", "lab", 31, ["lab technician", "lab tech", "lab analyst"]],
  ["Quality control inspector", "quality", 31, ["qc inspector", "inspector", "quality inspector"]],
  ["Building control officer", "surveyor", 31, ["building inspector", "building control surveyor"]],
  ["Energy analyst", "energy", 31, ["energy manager", "utilities analyst", "sustainability manager"]],

  /* 32 Health and social care associate professionals */
  ["Pharmacy technician", "pharmacyCounter", 32, ["pharmacy tech"]],
  ["Dental nurse", "healthOther", 32, ["dental assistant"]],
  ["Youth worker", "social", 32, ["youth support worker"]],
  ["Housing officer", "housing", 32, ["housing manager", "tenancy officer", "housing support officer", "housing association"]],
  ["Counsellor", "therapist", 32, ["therapist", "psychotherapist", "mental health practitioner"]],
  ["Family support worker", "social", 32, ["family worker", "early help worker"]],
  ["Higher level teaching assistant", "schoolSupport", 32, ["hlta"]],
  ["Nursery manager", "earlyYears", 32, ["early years manager", "nursery practitioner", "early years practitioner"]],
  ["Healthcare assistant", "careWorker", 32, ["hca", "health care assistant", "nursing assistant"]],

  /* 33 Protective service occupations */
  ["Police officer", "police", 33, ["police constable", "pc", "detective", "sergeant"]],
  ["Police staff", "policeStaff", 33, ["police civilian", "police admin", "police support staff", "police"], true],
  ["Police community support officer", "police", 33, ["pcso"]],
  ["Firefighter", "fire", 33, ["fire officer", "fire service", "fireman"]],
  ["Prison officer", "enforcement", 33, ["custody officer", "prison"]],
  ["Armed forces", "forces", 33, ["soldier", "army", "navy", "raf", "military"], true],

  /* 34 Culture, media and sports occupations */
  ["Photographer", "freelanceCreative", 34, ["wedding photographer", "videographer"]],
  ["Artist", "freelanceCreative", 34, ["illustrator", "painter artist"]],
  ["Musician", "freelanceCreative", 34, ["music teacher", "singer"]],
  ["Writer", "freelanceCreative", 34, ["author", "copywriter", "content writer"]],
  ["Translator", "freelanceCreative", 34, ["interpreter"]],
  ["Producer", "creative", 34, ["tv producer", "film producer", "video producer"]],
  ["Fitness instructor", "personalService", 34, ["personal trainer", "pt", "coach", "sports coach", "yoga teacher"]],

  /* 35 Business and public service associate professionals */
  ["Account manager", "sales", 35, ["key account manager"]],
  ["Account executive", "sales", 35],
  ["Sales executive", "sales", 35, ["sales rep", "sales representative", "salesperson"]],
  ["Sales manager", "sales", 35, ["sales lead"]],
  ["Business development manager", "sales", 35, ["bdm", "business development"]],
  ["Bid manager", "bid", 35, ["bid writer", "proposal manager", "tender writer"]],
  ["Marketing executive", "marketing", 35, ["marketer", "digital marketing"]],
  ["Marketing assistant", "marketing", 35],
  ["Social media manager", "marketing", 35, ["social media", "community manager"]],
  ["Content manager", "comms", 35, ["content editor", "content strategist"]],
  ["Event manager", "events", 35, ["events coordinator", "event planner", "wedding planner"]],
  ["Estate agent", "estate", 35, ["sales negotiator", "property agent", "valuer"]],
  ["Letting agent", "estate", 35, ["lettings negotiator", "lettings manager"]],
  ["HR advisor", "hr", 35, ["hr adviser", "hr officer", "people adviser"]],
  ["HR business partner", "hr", 35, ["hrbp"]],
  ["People partner", "hr", 35, ["people manager hr"]],
  ["Recruiter", "recruiter", 35, ["recruitment consultant", "resourcer", "talent partner", "headhunter"]],
  ["Talent acquisition", "recruiter", 35, ["recruitment"], true],
  ["Training manager", "learning", 35, ["trainer", "training officer"]],
  ["Learning and development", "learning", 35, ["l&d", "learning designer", "instructional designer"], true],
  ["Wellbeing lead", "hr", 35, ["wellbeing manager"]],
  ["Health and safety officer", "safety", 35, ["h&s officer", "health and safety manager", "safety advisor", "she advisor", "hse"]],
  ["Compliance officer", "compliance", 35, ["compliance manager", "compliance analyst"]],
  ["Risk manager", "compliance", 35, ["risk analyst", "risk officer"]],
  ["Data protection officer", "dataProtection", 35, ["dpo", "privacy officer", "gdpr"]],
  ["Underwriter", "insurance", 35, ["insurance underwriter"]],
  ["Claims handler", "insurance", 35, ["claims adjuster", "loss adjuster", "claims"]],
  ["Mortgage adviser", "moneyAdvice", 35, ["mortgage advisor", "mortgage broker", "financial adviser", "financial advisor"]],
  ["Bank adviser", "moneyAdvice", 35, ["bank cashier", "bank clerk", "banking", "customer adviser bank"]],
  ["Data analyst", "data", 35, ["reporting analyst", "bi analyst", "insight analyst", "analyst"]],
  ["Product manager", "product", 35, ["product owner"]],
  ["Paralegal", "paralegal", 35, ["legal executive", "cilex"]],
  ["Conveyancer", "conveyancer", 35, ["licensed conveyancer", "conveyancing", "property paralegal"]],
  ["Contracts manager", "contracts", 35, ["contract manager", "commercial manager"]],
  ["Procurement", "buyer", 35, ["procurement officer", "procurement specialist", "purchasing"], true],
  ["Buyer", "buyer", 35, ["purchaser", "category manager"]],
  ["Supply chain", "logistics", 35, ["supply chain analyst", "supply chain manager", "planner supply"], true],
  ["Logistics coordinator", "logistics", 35, ["transport planner", "shipping coordinator", "freight forwarder"]],
  ["Estimator", "qs", 35, ["cost estimator"]],
  ["Customer success manager", "success", 35, ["customer success"]],
  ["Client relationship manager", "success", 35, ["relationship manager"]],
  ["Public services associate", "council", 35, ["benefits assessor", "case worker", "caseworker"]],
  ["Fundraiser", "charity", 35, ["fundraising manager", "bid writer charity", "grants officer"]],
  ["Charity manager", "charity", 35, ["charity worker", "charity officer", "community worker"]],
  ["Travel agent", "travel", 35, ["travel consultant"]],
  ["Credit controller", "creditControl", 35, ["credit control", "collections"]],

  /* 41 Administrative occupations */
  ["Administrator", "admin", 41, ["admin", "admin assistant", "administrative assistant", "office administrator"]],
  ["Office manager", "officeManager", 41, ["office coordinator", "business manager"]],
  ["Team administrator", "admin", 41, ["team coordinator", "team secretary"]],
  ["Bookkeeper", "bookkeeper", 41, ["book keeper"]],
  ["Payroll administrator", "payroll", 41, ["payroll officer", "payroll clerk", "payroll"]],
  ["Payroll manager", "payroll", 41],
  ["Accounts assistant", "financeAssistant", 41, ["accounts clerk", "finance clerk"]],
  ["Finance assistant", "financeAssistant", 41, ["finance administrator", "finance officer", "accounts administrator"]],
  ["Finance manager", "mgmtAccountant", 41],
  ["Accounts payable", "payables", 41, ["ap clerk", "purchase ledger", "invoices"], true],
  ["Accounts receivable", "creditControl", 41, ["ar clerk", "sales ledger", "billing"], true],
  ["Purchase ledger clerk", "payables", 41, ["purchase ledger assistant"]],
  ["Civil servant", "civilService", 41, ["civil service", "government officer", "executive officer", "higher executive officer", "hmrc", "dwp"]],
  ["Council officer", "council", 41, ["local government officer", "local authority officer", "council worker", "council"]],
  ["HR administrator", "hr", 41, ["hr assistant", "hr admin", "people administrator"]],
  ["Records officer", "admin", 41, ["records clerk", "data entry clerk", "data entry"]],
  ["Customer accounts administrator", "creditControl", 41, ["billing administrator"]],
  ["Sales administrator", "admin", 41, ["sales coordinator", "sales support"]],
  ["Project coordinator", "pm", 41, ["project administrator", "project support officer", "pmo"]],
  ["Exams officer", "schoolOffice", 41, ["exams manager"]],

  /* 42 Secretarial and related */
  ["Receptionist", "reception", 42, ["front desk", "front of house receptionist"]],
  ["Executive assistant", "pa", 42, ["ea", "executive pa"]],
  ["Personal assistant", "pa", 42, ["pa", "secretary"]],
  ["Medical secretary", "clinicAdmin", 42, ["medical pa", "medical administrator", "ward clerk"]],
  ["Legal secretary", "paralegal", 42, ["legal pa"]],
  ["Legal assistant", "paralegal", 42, ["legal administrator"]],
  ["School secretary", "schoolOffice", 42, ["school administrator", "school office", "school business manager"]],
  ["GP receptionist", "medReception", 42, ["medical receptionist", "surgery receptionist", "doctors receptionist", "dental receptionist"]],
  ["Company secretary", "cosec", 42, ["governance officer", "clerk to the board", "board secretary", "clerk to governors"]],

  /* 51 Skilled agricultural and related trades */
  ["Gardener", "grower", 51, ["landscaper", "landscape gardener", "groundskeeper", "tree surgeon"]],
  ["Farmer", "farm", 51, ["farming", "dairy farmer", "agriculture"]],

  /* 52 Skilled metal, electrical and electronic trades */
  ["Electrician", "trade", 52, ["sparky", "electrical contractor", "approved electrician"]],
  ["Self-employed electrician", "ownTrade", 52, ["electrician sole trader", "own electrical business"]],
  ["Vehicle technician", "mechanic", 52, ["motor mechanic", "car mechanic", "mot tester", "auto electrician"]],
  ["Mechanic", "mechanic", 52, ["hgv mechanic", "plant mechanic"]],
  ["Maintenance engineer", "maintenance", 52, ["maintenance technician", "maintenance fitter", "multi-skilled engineer"]],
  ["Field service engineer", "maintenance", 52, ["service engineer", "field engineer", "service technician"]],
  ["Gas engineer", "trade", 52, ["gas safe engineer", "heating engineer", "boiler engineer"]],
  ["Welder", "trade", 52, ["fabricator", "welder fabricator"]],
  ["Lift engineer", "maintenance", 52],
  ["Air conditioning engineer", "trade", 52, ["refrigeration engineer", "hvac technician"]],
  ["Telecoms engineer", "maintenance", 52, ["broadband engineer", "telecoms technician"]],

  /* 53 Skilled construction and building trades */
  ["Plumber", "trade", 53, ["plumbing and heating engineer"]],
  ["Self-employed plumber", "ownTrade", 53],
  ["Builder", "builder", 53, ["general builder", "building contractor"]],
  ["Carpenter", "trade", 53, ["joiner", "chippy"]],
  ["Bricklayer", "trade", 53, ["brickie"]],
  ["Painter and decorator", "trade", 53, ["decorator", "painter"]],
  ["Plasterer", "trade", 53],
  ["Roofer", "trade", 53],
  ["Tiler", "trade", 53, ["floor fitter", "flooring fitter"]],
  ["Kitchen fitter", "trade", 53, ["bathroom fitter", "installer"]],
  ["Site manager", "site", 53, ["site agent", "construction site manager"]],
  ["Site supervisor", "site", 53, ["foreman", "site foreman", "general foreman"]],
  ["Handyman", "ownTrade", 53, ["handyperson", "odd jobs"]],
  ["Window fitter", "trade", 53, ["glazier"]],

  /* 54 Textiles, printing and other skilled trades */
  ["Chef", "hospitality", 54, ["head chef", "sous chef", "chef de partie"]],
  ["Cook", "kitchen", 54, ["school cook", "care home cook"]],
  ["Catering manager", "hospitality", 54, ["kitchen manager"]],
  ["Baker", "kitchen", 54],
  ["Butcher", "kitchen", 54],
  ["Florist", "personalService", 54],
  ["Printer", "production", 54, ["print finisher", "print operator"]],
  ["Tailor", "personalService", 54, ["dressmaker", "seamstress", "upholsterer"]],

  /* 61 Caring personal service occupations */
  ["Care worker", "careWorker", 61, ["carer", "care assistant", "support worker", "home carer", "domiciliary carer"]],
  ["Senior care worker", "careManager", 61, ["senior carer", "team leader care", "care coordinator"]],
  ["Nursing auxiliary", "careWorker", 61, ["nursing auxiliary assistant"]],
  ["Teaching assistant", "schoolSupport", 61, ["ta", "classroom assistant", "learning support assistant", "lsa"]],
  ["School support assistant", "schoolSupport", 61, ["educational support assistant", "sen teaching assistant"]],
  ["Childminder", "earlyYears", 61, ["nanny", "au pair"]],
  ["Personal assistant to a disabled person", "careWorker", 61, ["personal care assistant"]],

  /* 62 Leisure, travel and related personal service */
  ["Hairdresser", "personalService", 62, ["barber", "hair stylist", "stylist"]],
  ["Beautician", "personalService", 62, ["beauty therapist", "nail technician", "makeup artist"]],
  ["Cleaning supervisor", "cleaningLead", 62, ["housekeeping supervisor", "cleaning manager", "head housekeeper"]],
  ["Caretaker", "facilities", 62, ["site caretaker", "school caretaker", "janitor"]],
  ["Cabin crew", "cabinCrew", 62, ["flight attendant", "air steward", "airport staff"]],
  ["Funeral director", "funeral", 62, ["undertaker"]],
  ["Dog groomer", "personalService", 62, ["dog walker", "pet sitter"]],

  /* 63 Community and civil enforcement */
  ["Civil enforcement officer", "enforcement", 63, ["parking warden", "traffic warden", "parking enforcement officer"]],
  ["Community warden", "enforcement", 63, ["neighbourhood warden"]],

  /* 71 Sales occupations */
  ["Shop assistant", "shopFloor", 71, ["retail assistant", "sales assistant", "shop worker", "retail"]],
  ["Retail supervisor", "shopManager", 71, ["shop supervisor", "assistant manager shop", "team leader retail"]],
  ["Cashier", "shopFloor", 71, ["checkout operator", "till operator"]],
  ["Pharmacy assistant", "pharmacyCounter", 71, ["dispensing assistant", "counter assistant"]],
  ["Shopkeeper", "smallBusiness", 71, ["newsagent", "corner shop owner"]],
  ["Telesales", "sales", 71, ["telemarketing", "telesales executive"], true],
  ["Market trader", "soleTrader", 71, ["stallholder"]],
  ["Merchandiser", "shopFloor", 71, ["visual merchandiser"]],

  /* 72 Customer service occupations */
  ["Customer service advisor", "support", 72, ["customer service", "customer adviser", "customer service representative", "csr"]],
  ["Call centre agent", "support", 72, ["call handler", "contact centre agent", "call centre"]],
  ["Customer service team leader", "support", 72, ["call centre team leader", "customer service supervisor"]],
  ["Client services", "support", 72, ["client service executive"], true],
  ["Front of house", "reception", 72, ["foh"], true],
  ["Complaints handler", "complaints", 72, ["complaints officer", "complaints manager"]],

  /* 81 Process, plant and machine operatives */
  ["Factory operative", "operative", 81, ["factory worker", "production operative", "line worker", "assembly worker"]],
  ["Machine operator", "operative", 81, ["cnc operator", "press operator"]],
  ["Food production operative", "operative", 81, ["food operative", "food factory worker"]],
  ["Production supervisor", "production", 81, ["shift supervisor factory", "line leader", "production team leader"]],
  ["Quality inspector", "quality", 81, ["goods inspector", "quality checker"]],
  ["Quality manager", "quality", 81, ["quality assurance manager", "qa manager", "quality engineer"]],

  /* 82 Transport and mobile machine drivers */
  ["Delivery driver", "driver", 82, ["courier", "van driver", "multi-drop driver"]],
  ["HGV driver", "driver", 82, ["lorry driver", "truck driver", "class 1 driver", "class 2 driver"]],
  ["Bus driver", "passengerDriver", 82, ["coach driver"]],
  ["Taxi driver", "soleTrader", 82, ["private hire driver", "cab driver", "uber driver", "chauffeur"]],
  ["Forklift driver", "driver", 82, ["forklift operator", "reach truck driver"]],
  ["Train driver", "passengerDriver", 82],
  ["Driver", "driver", 82, ["drivers"]],

  /* 91 Elementary trades and related */
  ["Labourer", "labourer", 91, ["general labourer", "construction labourer", "groundworker"]],
  ["Packer", "goodsOperative", 91, ["packing operative"]],
  ["Farm worker", "farmWorker", 91, ["farm hand", "agricultural worker", "fruit picker"]],

  /* 92 Elementary administration and service */
  ["Cleaner", "cleaning", 92, ["cleaning operative", "office cleaner", "domestic cleaner", "housekeeper", "hotel housekeeper"]],
  ["Kitchen porter", "kitchenPorter", 92, ["kp", "kitchen assistant", "pot wash"]],
  ["Warehouse operative", "warehouseOp", 92, ["warehouse worker", "picker", "stock controller", "warehouse assistant"]],
  ["Warehouse supervisor", "warehouse", 92, ["warehouse team leader", "shift manager warehouse"]],
  ["Waiter", "tableService", 92, ["waitress", "waiting staff", "server", "barista"]],
  ["Bar staff", "tableService", 92, ["bartender", "bar worker", "barman", "barmaid"]],
  ["Security officer", "security", 92, ["security guard", "door supervisor", "bouncer"]],
  ["Security supervisor", "securityLead", 92, ["security manager"]],
  ["Postal worker", "goodsOperative", 92, ["postman", "postwoman", "postie", "mail sorter"]],
  ["Window cleaner", "soleTrader", 92],
  ["Refuse collector", "cleaning", 92, ["bin man", "waste operative"]],
  ["Car valeter", "cleaning", 92, ["car washer"]],

  /* Starting out, working for yourself, and a few that fit anywhere */
  ["Apprentice", "newStarter", 41, ["apprenticeship"]],
  ["Intern", "newStarter", 41, ["work experience"]],
  ["Graduate trainee", "newStarter", 41, ["graduate", "grad scheme"]],
  ["Contractor", "soleTrader", 41, ["freelancer", "freelance", "self-employed", "sole trader", "self employed"]],
  ["Volunteer", "volunteer", 92, ["volunteering"]],
  ["Team leader", "teamLeader", 41, ["supervisor", "team manager", "line manager", "manager"]],
  ["Facilities manager", "facilities", 12, ["facilities coordinator", "estates officer", "building manager"]],
  ["Health and safety manager", "safety", 35, ["head of health and safety"]],
];

export const JOB_MAP: readonly JobTitle[] = ROWS.map(([title, profile, soc, also, work]) => ({ title, profile, soc, ...(also ? { also } : {}), ...(work ? { work } : {}) }));

/* Every job title the AI Cleared picker offers (jobTitles.ts) is here too,
 * so a learner on both courses finds the same words. "Other" is not a job. */
export const CLEARED_TITLES_COVERED = JOB_TITLES.filter((t) => t.title !== "Other").map((t) => t.title);

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9&+ ]+/g, " ").replace(/\s+/g, " ").trim();

export function jobByTitle(title: string): JobTitle | null {
  const t = norm(title);
  return JOB_MAP.find((j) => norm(j.title) === t) ?? null;
}

/* The search box: titles first, then the words people also type, best
 * matches first. Never more than `limit`. */
export function searchJobs(query: string, limit = 8): JobTitle[] {
  const q = norm(query);
  if (q.length < 2) return [];
  const scored: { j: JobTitle; s: number }[] = [];
  for (const j of JOB_MAP) {
    const t = norm(j.title);
    const also = (j.also ?? []).map(norm);
    let s = 0;
    if (t === q) s = 100;
    else if (also.includes(q)) s = 90;
    else if (t.startsWith(q)) s = 80;
    else if (t.split(" ").some((w) => w.startsWith(q))) s = 70;
    else if (also.some((a) => a.startsWith(q))) s = 60;
    else if (also.some((a) => a.split(" ").some((w) => w.startsWith(q)))) s = 50;
    else if (t.includes(q)) s = 40;
    else if (also.some((a) => a.includes(q))) s = 30;
    if (s) scored.push({ j, s });
  }
  return scored
    .sort((a, b) => b.s - a.s || a.j.title.length - b.j.title.length || a.j.title.localeCompare(b.j.title))
    .slice(0, limit)
    .map((x) => x.j);
}

/* The line above the ticks when nothing is written for the job itself:
 * the benefit, with the count right, and no hint they were written for it. */
export function generalSkillsNote(count: number): string {
  const words = ["", "one", "two", "three", "four", "five", "six"];
  const n = words[count] ?? String(count);
  const lead = count === 1 ? "This skill helps" : `These ${n} skills help`;
  return `${lead} in almost any job. Add any others below.`;
}

/* "a site manager", "an HR manager", "an electrician" */
export function withArticle(title: string): string {
  const first = title.split(/[\s-]/)[0];
  const acronym = first.length > 1 && first === first.toUpperCase() && /[A-Z]/.test(first);
  const shown = acronym ? title : title.charAt(0).toLowerCase() + title.slice(1);
  const an = acronym ? /^[AEFHILMNORSX]/.test(first) : /^[aeiou]/i.test(first) && !/^(uni|use|eu|one)/i.test(first);
  return `${an ? "an" : "a"} ${shown}`;
}

export interface Suggestion {
  n: number;
  /* One short line tied to the job, or null when there is no honest one. */
  why: string | null;
}

/* Every course needs this many chosen modules passed (MIN_CHOSEN_PASSED),
 * so the picker always arrives with at least this many ticked. */
export const MIN_SUGGESTED = 4;

/* When the job gives fewer than four, the rest come from the skills, by how
 * the person works: on their feet, the phone-friendly skills first. */
export const TOP_UP_DESK: readonly number[] = [201, 202, 203, 204, 212, 211];
export const TOP_UP_FEET: readonly number[] = [212, 211, 201, 207, 204, 202];

/* About five modules to tick, at least four: the job modules for the job
 * (three at most), the phone and photo skills for someone on their feet,
 * then the job's skills, then a top-up from the skills. Only modules in
 * `open` (available) are suggested, so a module not yet built is never
 * ticked. `nothingForJob` is true for a job not on the list, or while none
 * of its job modules is available; the picker then shows the general note. */
export function suggest(job: JobTitle | null, onFeet: boolean | null, open: ReadonlySet<number>, max = 5): { picks: Suggestion[]; nothingForJob: boolean } {
  const out: Suggestion[] = [];
  const title = job?.title ?? null;
  const profile = job ? job.profile : null;
  const add = (n: number, why: string | null) => {
    if (open.has(n) && !out.some((s) => s.n === n)) out.push({ n, why });
  };
  const own = (n: number) => reasonFor(title, profile, n);
  const jobs = profile ? PROFILES[profile].jobs : [];
  const skills = profile ? PROFILES[profile].skills : [];
  jobs.slice(0, 3).forEach((n) => add(n, own(n)));
  if (onFeet) FALLBACK_SKILLS.forEach((n) => add(n, own(n) ?? ON_FEET_REASON[n] ?? null));
  skills.forEach((n) => add(n, own(n)));
  const nothingForJob = !job || !jobs.some((n) => open.has(n));
  for (const n of onFeet ? TOP_UP_FEET : TOP_UP_DESK) {
    if (out.length >= MIN_SUGGESTED) break;
    add(n, onFeet ? (ON_FEET_REASON[n] ?? null) : null);
  }
  return { picks: out.slice(0, Math.max(max, MIN_SUGGESTED)), nothingForJob };
}
