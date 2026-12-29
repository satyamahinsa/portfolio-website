import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Contact } from "@/components/sections/Contact";
import { Intro } from "@/components/stok-pintar/Intro";
import { Method } from "@/components/stok-pintar/Method";
import { StokPintar } from "@/components/stok-pintar/StokPintar";
import s from "@/components/stok-pintar/stok-pintar.module.css";

export const metadata: Metadata = {
  title: "StokPintar",
  description: "A sales and stock dashboard that turns a pharmacy's records into a daily buying list.",
};

export default function StokPintarPage() {
  return (
    <>
      <Navbar onHome={false} />
      {/* id="top" is the target of the footer's "Back to top" link. */}
      <main id="top" className={`${s.theme} bg-glow-top px-4 pt-32 pb-24 sm:px-6`}>
        <div className="mx-auto max-w-6xl">
          <Link href="/#projects" className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-fg">
            <ArrowLeft className="size-4" /> All projects
          </Link>
        </div>

        {/* The hero and the dashboard; the dashboard is wider than the text. */}
        <StokPintar />

        <div className="mx-auto max-w-6xl">
          <div className="mt-20">
            <Intro />
          </div>

          <section aria-labelledby="method" className="mt-24">
            <h2 id="method" className="mb-8 scroll-mt-28 text-3xl font-semibold tracking-tight sm:text-4xl">
              How it works and what is missing
            </h2>
            <Method />
          </section>
        </div>
      </main>
      <Contact />
    </>
  );
}
