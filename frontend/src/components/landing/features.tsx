import {
  Archive,
  CheckCircle2,
  ClipboardCheck,
  CircleDollarSign,
  FolderKanban,
  ListChecks,
  ShieldCheck,
  Users,
  Workflow,
  Bell,
} from "lucide-react";

const features = [
  { title: "Project Management", description: "Plan projects, organize milestones and track delivery progress.", icon: FolderKanban },
  { title: "Task Management", description: "Assign work, set priorities and monitor task progress.", icon: ListChecks },
  { title: "People & HR", description: "Manage employee information and supported HR workflows.", icon: Users },
  { title: "Finance Management", description: "Organize budgets, expenses, invoices and finance workflows.", icon: CircleDollarSign },
  { title: "Quality Assurance", description: "Manage test cases, test runs and issue tracking where implemented.", icon: ClipboardCheck },
  { title: "Workflow Automation", description: "Coordinate repeatable processes and workflow steps.", icon: Workflow },
  { title: "Approval Management", description: "Route selected actions through appropriate approval steps.", icon: ShieldCheck },
  { title: "Document Management", description: "Organize and access workspace documents.", icon: Archive },
  { title: "Activity & Audit Logs", description: "Review important activities and system events.", icon: CheckCircle2 },
  { title: "Notification Center", description: "Keep users informed about relevant updates.", icon: Bell },
];

export function Features() {
  return (
    <section id="features" className="landing-section">
      <div className="landing-container">
        <div className="landing-section-heading">
          <div>
            <p className="landing-kicker">One connected platform</p>
            <h2>Everything needed to run operations</h2>
          </div>
          <p>Bring core teams, delivery work and business decisions into one role-aware workspace.</p>
        </div>
        <div className="landing-feature-grid">
          {features.map(({ title, description, icon: Icon }) => (
            <article className="landing-feature-card" key={title}>
              <div className="landing-feature-icon"><Icon size={20} strokeWidth={1.8} /></div>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
