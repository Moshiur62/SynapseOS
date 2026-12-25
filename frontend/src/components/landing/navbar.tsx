"use client";

import Link from "next/link";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";

const links = [
  ["Home", "#home"],
  ["Features", "#features"],
  ["Solutions", "#solutions"],
  ["AI Agents", "#agents"],
  ["How It Works", "#how-it-works"],
  ["About", "#about"],
  ["Contact", "#contact"],
] as const;

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 12);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

  return (
    <header className={`landing-nav ${scrolled ? "landing-nav-scrolled" : ""}`}>
      <div className="landing-container">
        <nav className="landing-nav-inner" aria-label="Primary navigation">
          <Link href="/" className="landing-brand" aria-label="SynapseOS home">
            <Image src="/synapseos-logo.png" alt="SynapseOS — AI-Powered Workspace for Smarter Business" width={2876} height={1070} priority className="landing-wordmark" />
          </Link>

          <div className="landing-nav-links">
            {links.map(([label, href]) => (
              <Link key={href} href={href} className="landing-nav-link">{label}</Link>
            ))}
          </div>

          <div className="landing-nav-actions">
            <Link href="/login" className="landing-sign-in">Sign In</Link>
            <Link href="/login" className="landing-button landing-button-small">Get Started</Link>
          </div>

          <button
            type="button"
            className="landing-menu-button"
            aria-expanded={open}
            aria-controls="landing-mobile-menu"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={21} /> : <Menu size={21} />}
          </button>
        </nav>
      </div>

      {open && (
        <div id="landing-mobile-menu" className="landing-mobile-menu">
          <div className="landing-container landing-mobile-menu-inner">
            {links.map(([label, href]) => (
              <Link key={href} href={href} onClick={() => setOpen(false)}>{label}</Link>
            ))}
            <div className="landing-mobile-actions">
              <Link href="/login" onClick={() => setOpen(false)} className="landing-button landing-button-secondary">Sign In</Link>
              <Link href="/login" onClick={() => setOpen(false)} className="landing-button">Get Started</Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
