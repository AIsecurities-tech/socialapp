import { redirect } from "next/navigation";

/** The contact form lives on the home page; older /contact links land there. */
export default function ContactRedirect() {
  redirect("/#contact");
}
