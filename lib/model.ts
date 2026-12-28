export const cities = ["Ahmedabad", "Vadodara", "Surat", "Rajkot", "Gandhinagar", "Anand"]
export const specialties = [
  {
    slug: "dentistry",
    name: "Dentistry",
    aliases: "dental teeth dentist",
    topic: "dental checkups, restorative care and other dental appointments",
    question: "Which appointments can I combine in one trip?",
  },
  {
    slug: "ophthalmology",
    name: "Ophthalmology",
    aliases: "vision eye care",
    topic: "eye examinations, vision care and specialist reviews",
    question: "Will I need someone to accompany me after the exam?",
  },
  {
    slug: "orthopaedics",
    name: "Orthopaedics",
    aliases: "orthopedics joints bone knee",
    topic: "bone and joint consultations and mobility reviews",
    question: "What mobility support should I arrange for the journey?",
  },
  {
    slug: "cardiology",
    name: "Cardiology",
    aliases: "heart cardiac",
    topic: "heart health consultations and follow-up appointments",
    question: "Which previous test results would help at my appointment?",
  },
  {
    slug: "health-checkups",
    name: "Health checkups",
    aliases: "screening preventive check ups",
    topic: "preventive health visits and reviews of results",
    question: "Which tests and result reviews are included in the package?",
  },
  {
    slug: "dermatology",
    name: "Dermatology",
    aliases: "hair nails skin",
    topic: "skin, hair and nail consultations",
    question: "Does the clinic offer a follow-up after I return home?",
  },
  {
    slug: "neurology",
    name: "Neurology",
    aliases: "brain nerve",
    topic: "neurological consultations and reviews",
    question: "What information will the specialist need before the visit?",
  },
  {
    slug: "oncology",
    name: "Oncology",
    aliases: "cancer",
    topic: "oncology consultations and second opinions",
    question: "How can my clinicians coordinate across countries?",
  },
  {
    slug: "physiotherapy",
    name: "Physiotherapy",
    aliases: "physical rehabilitation",
    topic: "physical therapy sessions and progress reviews",
    question: "How many visits might fit within my stay?",
  },
  {
    slug: "general-medicine",
    name: "General medicine",
    aliases: "primary physician",
    topic: "general medical consultations and routine reviews",
    question: "Who can answer follow-up questions when I am back home?",
  },
  {
    slug: "general-surgery",
    name: "General surgery",
    aliases: "surgeon",
    topic: "surgical consultations and post-visit planning",
    question: "What review will I need before my return flight?",
  },
  {
    slug: "gynaecology",
    name: "Gynaecology",
    aliases: "gynecology women",
    topic: "gynaecology consultations and checkups",
    question: "Can I request a clinician who speaks my preferred language?",
  },
]
export type Specialty = (typeof specialties)[number]
export type Kind = "doctors" | "hospitals"
export type Provider = {
  id: string
  kind: Kind
  name: string
  city: string
  services: string[]
  languages: string
  description: string
  hospitalId?: string
  affiliation: string
  qualification: string
  methods: string
  availability: string
  fee: string
  registration: string
  address: string
  contact: string
  source: string
  checked: string
  expires: string
  sample: boolean
}
export type Entry = Provider & { status: "draft" | "published" | "inactive" }
export type DirectoryData = { providers: Provider[]; services: Specialty[]; locations: string[] }
export const stages = [
  "New",
  "Contacted",
  "Comparing options",
  "Coordinating visit",
  "Follow-up",
  "Closed",
  "Withdrawn",
] as const
export const channels = ["Email", "Phone"] as const
export const timeSlots = [
  "Morning (9 am–12 pm)",
  "Afternoon (12–5 pm)",
  "Evening (5–8 pm)",
  "Any time",
] as const
export const languages = ["English", "Gujarati", "Hindi"]
export const consentVersion = "enquiry-v1"
export const consentText =
  "I agree to CareRoots using my details to coordinate this enquiry and contact me about it."
export const isKind = (value: string): value is Kind => value === "doctors" || value === "hospitals"
export const label = (slug: string) => specialties.find((s) => s.slug === slug)?.name ?? slug
export const providerPath = (p: Provider) => "/" + p.kind + "/" + p.id
export function planPath(service = "", city = "", provider = "") {
  const query = new URLSearchParams()
  if (service) query.set("service", service)
  if (city) query.set("city", city)
  if (provider) query.set("provider", provider)
  return "/plan" + (query.size ? "?" + query.toString() : "")
}
export function indiaDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())
}
export type Query = Record<string, string | string[] | undefined>
export function param(value: Query[string]) {
  return (Array.isArray(value) ? value[0] : value)?.trim().slice(0, 120) ?? ""
}
export function matches(p: Provider, query: string) {
  const text = [
    p.name,
    p.city,
    p.affiliation,
    p.qualification,
    p.languages,
    p.methods,
    ...p.services.map((s) => label(s) + " " + specialties.find((t) => t.slug === s)?.aliases),
  ]
    .join(" ")
    .toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word))
}
