"use client";

import { useActionState } from "react";
import { signup, type SignupState } from "@/actions/signup";

const initialState: SignupState = {};

export function SignupForm() {
  const [state, formAction, pending] = useActionState(signup, initialState);

  return (
    <form action={formAction}>
      <div className="mb-4">
        <label htmlFor="full_name">Full name</label>
        <input className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="full_name" name="full_name" type="text" autoComplete="name" required />
      </div>
      <div className="mb-4">
        <label htmlFor="email">Email address</label>
        <input className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="mb-4">
        <label htmlFor="password">Password</label>
        <input
          className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]"
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={6}
        />
      </div>
      {state.error && <p className="my-3.5 rounded-9 bg-red-50 px-3.25 py-2.75 text-xs leading-normal text-red-600">{state.error}</p>}
      <button className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-transparent bg-brand px-4.25 text-sm font-bold text-white shadow-brand transition duration-150 hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60" type="submit" disabled={pending} style={{ width: "100%" }}>
        {pending ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}
