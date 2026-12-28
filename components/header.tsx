"use client"
import Link from "next/link"
import { ArrowRight, ChevronDown, Headset, Menu, X } from "lucide-react"
import { useState, useRef, useEffect } from "react"
import { usePathname } from "next/navigation"
import type { Specialty } from "@/lib/model"

export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="CareRoots home">
      <img src="/icon.svg" width="43" height="43" alt="" />
      <span>
        Care<b>Roots</b>
      </span>
    </Link>
  )
}
export default function Header({ services }: { services: Specialty[] }) {
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const root = useRef<HTMLElement>(null)
  const path = usePathname()
  function close() {
    setOpen(false)
    setMenu(false)
  }
  useEffect(() => {
    function away(e: Event) {
      if (!root.current?.contains(e.target as Node)) close()
    }
    document.addEventListener("pointerdown", away)
    document.addEventListener("focusin", away)
    return () => {
      document.removeEventListener("pointerdown", away)
      document.removeEventListener("focusin", away)
    }
  }, [])
  return (
    <header
      className="header"
      ref={root}
      onKeyDown={(e) => {
        if (e.key === "Escape") close()
      }}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) close()
      }}
    >
      <div className="wrap navrow">
        <Brand />
        <nav className={menu ? "mainNav expanded" : "mainNav"} aria-label="Main menu">
          <Link className={path.startsWith("/doctors") ? "current" : ""} href="/doctors">
            Find doctors
          </Link>
          <Link className={path.startsWith("/hospitals") ? "current" : ""} href="/hospitals">
            Find hospitals
          </Link>
          <div className="navSpecialties">
            <button aria-expanded={open} onClick={() => setOpen(!open)}>
              Specialties <ChevronDown size={15} />
            </button>
            {open && (
              <div className="specialMenu">
                {services.map((s) => (
                  <Link href={"/specialties/" + s.slug} key={s.slug}>
                    {s.name}
                  </Link>
                ))}
                <Link className="textLink" href="/specialties">
                  All specialties <ArrowRight size={16} />
                </Link>
              </div>
            )}
          </div>
          <Link href="/how-it-works">How it works</Link>
          <Link href="/pricing">Pricing</Link>
          <Link className="onlyMobile" href="/contact">
            Contact us
          </Link>
        </nav>
        <div className="navActions">
          <Link className="contactNav" href="/contact">
            <Headset size={19} />
            Contact us
          </Link>
          <Link className="btn small" href="/plan">
            Plan your visit <ArrowRight size={17} />
          </Link>
          <button
            aria-label={menu ? "Close menu" : "Open menu"}
            aria-expanded={menu}
            className="hamburger"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  )
}
