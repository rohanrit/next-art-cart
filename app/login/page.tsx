import Link from "next/link";
import Image from "next/image";
import { LoginForm } from "./login-form";
import { SiteFooter } from "@/components/site-footer";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#f7f8fb] p-6">
      <section className="w-[min(100%,430px)] rounded-[18px] border border-line bg-white p-[34px] shadow-[0_18px_55px_#1822300b]">
        <Link className="inline-flex items-center gap-[10px] text-[17px] font-bold tracking-[-0.03em]" href="/">
          <Image unoptimized className="block h-[34px] w-[34px] flex-shrink-0 bg-white object-cover" src="/api/branding/logo" alt="TheArtCart logo" width={34} height={34} />
          <span>TheArtCart</span>
        </Link>
        <h1>Welcome back</h1>
        <p>Sign in with your team account to manage enquiries and quotations.</p>
        <LoginForm />
        <p className="text-[#475467]" style={{ margin: "20px 0 0", fontSize: 11 }}>
          Don&apos;t have an account? <Link href="/signup">Sign up</Link>
        </p>
      </section>
      <SiteFooter />
    </main>
  );
}
