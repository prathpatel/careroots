import {
  Activity,
  Bone,
  Brain,
  Eye,
  Flower2,
  HeartPulse,
  Microscope,
  Stethoscope,
  ClipboardPlus,
  PersonStanding,
  Scissors,
  Venus,
} from "lucide-react"

const icons: Record<string, typeof Activity> = {
  ophthalmology: Eye,
  orthopaedics: Bone,
  cardiology: HeartPulse,
  "health-checkups": ClipboardPlus,
  dermatology: Flower2,
  neurology: Brain,
  oncology: Microscope,
  physiotherapy: PersonStanding,
  "general-medicine": Stethoscope,
  "general-surgery": Scissors,
  gynaecology: Venus,
}
export function SpecialtyIcon({ slug }: { slug: string }) {
  const Icon = icons[slug] || Activity
  return (
    <span className={"medIcon " + slug} aria-hidden>
      {slug === "dentistry" ? (
        <svg
          viewBox="0 0 32 32"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.85"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M16 5C12 4 9 1 5 5c-3 3-2 7 0 11 1 3 1 11 5 12 3 1 2-10 6-10s3 11 6 10c4-1 4-9 5-12 2-4 3-8 0-11-3-3-6-2-11 0Z" />
          <path d="M12 4q4 3 7 3m-9 1q-2 1-2 3" />
        </svg>
      ) : (
        <Icon strokeWidth={1.55} />
      )}
    </span>
  )
}
