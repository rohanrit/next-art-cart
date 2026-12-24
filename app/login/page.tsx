import Link from "next/link";
import Image from "next/image";
import { LoginForm } from "./login-form";
import { SiteFooter } from "@/components/site-footer";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen place-items-center bg-background p-6">
      <section className="w-[min(100%,430px)] rounded-18 border border-line bg-white p-8.5 shadow-lg">
        <Link className="inline-flex items-center gap-2.5 text-17 font-bold tracking-n3" href="/">
          <Image unoptimized className="block h-8.5 w-8.5 flex-shrink-0 bg-white object-cover" src="/api/branding/logo" alt="TheArtCart logo" width={34} height={34} />
          <span>TheArtCart</span>
        </Link>
        <h1>Welcome back</h1>
        <p>Sign in with your team account to manage enquiries and quotations.</p>
        <LoginForm />
        <p className="text-slate-600" style={{ margin: "20px 0 0", fontSize: 11 }}>
          Don&apos;t have an account? <Link href="/signup">Sign up</Link>
        </p>
      </section>
      <SiteFooter />
    </main>
  );
}
