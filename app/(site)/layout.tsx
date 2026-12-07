import AppRail from "@/components/layout/AppRail";
import SiteHeader from "@/components/layout/SiteHeader";
import SiteFooter from "@/components/layout/SiteFooter";
import Tracker from "@/components/Tracker";
import { getCourses } from "@/lib/content/manifest";

// Every public page shares this shell: an icon rail on desktop, the header and footer.
// Each page renders its own <main id="main-content"> so the skip link lands on the right place.
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const courses = getCourses().map(({ slug, title, icon }) => ({ slug, title, icon }));
  return (
    <div className="flex min-h-screen flex-1 flex-col pl-[var(--rail-width)]">
      <Tracker />
      <AppRail courses={courses} />
      <SiteHeader />
      <div className="flex flex-1 flex-col">{children}</div>
      <SiteFooter />
    </div>
  );
}
