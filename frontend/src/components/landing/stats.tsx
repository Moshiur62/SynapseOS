import { Boxes, Bot, Layers3 } from "lucide-react";

const stats = [
  { value: "10", label: "Role-focused AI agents", icon: Bot },
  { value: "10+", label: "Core workspace modules", icon: Layers3 },
  { value: "1", label: "Connected operations platform", icon: Boxes },
];

export function Stats() {
  return (
    <section className="landing-stats" aria-label="Platform facts">
      <div className="landing-container">
        <div className="landing-stats-grid">
          {stats.map(({ value, label, icon: Icon }) => (
            <article className="landing-stat" key={label}>
              <span className="landing-stat-icon"><Icon size={18} /></span>
              <strong>{value}</strong>
              <p>{label}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
