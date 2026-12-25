import Link from "next/link";
import Image from "next/image";
import { Github } from "lucide-react";

export function Footer() {
  return (
    <footer id="about" className="landing-footer">
      <div className="landing-container">
        <div className="landing-footer-main">
          <div className="landing-footer-brand">
            <Link href="/" className="landing-brand landing-brand-light">
              <Image src="/synapseos-logo.png" alt="SynapseOS — AI-Powered Workspace for Smarter Business" width={2876} height={1070} className="landing-footer-wordmark" />
            </Link>
            <p>One intelligent workspace for modern software teams.</p>
          </div>
          <div className="landing-footer-group"><b>Product</b><Link href="#features">Features</Link><Link href="#solutions">Solutions</Link><Link href="#agents">AI Agents</Link></div>
          <div className="landing-footer-group"><b>Resources</b><Link href="/dashboard">Documentation</Link><Link href="#contact">Contact</Link><Link href="#about">About</Link></div>
          <div className="landing-footer-group"><b>Legal</b><span>Privacy</span><span>Terms</span><a href="https://github.com/Mehedi-Hasan-Raju/Smart-Office-Enterprise-Automation" target="_blank" rel="noreferrer"><Github size={14} /> GitHub</a></div>
        </div>
        <div className="landing-footer-bottom">
          <span>© {new Date().getFullYear()} SynapseOS. All rights reserved.</span>
          <Link href="/login">Sign in to workspace</Link>
        </div>
      </div>
    </footer>
  );
}
