"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "@/app/admin/actions-auth";
import { Icon } from "@/components/ui/icons";

const initialState: LoginState = {};

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">
          Correo
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue="admin@lazer.com"
          className="field"
          placeholder="admin@lazer.com"
        />
      </div>
      <div>
        <label className="label" htmlFor="password">
          Contraseña
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="field"
          placeholder="••••••••"
        />
      </div>
      {state?.error ? (
        <p className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12px] text-red-300">
          <Icon.alert size={14} className="mt-0.5 shrink-0" />
          {state.error}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? "Ingresando…" : "Ingresar al panel"}
        {!pending ? <Icon.arrowRight size={16} /> : null}
      </button>
    </form>
  );
}
