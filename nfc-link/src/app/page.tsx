import { AdminDashboard } from "@/components/AdminDashboard";
import { HeroLogin } from "@/components/HeroLogin";
import { isAuthenticated, isLocalSampleAuth, localSamplePasswordHint } from "@/lib/auth";
import { listTags } from "@/lib/tags";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const sampleMode = await isLocalSampleAuth();
  const samplePasswordHint = await localSamplePasswordHint();
  const authed = await isAuthenticated();

  if (!authed) {
    return <HeroLogin samplePasswordHint={samplePasswordHint} />;
  }

  const tags = await listTags();
  return <AdminDashboard initialTags={tags} sampleMode={sampleMode} />;
}
