"use client"
import { ArrowRight, Building2, ChevronDown, MapPin, Search, Stethoscope } from "lucide-react"
import { useState } from "react"
import type { Kind, Specialty } from "@/lib/model"

type Props = { locations: string[]; services: Specialty[]; initial?: Kind; city?: string; q?: string }
export function Finder({ locations, services, initial = "doctors", city = "", q = "" }: Props) {
  const [kind, setKind] = useState<Kind>(initial)
  const [term, setTerm] = useState(q)
  const [focused, setFocused] = useState(false)
  const doctors = kind === "doctors"
  const suggestions = services
    .filter((s) => (s.name + " " + s.aliases).toLowerCase().includes(term.toLowerCase().trim()))
    .slice(0, 5)
  return (
    <form action={"/" + kind} className="finder" role="search">
      <label className="finderKind">
        {doctors ? <Stethoscope /> : <Building2 />}
        <select value={kind} onChange={(e) => setKind(e.target.value as Kind)} aria-label="Search for">
          <option value="doctors">Doctors</option>
          <option value="hospitals">Hospitals</option>
        </select>
        <ChevronDown />
      </label>
      <div
        className="finderTerm"
        onFocus={() => setFocused(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false)
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") setFocused(false)
        }}
      >
        <Search size={21} />
        <input
          aria-label="Name or specialty"
          placeholder={
            doctors ? "Search by doctor name or specialty" : "Search by hospital name or specialty"
          }
          name="q"
          autoComplete="off"
          maxLength={90}
          value={term}
          onChange={(e) => {
            setTerm(e.target.value)
            setFocused(true)
          }}
        />
        {focused && term.trim() && suggestions.length > 0 && (
          <div className="suggestions">
            {suggestions.map((s) => (
              <button
                key={s.slug}
                type="button"
                onClick={() => {
                  setTerm(s.name)
                  setFocused(false)
                }}
              >
                {s.name}
              </button>
            ))}
          </div>
        )}
      </div>
      <label className="finderCity">
        <MapPin />
        <select name="city" aria-label="City" defaultValue={city}>
          <option value="">All cities in Gujarat</option>
          {locations.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <ChevronDown />
      </label>
      <button className="btn searchBtn" type="submit">
        Search <ArrowRight size={19} />
      </button>
    </form>
  )
}
