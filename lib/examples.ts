import type { Provider } from "./model"

// These fictional records exist only in development and are never inserted into the provider table.
const samples: Provider[] = []
function example(city: string, hospital: string, doctors: string[][]) {
  const cityId = city.toLowerCase()
  const base: Provider = {
    sample: true,
    id: "sample-" + cityId,
    kind: "hospitals",
    name: hospital,
    city,
    services: doctors.map(([, slug]) => slug),
    languages: "English, Gujarati, Hindi",
    description:
      "An illustrative multispecialty centre with outpatient consultations, an international patient desk and help arranging follow-up visits.",
    affiliation: "",
    qualification: "Outpatient clinics, diagnostics, accessible entrances",
    methods: "In person, Online",
    fee: "",
    availability: "By request",
    registration: "",
    address: "",
    contact: "",
    source: "",
    checked: "",
    expires: "",
  }
  samples.push(base)
  for (const [name, slug, qualification, methods] of doctors) {
    samples.push({
      ...base,
      id: base.id + "-" + slug,
      kind: "doctors",
      name: "Dr. " + name,
      services: [slug],
      affiliation: hospital,
      hospitalId: base.id,
      qualification,
      availability: methods ? "Weekdays" : "By request",
      methods: methods || base.methods,
      description:
        "This fictional profile shows how a specialist’s background, consultation options and hospital affiliation will appear in the directory.",
    })
  }
}
example("Vadodara", "Ambar Grove Hospital", [
  ["Niyati Shah", "dentistry", "BDS, MDS"],
  ["Rohan Vyas", "orthopaedics", "MBBS, MS"],
  ["Aditi Mehta", "ophthalmology", "MBBS, MS", "In person"],
  ["Sahil Desai", "health-checkups", "MBBS, MD"],
])
example("Ahmedabad", "Riverleaf Medical Centre", [
  ["Riya Patel", "cardiology", "MBBS, MD, DM"],
  ["Aarav Joshi", "dentistry", "BDS, MDS", "In person"],
  ["Tara Bhatt", "dermatology", "MBBS, MD"],
  ["Neil Soni", "general-surgery", "MBBS, MS"],
])
example("Surat", "Sunhaven Health Centre", [
  ["Ishani Dave", "orthopaedics", "MBBS, MS"],
  ["Arjun Patel", "ophthalmology", "MBBS, MS"],
  ["Tanvi Shah", "gynaecology", "MBBS, MD"],
  ["Kunal Modi", "general-medicine", "MBBS, MD"],
])
example("Rajkot", "Orchard Way Hospital", [
  ["Meera Trivedi", "neurology", "MBBS, MD, DM"],
  ["Amit Parikh", "oncology", "MBBS, MD, DM"],
  ["Vani Desai", "physiotherapy", "BPT, MPT"],
  ["Manav Rao", "cardiology", "MBBS, MD, DM"],
])
export default samples
