import Link from "next/link"
import { ArrowRight, SlidersHorizontal } from "lucide-react"
import { type Kind, type Query, matches, param, planPath, languages } from "@/lib/model"
import { directory } from "@/lib/db"
import { Finder } from "./search"
import { ProviderCard } from "./sections"

export async function Directory({ kind, filters }: { kind: Kind; filters: Query }) {
  const { providers, locations, services } = await directory()
  const isDoc = kind === "doctors"
  const [q, city, service, language, mode, hospital, qualification, verified, availability] = [
    "q",
    "city",
    "service",
    "language",
    "mode",
    "hospital",
    "qualification",
    "verified",
    "availability",
  ].map((k) => param(filters[k]))
  const all = providers.filter((p) => p.kind === kind)
  const results = all.filter(
    (p) =>
      (!city || p.city === city) &&
      (!service || p.services.includes(service)) &&
      (!language || p.languages.includes(language)) &&
      (!mode || p.methods.includes(mode)) &&
      (!availability || p.availability === availability) &&
      (!verified || !p.sample) &&
      (!isDoc ||
        ((!hospital || p.affiliation === hospital) &&
          (!qualification || p.qualification === qualification))) &&
      matches(p, q),
  )
  const select = (field: string, name: string, options: string[], value: string) => (
    <select name={field} aria-label={name} defaultValue={value}>
      <option value="">{name}</option>
      {options.map((s) => (
        <option key={s}>{s}</option>
      ))}
    </select>
  )
  return (
    <>
      <div className="tint">
        <section className="wrap pageHead">
          <div className="eyebrow">
            <span />
            Gujarat, India
          </div>
          <h1>Find {kind}</h1>
          <Finder
            initial={kind}
            key={kind + city + q}
            locations={locations}
            services={services}
            q={q}
            city={city}
          />
        </section>
      </div>
      <section className="wrap block directory">
        <form className="panel filters fields" action={"/" + kind} key={JSON.stringify(filters)}>
          <h3>
            <SlidersHorizontal size={19} />
            Filters
          </h3>
          <input name="q" type="hidden" value={q} />
          <input name="city" type="hidden" value={city} />
          <select aria-label="Specialty" name="service" defaultValue={service}>
            <option value="">All specialties</option>
            {services.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
          {select("language", "Languages", languages, language)}
          {select("mode", "Consultation type", ["Online", "In person"], mode)}
          {select(
            "availability",
            "Availability",
            [...new Set(all.map((p) => p.availability).filter(Boolean))],
            availability,
          )}
          {isDoc &&
            select(
              "hospital",
              "Hospital",
              [...new Set(all.map((p) => p.affiliation).filter(Boolean))],
              hospital,
            )}
          {isDoc &&
            select(
              "qualification",
              "Qualifications",
              [...new Set(all.map((p) => p.qualification).filter(Boolean))],
              qualification,
            )}
          <label className="check">
            <input type="checkbox" name="verified" defaultChecked={!!verified} />
            Verified only
          </label>
          <button className="btn small">Apply filters</button>
          <Link className="textLink" href={"/" + kind}>
            Clear all
          </Link>
        </form>
        <div>
          <div className="sectionHead">
            <h2>
              {results.length} {results.length === 1 ? kind.slice(0, -1) : kind}
              {city ? " in " + city : ""}
              {q ? " for “" + q + "”" : ""}
            </h2>
          </div>
          {results.some((p) => p.sample) && (
            <p className="notice">
              Example profiles are fictional and unavailable for real appointments.
            </p>
          )}
          {results.length ? (
            <div className="results">
              {results.map((p) => (
                <ProviderCard key={p.id} item={p} />
              ))}
            </div>
          ) : (
            <div className="panel">
              <h3>No matching {kind}</h3>
              <p>Try another city or remove a filter. You can also ask a coordinator for help.</p>
              <Link className="textLink" href={planPath(service, city)}>
                Plan your visit <ArrowRight size={17} />
              </Link>
            </div>
          )}
        </div>
      </section>
    </>
  )
}
