import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Contact } from "@/components/sections/Contact";
import { Checker } from "@/components/online-gambling-poster-classification/Checker";
import { Hero } from "@/components/online-gambling-poster-classification/Hero";
import { Intro } from "@/components/online-gambling-poster-classification/Intro";
import { Method } from "@/components/online-gambling-poster-classification/Method";

export const metadata: Metadata = {
  title: "Online Gambling Poster Classification",
  description:
    "Check whether a poster promotes online gambling. The text is read and judged in your browser.",
};

export default function OnlineGamblingPosterClassificationPage() {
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
            <Checker />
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
