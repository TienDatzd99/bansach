import Link from "next/link";

export default function AuthLayout({ children }) {
    return (
        <main className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100">
            <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col px-4 py-8 sm:px-6 lg:px-8">
                <Link href="/" className="mx-auto text-4xl font-semibold text-slate-700">
                    <span className="text-green-600">go</span>cart
                    <span className="text-green-600 text-5xl leading-0">.</span>
                </Link>

                <div className="flex flex-1 items-center justify-center py-10">{children}</div>
            </div>
        </main>
    );
}