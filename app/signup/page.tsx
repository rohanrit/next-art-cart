import Link from "next/link";
import Image from "next/image";
import { SignupForm } from "./signup-form";
import { SiteFooter } from "@/components/site-footer";

export default function SignupPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#f7f8fb] p-6">
      <section className="w-[min(100%,430px)] rounded-[18px] border border-line bg-white p-[34px] shadow-[0_18px_55px_#1822300b]">
        <Link className="inline-flex items-center gap-[10px] text-[17px] font-bold tracking-[-0.03em]" href="/">
          <Image unoptimized className="block h-[34px] w-[34px] flex-shrink-0 bg-white object-cover" src="/api/branding/logo" alt="TheArtCart logo" width={34} height={34} />
          <span>TheArtCart</span>
        </Link>
        <h1>Create your account</h1>
        <p>Sign up to access the team dashboard and manage enquiries and quotations.</p>
        <SignupForm />
        <p className="text-[#475467]" style={{ margin: "20px 0 0", fontSize: 11 }}>
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </section>
      <SiteFooter />
    </main>
  );
}
