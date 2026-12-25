const steps = [
  ["01", "Create workspace", "Set up your company, roles and departments."],
  ["02", "Manage teams", "Organize people, assignments and delivery capacity."],
  ["03", "Manage operations", "Run projects, tasks, finance, QA and approvals."],
  ["04", "Use AI intelligence", "Get role-authorized summaries and workflow support."],
] as const;

export function HowItWorks() {
  return (
    <section id="how-it-works" className="landing-section landing-how-section">
      <div className="landing-container">
        <div className="landing-section-heading landing-section-heading-centered">
          <div>
            <p className="landing-kicker">A clear operating flow</p>
            <h2>From setup to intelligence</h2>
          </div>
        </div>
        <div className="landing-steps">
          {steps.map(([number, title, description]) => (
            <article className="landing-step" key={number}>
              <span className="landing-step-number">{number}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
