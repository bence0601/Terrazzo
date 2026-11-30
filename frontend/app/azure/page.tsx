import type { Metadata } from "next";
import { ServiceCatalog } from "@/components/catalog/ServiceCatalog";
import { TerrazzoNavbar } from "@/components/ui/TerrazzoNavbar";

export const metadata: Metadata = {
  title: "Azure services · Terrazzo",
};

export default function AzurePage() {
  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <TerrazzoNavbar provider="azure" />
      <ServiceCatalog />
    </div>
  );
}
