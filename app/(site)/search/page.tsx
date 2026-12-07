import type { Metadata } from "next";
import PageHeader from "@/components/layout/PageHeader";
import SearchPageClient from "./SearchPageClient";

export const metadata: Metadata = {
  title: "Search",
  description: "Search every lesson on Course Rundown.",
};

export default function SearchPage() {
  return (
    <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-10 sm:px-6">
      <PageHeader title="Search lessons">Find any lesson by title, topic or a word from its content.</PageHeader>
      <SearchPageClient />
    </main>
  );
}
