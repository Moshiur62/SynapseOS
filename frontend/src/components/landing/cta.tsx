import Link from "next/link";
import { ArrowRight, Mail } from "lucide-react";

export function Cta() {
  return (
    <section id="contact" className="landing-section landing-cta-section">
      <div className="landing-container">
        <div className="landing-cta">
          <div>
            <p>Start with a focused workspace</p>
            <h2>Ready to transform the way your team works?</h2>
          </div>
          <div className="landing-cta-actions">
            <Link href="/login" className="landing-button landing-button-white">Get Started <ArrowRight size={17} /></Link>
            <a href="mailto:hello@synapseos.local" className="landing-button landing-button-ghost"><Mail size={16} /> Contact Us</a>
          </div>
        </div>
      </div>
    </section>
  );
}
