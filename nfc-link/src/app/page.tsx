import { AdminDashboard } from "@/components/AdminDashboard";
import { HeroLogin } from "@/components/HeroLogin";
import { isAuthenticated, isLocalSampleAuth } from "@/lib/auth";
import { listTags } from "@/lib/tags";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const sampleMode = isLocalSampleAuth();
  const authed = await isAuthenticated();

  if (!authed) {
    return <HeroLogin sampleMode={sampleMode} />;
  }

  const tags = await listTags();
  return <AdminDashboard initialTags={tags} sampleMode={sampleMode} />;
}
