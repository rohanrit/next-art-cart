import Link from "next/link";
import { enquirySources } from "@/lib/enquiry-options";
import { EnquiryForm } from "./enquiry-form";
import { getStaffSession } from "@/lib/auth";

export const instant = false;

type EnquiryPageProps = {
  searchParams: Promise<{ source?: string; ref?: string }>;
};

export default async function EnquiryPage({ searchParams }: EnquiryPageProps) {
  const params = await searchParams;
  const source = enquirySources.find((item) => item === params.source) ?? "website_form";
  const { isStaff } = await getStaffSession();

  return (
    <main className="page-public-form">
      <header className="public-header" style={{ padding: "0 0 30px" }}>
        <Link className="brand" href="/">
          <img className="brand-mark" src="/theartcart-logo.png" alt="TheArtCart logo" width={34} height={34} />
          <span>TheArtCart</span>
        </Link>
        <Link className="link-brand" href={isStaff ? "/dashboard" : "/login"}>
          {isStaff ? "Dashboard" : "Team login"}
        </Link>
      </header>
      <section className="public-form-header">
        <p className="eyebrow">LET’S MAKE SOMETHING SPECIAL</p>
        <h1>Tell us about your enquiry</h1>
        <p>Share your idea and delivery details. Our team will follow up with a tailored quotation.</p>
      </section>
      <EnquiryForm source={source} referralCode={params.ref ?? ""} />
    </main>
  );
}
