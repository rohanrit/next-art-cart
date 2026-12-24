import Link from "next/link";
import Image from "next/image";
import { enquirySources } from "@/lib/enquiry-options";
import { EnquiryForm } from "./enquiry-form";
import { getStaffSession } from "@/lib/auth";
import { SiteFooter } from "@/components/site-footer";

export const instant = false;

type EnquiryPageProps = {
  searchParams: Promise<{ source?: string; ref?: string }>;
};

export default async function EnquiryPage({ searchParams }: EnquiryPageProps) {
  const params = await searchParams;
  const source = enquirySources.find((item) => item === params.source) ?? "website_form";
  const { isStaff } = await getStaffSession();

  return (
    <main className="mx-auto my-8.75 mb-20 w-[min(calc(100%-32px),780px)]">
      <header className="mx-auto flex max-w-290 items-center justify-between px-7 py-6.5" style={{ padding: "0 0 30px" }}>
        <Link className="inline-flex items-center gap-2.5 text-17 font-bold tracking-n3" href="/">
          <Image unoptimized className="block h-8.5 w-8.5 flex-shrink-0 bg-white object-cover" src="/api/branding/logo" alt="TheArtCart logo" width={34} height={34} />
          <span>TheArtCart</span>
        </Link>
        <Link className="font-bold text-brand" href={isStaff ? "/dashboard" : "/login"}>
          {isStaff ? "Dashboard" : "Team login"}
        </Link>
      </header>
      <section className="mb-5.5">
        <p className="mb-5 text-11 font-extrabold tracking-16 text-brand">LET’S MAKE SOMETHING SPECIAL</p>
        <h1>Tell us about your enquiry</h1>
        <p>Share your idea and delivery details. Our team will follow up with a tailored quotation.</p>
      </section>
      <EnquiryForm source={source} referralCode={params.ref ?? ""} />
      <SiteFooter />
    </main>
  );
}
