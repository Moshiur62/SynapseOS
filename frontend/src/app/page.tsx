import { Navbar } from "@/components/landing/navbar";
import { Hero } from "@/components/landing/hero";
import { Stats } from "@/components/landing/stats";
import { Features } from "@/components/landing/features";
import { AiAgents } from "@/components/landing/ai-agents";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Security } from "@/components/landing/security";
import { Cta } from "@/components/landing/cta";
import { Footer } from "@/components/landing/footer";

export default function Home() {
  return (
    <main className="landing-page">
      <Navbar />
      <Hero />
      <Stats />
      <Features />
      <AiAgents />
      <HowItWorks />
      <Security />
      <Cta />
      <Footer />
    </main>
  );
}
