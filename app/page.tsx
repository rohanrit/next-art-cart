import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { io } from "next/cache";
import { ArrowRight } from "lucide-react";
import { getStaffSession } from "@/lib/auth";
import { SiteFooter } from "@/components/site-footer";

export const instant = false;

export default function Home() {
  return (
    <main className="min-h-screen bg-white">
      <header className="mx-auto flex max-w-290 items-center justify-between px-7 py-6.5">
        <Link className="inline-flex items-center gap-2.5 text-17 font-bold tracking-n3" href="/">
          <Image unoptimized className="block h-8.5 w-8.5 flex-shrink-0 bg-white object-cover" src="/api/branding/logo" alt="TheArtCart logo" width={34} height={34} />
          <span>TheArtCart</span>
        </Link>
        <Suspense fallback={<HomeAccountLink isStaff={false} />}>
          <AuthenticatedHomeAccountLink />
        </Suspense>
      </header>
      <section className="mx-auto mt-14 mb-20 max-w-230 px-7 pb-11.25 pt-7.5 text-center max-mobile:mt-7 max-mobile:mb-12.5">
        <p className="mb-5 text-11 font-extrabold tracking-16 text-brand">THEARTCART WORKFLOW</p>
        <h1 className="text-hero leading-1.03 tracking-n65 text-foreground max-w-195 mx-auto mb-6">
          Thoughtful designs, made for your moments.
        </h1>
        <p className="mx-auto mb-7.5 mt-6 max-w-147.5 text-17 leading-1.7 text-slate-600">
          Tell us what you have in mind. Our team will prepare a product
          quotation for you to review and approve online.
        </p>
        <Link className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-transparent bg-brand px-4.25 text-sm font-bold text-white shadow-brand transition duration-150 hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60" href="/enquiry">
          Start an enquiry <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
        </Link>
        <div className="mt-6 flex items-center justify-center gap-2.25 text-xs text-slate-600">
          <span className="h-1.75 w-1.75 rounded-full bg-emerald-500" />
          Every order is planned with a minimum 7 working-day delivery window.
        </div>
      </section>
      <section className="mx-auto grid max-w-262.5 grid-cols-3 gap-5.5 px-7 pb-22.5 max-mobile:grid-cols-1" aria-label="How it works">
        <article className="flex flex-col gap-1.5 border border-slate-200 rounded-10 p-3.75 max-mobile:pt-7.5 shadow-sm">
          <span className="text-xs font-extrabold tracking-widest text-brand">01</span>
          <h2 className="mb-2 text-17 tracking-n2">Share your idea</h2>
          <p className="mt-0 text-13 leading-1.65 text-slate-600">Send your requirements and delivery details through our enquiry form.</p>
        </article>
        <article className="flex flex-col gap-1.5 border border-slate-200 rounded-10 p-3.75 max-mobile:pt-7.5 shadow-sm">
          <span className="text-xs font-extrabold tracking-widest text-brand">02</span>
          <h2 className="mb-2 text-17 tracking-n2">Review your quote</h2>
          <p className="mt-0 text-13 leading-1.65 text-slate-600">We’ll prepare a quotation with products, pricing, and a delivery date.</p>
        </article>
        <article className="flex flex-col gap-1.5 border border-slate-200 rounded-10 p-3.75 max-mobile:pt-7.5 shadow-sm">
          <span className="text-xs font-extrabold tracking-widest text-brand">03</span>
          <h2 className="mb-2 text-17 tracking-n2">Approve online</h2>
          <p className="mt-0 text-13 leading-1.65 text-slate-600">Approve the quotation securely and we’ll create your order.</p>
        </article>
      </section>
      <SiteFooter />
    </main>
  );
}

function HomeAccountLink({ isStaff }: { isStaff: boolean }) {
  return (
    <Link className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-line bg-white px-4.25 text-sm font-bold text-slate-700 transition duration-150 hover:bg-slate-75" href={isStaff ? "/dashboard" : "/login"}>
      {isStaff ? "Dashboard" : "Team login"}
    </Link>
  );
}

async function AuthenticatedHomeAccountLink() {
  await io();
  const { isStaff } = await getStaffSession();
  return <HomeAccountLink isStaff={isStaff} />;
}