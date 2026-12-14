import { ResearchProviders } from "../../components/providers";
import { ResearchShell } from "../../components/research-shell";
import "./research.css";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ResearchProviders>
      <ResearchShell>{children}</ResearchShell>
    </ResearchProviders>
  );
}
