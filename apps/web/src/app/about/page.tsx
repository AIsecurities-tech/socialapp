import { redirect } from "next/navigation";

/** The About section lives on the home page; older /about links land there. */
export default function AboutRedirect() {
  redirect("/#about");
}
