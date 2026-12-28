import { redirect } from "next/navigation";

/** Pricing lives on the home page; /pricing links land on that section. */
export default function PricingRedirect() {
  redirect("/#pricing");
}
