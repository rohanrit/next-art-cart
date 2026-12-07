"use client";

import { useActionState } from "react";
import { login, type LoginState } from "@/actions/auth";

const initialState: LoginState = {};

export function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);

  return (
    <form action={formAction}>
      <div className="mb-4 grid gap-[7px]">
        <label htmlFor="email">Email address</label>
        <input className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]" id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div className="mb-4 grid gap-[7px]">
        <label htmlFor="password">Password</label>
        <input
          className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]"
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>
      {state.error && <p className="my-[14px] rounded-[9px] bg-[#fff1f0] px-[13px] py-[11px] text-[12px] leading-[1.5] text-[#b42318]">{state.error}</p>}
      <button className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60" type="submit" disabled={pending} style={{ width: "100%" }}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
