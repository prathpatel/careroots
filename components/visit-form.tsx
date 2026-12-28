"use client"
import Link from "next/link"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { ArrowRight, CircleCheck } from "lucide-react"
import { formSchema } from "@/lib/enquiry"
import {
  consentText,
  consentVersion,
  channels,
  languages,
  timeSlots,
  type Specialty,
  type Provider,
} from "@/lib/model"

type Props = {
  countries: { code: string; name: string; dial: string }[]
  locations: string[]
  services: Specialty[]
  city: string
  service: string
  provider?: Provider
  today: string
  preview: boolean
}
export default function VisitForm({
  countries,
  locations,
  services,
  city,
  service,
  provider,
  today,
  preview,
}: Props) {
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  const [dial, setDial] = useState("+91")
  const [channel, setChannel] = useState("Email")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [reference, setReference] = useState("")
  const id = useRef("")
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    const form = e.currentTarget
    const data = Object.fromEntries(new FormData(form))
    id.current ||= crypto.randomUUID()
    const checked = formSchema.safeParse({
      ...data,
      requestId: id.current,
      consent: data.consent === "on",
      consentVersion,
      provider: provider?.id || "",
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    })
    if (!checked.success) {
      const issue = checked.error.issues[0]
      const field = String(issue.path[0])
      form.querySelector<HTMLElement>('[name="' + field + '"]')?.focus()
      return setError(
        ["phone", "arrival", "country"].includes(field)
          ? issue.message
          : "Please check your " + field + ".",
      )
    }
    setBusy(true)
    setError("")
    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(checked.data),
      })
      const result = await response.json()
      if (!response.ok) return setError(result.error || "Could not submit your enquiry. Please retry.")
      setReference(result.reference)
      window.scrollTo({ top: 0 })
    } catch {
      setError("Could not confirm receipt. Check your connection and try again.")
    } finally {
      setBusy(false)
    }
  }
  if (reference)
    return (
      <div className="panel prose success" role="status">
        <CircleCheck size={46} />
        <h2>Enquiry received</h2>
        <p>Keep this reference for your records.</p>
        <strong>{reference}</strong>
        <p>
          {preview
            ? "Saved to the local preview. No email was sent and no appointment was made."
            : "Your request is in the coordination queue. We’ll use your preferred contact method to follow up."}
        </p>
        <Link className="textLink" href="/">
          Back to home <ArrowRight size={17} />
        </Link>
      </div>
    )
  return (
    <form method="post" className="panel fields formGrid" onSubmit={submit}>
      {preview && (
        <p className="notice wide">
          Local preview. Use fictional details only. Test enquiries are stored locally.
        </p>
      )}
      {provider && (
        <p className="wide">
          <strong>{provider.name}</strong> · {provider.city} {provider.sample ? "(example)" : ""}
        </p>
      )}
      <h3 className="wide">Your details</h3>
      <label>
        Full name
        <input name="name" autoComplete="name" required minLength={2} maxLength={90} />
      </label>
      <label>
        Country of residence
        <select
          name="country"
          disabled={!ready}
          defaultValue=""
          autoComplete="country"
          required
          onChange={(e) => setDial(countries.find((c) => c.code === e.target.value)?.dial || "+91")}
        >
          <option value="" disabled>
            Select country
          </option>
          {countries.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Email address
        <input required type="email" autoComplete="email" name="email" maxLength={180} />
      </label>
      <div className="phone">
        Phone {channel === "Email" ? "(optional)" : ""}
        <div>
          <select
            aria-label="Dialling code"
            name="dial"
            value={dial}
            onChange={(e) => setDial(e.target.value)}
          >
            {Array.from(new Set(countries.map((c) => c.dial)))
              .sort((a, b) => Number(a) - Number(b))
              .map((d) => (
                <option key={d}>{d}</option>
              ))}
          </select>
          <input
            type="tel"
            autoComplete="tel-national"
            name="phone"
            aria-label="Phone number"
            required={channel === "Phone"}
            maxLength={24}
          />
        </div>
      </div>
      <h3 className="wide">Visit preferences</h3>
      <label>
        Healthcare service
        <select name="service" defaultValue={service} required={!!provider}>
          {!provider && <option value="">Help me choose</option>}
          {services
            .filter((s) => !provider || provider.services.includes(s.slug))
            .map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
        </select>
      </label>
      <label>
        Preferred city
        <select name="city" defaultValue={city}>
          {!provider && <option value="">Any city in Gujarat</option>}
          {locations
            .filter((c) => !provider || provider.city === c)
            .map((c) => (
              <option key={c}>{c}</option>
            ))}
        </select>
      </label>
      <label>
        Expected arrival (optional)
        <input type="date" name="arrival" min={today} />
      </label>
      <label>
        Preferred language
        <select name="language">
          {languages.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </label>
      <label>
        Contact me by
        <select name="channel" value={channel} onChange={(e) => setChannel(e.target.value)}>
          {channels.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        Best time (your local time)
        <select name="time" defaultValue="Any time">
          {timeSlots.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <input tabIndex={-1} className="trap" aria-hidden name="website" autoComplete="off" />
      <label className="check wide">
        <input type="checkbox" name="consent" required />
        <span>
          {consentText}{" "}
          <Link href="/privacy" target="_blank">
            Privacy notice
          </Link>
        </span>
      </label>
      {error && (
        <p className="error wide" role="alert">
          {error}
        </p>
      )}
      <button className="btn wide" type="submit" disabled={!ready || busy}>
        {busy ? "Submitting…" : "Submit enquiry"} <ArrowRight size={18} />
      </button>
    </form>
  )
}
