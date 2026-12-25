import { Bot, LockKeyhole, Sparkles } from "lucide-react";

const agents = [
  ["Executive Intelligence Agent", "Summarizes authorized company performance and operational risk.", "Executive & admin"],
  ["Admin & Security Agent", "Reviews authorized audit activity and access configuration.", "Administrator"],
  ["HR Workforce Agent", "Analyzes authorized workforce skills and resource requests.", "HR & management"],
  ["Project Planning Agent", "Creates drafts for milestones, estimates and delivery risks.", "Project leaders"],
  ["Task Management Agent", "Breaks scope into ordered tasks aligned to milestones.", "Project leaders"],
  ["Team Coordination Agent", "Identifies workload and delivery risks from task records.", "Team leaders"],
  ["Developer Assistant Agent", "Clarifies authorized tasks and potential technical blockers.", "Developers"],
  ["QA Quality Agent", "Suggests test coverage and evidence-based quality risks.", "QA teams"],
  ["Financial Intelligence Agent", "Analyzes authorized budgets and finance summaries.", "Finance leaders"],
  ["Analytics Intelligence Agent", "Summarizes authorized delivery data and operational trends.", "Management"],
] as const;

export function AiAgents() {
  return (
    <section id="agents" className="landing-section landing-agents-section">
      <div className="landing-container">
        <div className="landing-agents-heading">
          <div>
            <p className="landing-kicker"><Sparkles size={14} /> Role-aware intelligence</p>
            <h2>Specialized AI agents for every role</h2>
          </div>
          <div className="landing-agent-note">
            <LockKeyhole size={16} />
            <span><b>Human approval required</b><small>for supported write workflows</small></span>
          </div>
        </div>
        <div className="landing-agent-grid">
          {agents.map(([title, description, audience], index) => (
            <article className="landing-agent-card" key={title}>
              <div className="landing-agent-card-top">
                <span className="landing-agent-icon"><Bot size={18} /></span>
                <span className="landing-agent-status"><i />Role-based</span>
              </div>
              <h3>{title}</h3>
              <p>{description}</p>
              <div className="landing-agent-audience">
                <span>Audience</span>
                <b>{audience}</b>
              </div>
              {index === 3 || index === 8 ? <span className="landing-agent-plan">Approval-aware</span> : null}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
