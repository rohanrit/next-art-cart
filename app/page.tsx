import { Suspense } from "react";
import Link from "next/link";
import { io } from "next/cache";
import { ArrowRight } from "lucide-react";
import { getStaffSession } from "@/lib/auth";

export const instant = false;

export default function Home() {
  return (
    <main className="public-home">
      <header className="public-header">
        <Link className="brand" href="/">
          <img className="brand-mark" src="/theartcart-logo.png" alt="TheArtCart logo" width={34} height={34} />
          <span>TheArtCart</span>
        </Link>
        <Suspense fallback={<HomeAccountLink isStaff={false} />}>
          <AuthenticatedHomeAccountLink />
        </Suspense>
      </header>
      <section className="home-hero">
        <p className="eyebrow">THEARTCART WORKFLOW</p>
        <h1>Thoughtful designs, made for your moments.</h1>
        <p className="hero-copy">
          Tell us what you have in mind. Our team will prepare a product
          quotation for you to review and approve online.
        </p>
        <Link className="button button-primary" href="/enquiry">
          Start an enquiry <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" />
        </Link>
        <div className="hero-note">
          <span className="note-dot" />
          Every order is planned with a minimum 7 working-day delivery window.
        </div>
      </section>
      <section className="home-steps" aria-label="How it works">
        <article>
          <span className="step-number">01</span>
          <h2>Share your idea</h2>
          <p>Send your requirements and delivery details through our enquiry form.</p>
        </article>
        <article>
          <span className="step-number">02</span>
          <h2>Review your quote</h2>
          <p>We’ll prepare a quotation with products, pricing, and a delivery date.</p>
        </article>
        <article>
          <span className="step-number">03</span>
          <h2>Approve online</h2>
          <p>Approve the quotation securely and we’ll create your order.</p>
        </article>
      </section>
    </main>
  );
}

function HomeAccountLink({ isStaff }: { isStaff: boolean }) {
  return (
    <Link className="button button-quiet" href={isStaff ? "/dashboard" : "/login"}>
      {isStaff ? "Dashboard" : "Team login"}
    </Link>
  );
}

async function AuthenticatedHomeAccountLink() {
  await io();
  const { isStaff } = await getStaffSession();
  return <HomeAccountLink isStaff={isStaff} />;
}
