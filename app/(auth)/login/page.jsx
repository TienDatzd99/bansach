'use client';

import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";
import { login, googleLoginUrl } from "@/lib/api/auth";
import { useRouter } from "next/navigation";
import { extractAuthSession, isAdminSession, saveAuthSession } from "@/lib/auth/session";

const DEFAULT_LOGIN = {
    email: "user@example.com",
    password: "123456",
};

export default function LoginPage() {
    const router = useRouter();
    const [form, setForm] = useState(DEFAULT_LOGIN);
    const [loading, setLoading] = useState(false);

    const onChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        try {
            setLoading(true);
            const response = await login(form);
            const session = extractAuthSession(response);

            if (!session.accessToken) {
                throw new Error("Login response is missing access token");
            }

            saveAuthSession(session);
            toast.success("Login successful");
            router.push(isAdminSession(session) ? "/admin" : "/");
        } catch (error) {
            toast.error(error.message || "Login failed");
        } finally {
            setLoading(false);
        }
    };

    const onGoogleLogin = () => {
        const url = googleLoginUrl();
        if (!url || url === "/auth/google") {
            toast.error("Please set NEXT_PUBLIC_API_BASE_URL before using Google login.");
            return;
        }
        window.location.href = url;
    };

    return (
        <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:p-8">
            <h1 className="text-2xl font-semibold text-slate-800">Login</h1>
            <p className="mt-1 text-sm text-slate-500">Sign in to continue shopping on GoCart.</p>

            <form onSubmit={onSubmit} className="mt-6 space-y-4">
                <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="email">
                        Email
                    </label>
                    <input
                        id="email"
                        name="email"
                        type="email"
                        value={form.email}
                        onChange={onChange}
                        required
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-700 outline-none ring-green-500 transition focus:ring-2"
                    />
                </div>

                <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700" htmlFor="password">
                        Password
                    </label>
                    <input
                        id="password"
                        name="password"
                        type="password"
                        value={form.password}
                        onChange={onChange}
                        required
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-700 outline-none ring-green-500 transition focus:ring-2"
                    />
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full rounded-lg bg-slate-900 px-4 py-2.5 font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {loading ? "Signing in..." : "Sign In"}
                </button>
            </form>

            <div className="my-4 flex items-center gap-3 text-xs text-slate-400">
                <span className="h-px flex-1 bg-slate-200" />
                OR
                <span className="h-px flex-1 bg-slate-200" />
            </div>

            <button
                type="button"
                onClick={onGoogleLogin}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-medium text-slate-700 transition hover:bg-slate-50"
            >
                <span>Continue with Google</span>
            </button>

            <p className="mt-5 text-center text-sm text-slate-600">
                Don&apos;t have an account?{" "}
                <Link href="/register" className="font-medium text-green-600 hover:underline">
                    Register
                </Link>
            </p>
        </section>
    );
}