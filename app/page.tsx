import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { LandingView } from "@/components/landing/landing-view";
import { getPublicDestinationsIndex, type PublicDestinationCard } from "@/lib/seo/destinations";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "AllTripX | Dünya Gezi Haritası, Şehir Rehberleri & Gezgin Ligi",
  description:
    "Üyeliksiz şehir ve müze rehberlerini keşfet, interaktif dünya haritanda pinle, canlı check-in ile +100 puan kazan ve Gezgin Ligi'nde arkadaşlarınla yarış.",
};

export default async function HomePage() {
  const session = await auth();

  if (session?.user) {
    redirect("/dashboard");
  }

  let cities: PublicDestinationCard[] = [];
  try {
    cities = await getPublicDestinationsIndex();
  } catch {
    cities = [];
  }

  return <LandingView cities={cities} />;
}
