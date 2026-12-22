import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Contact } from "@/components/sections/Contact";
import { Estimator } from "@/components/food-calorie-estimator/Estimator";
import { Hero } from "@/components/food-calorie-estimator/Hero";
import { Intro } from "@/components/food-calorie-estimator/Intro";
import { Method } from "@/components/food-calorie-estimator/Method";

export const metadata: Metadata = {
  title: "Food Calorie Estimator",
  description:
    "Upload a photo of a dish to get its name, a typical portion, and a calorie range you can correct.",
};

export default function FoodCalorieEstimatorPage() {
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
            <Estimator />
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
