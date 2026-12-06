import Link from "next/link";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand" href="/">
          <img className="brand-mark" src="/theartcart-logo.png" alt="TheArtCart logo" width={34} height={34} />
          <span>TheArtCart</span>
        </Link>
        <h1>Welcome back</h1>
        <p>Sign in with your team account to manage enquiries and quotations.</p>
        <LoginForm />
        <p className="muted" style={{ margin: "20px 0 0", fontSize: 11 }}>
          Don&apos;t have an account? <Link href="/signup">Sign up</Link>
        </p>
      </section>
    </main>
  );
}
