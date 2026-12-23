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
      <header className="mx-auto flex max-w-[1160px] items-center justify-between px-7 py-[26px]">
        <Link className="inline-flex items-center gap-[10px] text-[17px] font-bold tracking-[-0.03em]" href="/">
          <Image unoptimized className="block h-[34px] w-[34px] flex-shrink-0 bg-white object-cover" src="/api/branding/logo" alt="TheArtCart logo" width={34} height={34} />
          <span>TheArtCart</span>
        </Link>
        <Suspense fallback={<HomeAccountLink isStaff={false} />}>
          <AuthenticatedHomeAccountLink />
        </Suspense>
      </header>
      <section className="mx-auto mt-14 mb-20 max-w-[920px] px-7 pb-[45px] pt-[30px] text-center max-[680px]:mt-7 max-[680px]:mb-[50px]">
        <p className="mb-5 text-[11px] font-extrabold tracking-[0.16em] text-brand">THEARTCART WORKFLOW</p>
        <h1 className="text-[clamp(42px,7vw,72px)] leading-[1.03] tracking-[-.065em] text-[foreground] max-w-[780px] mx-auto mb-6">
          Thoughtful designs, made for your moments.
        </h1>
        <p className="mx-auto mb-[30px] mt-6 max-w-[590px] text-[17px] leading-[1.7] text-[#475467]">
          Tell us what you have in mind. Our team will prepare a product
          quotation for you to review and approve online.
        </p>
        <Link className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60" href="/enquiry">
          Start an enquiry <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
        </Link>
        <div className="mt-6 flex items-center justify-center gap-[9px] text-[12px] text-[#475467]">
          <span className="h-[7px] w-[7px] rounded-full bg-[#21a67a]" />
          Every order is planned with a minimum 7 working-day delivery window.
        </div>
      </section>
      <section className="mx-auto grid max-w-[1050px] grid-cols-3 gap-[22px] px-7 pb-[90px] max-[680px]:grid-cols-1" aria-label="How it works">
        <article className="flex flex-col gap-[6px] border-[1px] border-[#eaecf0] rounded-[10px] p-[15px] max-[680px]:pt-[30px] shadow-[0_8px_25px_#18223008]">
          <span className="text-[12px] font-extrabold tracking-[0.1em] text-brand">01</span>
          <h2 className="mb-2 text-[17px] tracking-[-.02em]">Share your idea</h2>
          <p className="mt-0 text-[13px] leading-[1.65] text-[#475467]">Send your requirements and delivery details through our enquiry form.</p>
        </article>
        <article className="flex flex-col gap-[6px] border-[1px] border-[#eaecf0] rounded-[10px] p-[15px] max-[680px]:pt-[30px] shadow-[0_8px_25px_#18223008]">
          <span className="text-[12px] font-extrabold tracking-[0.1em] text-brand">02</span>
          <h2 className="mb-2 text-[17px] tracking-[-.02em]">Review your quote</h2>
          <p className="mt-0 text-[13px] leading-[1.65] text-[#475467]">We’ll prepare a quotation with products, pricing, and a delivery date.</p>
        </article>
        <article className="flex flex-col gap-[6px] border-[1px] border-[#eaecf0] rounded-[10px] p-[15px] max-[680px]:pt-[30px] shadow-[0_8px_25px_#18223008]">
          <span className="text-[12px] font-extrabold tracking-[0.1em] text-brand">03</span>
          <h2 className="mb-2 text-[17px] tracking-[-.02em]">Approve online</h2>
          <p className="mt-0 text-[13px] leading-[1.65] text-[#475467]">Approve the quotation securely and we’ll create your order.</p>
        </article>
      </section>
      <SiteFooter />
    </main>
  );
}

function HomeAccountLink({ isStaff }: { isStaff: boolean }) {
  return (
    <Link className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-line bg-white px-[17px] text-[14px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]" href={isStaff ? "/dashboard" : "/login"}>
      {isStaff ? "Dashboard" : "Team login"}
    </Link>
  );
}

async function AuthenticatedHomeAccountLink() {
  await io();
  const { isStaff } = await getStaffSession();
  return <HomeAccountLink isStaff={isStaff} />;
}