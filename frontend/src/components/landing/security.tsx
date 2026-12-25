import { KeyRound, ScanLine, ShieldCheck, UserCheck } from "lucide-react";

const items = [
  { title: "Authentication", description: "Protected sign-in and account sessions.", icon: KeyRound },
  { title: "Role-based access", description: "Permissions control module and action visibility.", icon: UserCheck },
  { title: "Audit logging", description: "Review important system activities and events.", icon: ScanLine },
  { title: "Human approval gates", description: "Sensitive AI workflows require appropriate review.", icon: ShieldCheck },
] as const;

export function Security() {
  return (
    <section id="solutions" className="landing-section landing-security-section">
      <div className="landing-container">
        <div className="landing-security-layout">
          <div className="landing-security-copy">
            <p className="landing-kicker landing-kicker-light">Security by design</p>
            <h2>Control is built into every workflow</h2>
            <p>SynapseOS combines role-aware access with permission checks and auditable approval steps.</p>
          </div>
          <div className="landing-security-grid">
            {items.map(({ title, description, icon: Icon }) => (
              <article key={title}>
                <span><Icon size={20} /></span>
                <div><h3>{title}</h3><p>{description}</p></div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
