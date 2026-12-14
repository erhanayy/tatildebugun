import { redirect } from "next/navigation";

export default function HaritamRedirectPage() {
  redirect("/map-maker?mode=world&lang=tr");
}

