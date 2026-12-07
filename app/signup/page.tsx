import Link from "next/link";
import { SignupForm } from "./signup-form";

export default function SignupPage() {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand" href="/">
          <img className="brand-mark" src="/theartcart-logo.png" alt="TheArtCart logo" width={34} height={34} />
          <span>TheArtCart</span>
        </Link>
        <h1>Create your account</h1>
        <p>Sign up to access the team dashboard and manage enquiries and quotations.</p>
        <SignupForm />
        <p className="muted" style={{ margin: "20px 0 0", fontSize: 11 }}>
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
      </section>
    </main>
  );
}
