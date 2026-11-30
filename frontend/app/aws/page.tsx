import type { Metadata } from "next";
import { TerrazzoNavbar } from "@/components/ui/TerrazzoNavbar";

export const metadata: Metadata = {
  title: "AWS · Terrazzo",
};

export default function AwsPage() {
  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <TerrazzoNavbar provider="aws" />
      <main className="flex flex-1 items-center justify-center px-4 py-16">
        <h1 className="font-display text-5xl font-normal tracking-tight text-[#f3ecdf] sm:text-7xl">
          Coming soon...
        </h1>
      </main>
    </div>
  );
}
