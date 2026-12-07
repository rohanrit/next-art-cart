"use client";

import { useActionState } from "react";
import { signup, type SignupState } from "@/actions/signup";

const initialState: SignupState = {};

export function SignupForm() {
  const [state, formAction, pending] = useActionState(signup, initialState);

  return (
    <form action={formAction}>
      <div className="field">
        <label htmlFor="full_name">Full name</label>
        <input className="input" id="full_name" name="full_name" type="text" autoComplete="name" required />
      </div>
      <div className="field">
        <label htmlFor="email">Email address</label>
        <input className="input" id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input
          className="input"
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={6}
        />
      </div>
      {state.error && <p className="form-message form-message-error">{state.error}</p>}
      <button className="button button-primary" type="submit" disabled={pending} style={{ width: "100%" }}>
        {pending ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}
