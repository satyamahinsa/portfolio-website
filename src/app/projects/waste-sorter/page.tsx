import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Contact } from "@/components/sections/Contact";
import { Hero } from "@/components/waste-sorter/Hero";
import { Intro } from "@/components/waste-sorter/Intro";
import { Method } from "@/components/waste-sorter/Method";
import { Sorter } from "@/components/waste-sorter/Sorter";

export const metadata: Metadata = {
  title: "Waste Sorter",
  description: "Let a model sort photos of waste into ten categories, or pick a bin and throw one in yourself.",
};

export default function WasteSorterPage() {
  return (
    <>
      <Navbar onHome={false} />
      {/* id="top" is the target of the footer's "Back to top" link. */}
      <main id="top" className="bg-glow-top px-4 pt-32 pb-24 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <Link href="/#projects" className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-fg">
            <ArrowLeft className="size-4" /> All projects
          </Link>

          <Hero />

          <div className="mt-16">
            <Sorter />
          </div>

          <div className="mt-20">
            <Intro />
          </div>

          <section aria-labelledby="method" className="mt-24">
            <h2 id="method" className="mb-8 scroll-mt-28 text-3xl font-semibold tracking-tight sm:text-4xl">
              How it works and where it fails
            </h2>
            <Method />
          </section>
        </div>
      </main>
      <Contact />
    </>
  );
}
