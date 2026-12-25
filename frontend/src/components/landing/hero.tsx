import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Bot,
  BriefcaseBusiness,
  CheckCircle2,
  LayoutDashboard,
  ListChecks,
  Search,
  Users,
} from "lucide-react";

export function Hero() {
  return (
    <section id="home" className="landing-hero">
      <div className="landing-hero-grid" aria-hidden="true" />
      <div className="landing-container landing-hero-inner">
        <div className="landing-hero-copy">
          <div className="landing-eyebrow"><span />Intelligent firm workspace</div>
          <h1>One Intelligent Workspace.<br /><span>Complete Business Control.</span></h1>
          <p>
            Manage your people, projects, tasks, finances and business operations with an intelligent AI-powered workspace designed for modern software teams.
          </p>
          <div className="landing-hero-actions">
            <Link href="/login" className="landing-button landing-button-primary">
              Get Started <ArrowRight size={17} />
            </Link>
            <Link href="#features" className="landing-button landing-button-secondary">
              Explore Features
            </Link>
          </div>
          <div className="landing-hero-proof">
            <span><CheckCircle2 size={15} /> Role-based access</span>
            <span><CheckCircle2 size={15} /> Human approval gates</span>
          </div>
        </div>

        <div className="landing-dashboard-wrap" aria-label="SynapseOS dashboard preview">
          <div className="landing-dashboard-glow" />
          <div className="landing-dashboard">
            <aside className="landing-preview-sidebar">
              <div className="landing-preview-brand"><Image src="/synapseos-symbol.png" alt="" width={72} height={80} /><b>SynapseOS</b></div>
              <div className="landing-preview-nav">
                <span className="active"><LayoutDashboard size={13} />Overview</span>
                <span><BriefcaseBusiness size={13} />Projects</span>
                <span><ListChecks size={13} />Tasks</span>
                <span><Users size={13} />People</span>
              </div>
            </aside>
            <div className="landing-preview-main">
              <div className="landing-preview-topbar">
                <div><small>WORKSPACE</small><b>Overview</b></div>
                <div className="landing-preview-search"><Search size={12} />Search workspace</div>
              </div>
              <div className="landing-preview-content">
                <div className="landing-preview-heading">
                  <div><small>WORKSPACE OVERVIEW</small><h3>Good morning</h3></div>
                  <button type="button" tabIndex={-1}>+ New project</button>
                </div>
                <div className="landing-preview-stats">
                  <div><span><BriefcaseBusiness size={13} /></span><small>Active projects</small><strong>—</strong></div>
                  <div><span><Users size={13} /></span><small>Team members</small><strong>—</strong></div>
                  <div><span><ListChecks size={13} /></span><small>Open tasks</small><strong>—</strong></div>
                </div>
                <div className="landing-preview-panels">
                  <div className="landing-preview-projects">
                    <div className="landing-preview-panel-title"><b>Projects</b><small>View all</small></div>
                    {["Website platform", "Mobile application", "Operations portal"].map((name, index) => (
                      <div className="landing-preview-project" key={name}>
                        <span className={`landing-project-icon landing-project-icon-${index}`}>{name[0]}</span>
                        <div><b>{name}</b><small>Project workspace</small></div>
                        <span className="landing-preview-status">Active</span>
                      </div>
                    ))}
                  </div>
                  <div className="landing-preview-agent">
                    <div className="landing-preview-panel-title"><b>AI assistant</b><span><Bot size={12} /></span></div>
                    <div className="landing-preview-agent-body">
                      <div className="landing-agent-avatar"><Bot size={14} /></div>
                      <p>Review authorized workspace data and prepare a clear summary.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
