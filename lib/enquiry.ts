import { z } from "zod"
import { getCountries, getCountryCallingCode, isPossiblePhoneNumber } from "libphonenumber-js/min"
import { channels, consentVersion, indiaDate, languages, timeSlots } from "./model"

const names = new Intl.DisplayNames(["en"], { type: "region" })
export const countries = getCountries()
  .map((code) => ({ code, name: names.of(code) || code, dial: "+" + getCountryCallingCode(code) }))
  .sort((a, b) => a.name.localeCompare(b.name, "en"))
export const formSchema = z
  .strictObject({
    requestId: z.uuid(),
    name: z
      .string()
      .trim()
      .min(2)
      .max(90)
      .regex(/^[\p{L}\p{M} .’'-]+$/u, "Enter your name using letters."),
    country: z.string().refine((v) => countries.some((c) => c.code === v), "Select your country."),
    email: z.email().max(180),
    dial: z.string().refine((v) => countries.some((c) => c.dial === v)),
    phone: z
      .string()
      .trim()
      .max(24)
      .regex(/^[\d() -]*$/),
    channel: z.enum(channels),
    time: z.enum(timeSlots),
    timezone: z
      .string()
      .max(80)
      .refine((v) => {
        try {
          new Intl.DateTimeFormat("en", { timeZone: v })
          return !!v
        } catch {
          return false
        }
      }),
    language: z.enum(languages),
    service: z.string().max(80),
    city: z.string().max(60),
    provider: z.string().max(90),
    arrival: z
      .union([z.literal(""), z.iso.date()])
      .refine((v) => !v || v >= indiaDate(), "Choose today or a future date."),
    consent: z.literal(true),
    consentVersion: z.literal(consentVersion),
    website: z.literal(""),
  })
  .refine((v) => (v.channel === "Email" && !v.phone) || isPossiblePhoneNumber(v.dial + v.phone), {
    path: ["phone"],
    message: "Enter a valid phone number for the dialling code.",
  })
export type Details = Omit<
  z.infer<typeof formSchema>,
  "requestId" | "website" | "consent" | "consentVersion"
> & { providerName: string }
