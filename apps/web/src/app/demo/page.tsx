import { redirect } from "next/navigation";

/** The demo request form lives on the home page; older /demo links land there. */
export default function DemoRedirect() {
  redirect("/#book-demo");
}
