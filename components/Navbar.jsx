'use client'
import { ChevronDown, LogOut, Search, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { clearAuthSession, getAuthSession } from "@/lib/auth/session";

const Navbar = () => {

    const router = useRouter();
    const accountMenuRef = useRef(null);

    const [mounted, setMounted] = useState(false)
    const [search, setSearch] = useState('')
    const [authSession, setAuthSession] = useState(null)
    const [isAccountOpen, setIsAccountOpen] = useState(false)
    const cartCount = useSelector(state => state.cart.total)

    useEffect(() => {
        setMounted(true)
        setAuthSession(getAuthSession())
    }, [])

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (!accountMenuRef.current) return
            if (!accountMenuRef.current.contains(event.target)) {
                setIsAccountOpen(false)
            }
        }

        document.addEventListener("mousedown", handleClickOutside)
        return () => {
            document.removeEventListener("mousedown", handleClickOutside)
        }
    }, [])

    const handleSearch = (e) => {
        e.preventDefault()
        router.push(`/shop?search=${search}`)
    }

    const handleLogout = () => {
        clearAuthSession()
        setAuthSession(null)
        setIsAccountOpen(false)
        router.push("/login")
    }

    const hasAccessToken = mounted && Boolean(authSession?.accessToken)
    const userName = authSession?.user?.name || "User"
    const userEmail = authSession?.user?.email || ""

    return (
        <nav className="relative bg-white">
            <div className="mx-6">
                <div className="flex items-center justify-between max-w-7xl mx-auto py-4  transition-all">

                    <Link href="/" className="relative text-4xl font-semibold text-slate-700">
                        <span className="text-green-600">go</span>Books<span className="text-green-600 text-5xl leading-0">.</span>
                        <p className="absolute text-xs font-semibold -top-1 -right-8 px-3 p-0.5 rounded-full flex items-center gap-2 text-white bg-green-500">
                            plus
                        </p>
                    </Link>

                    <div className="relative" ref={accountMenuRef}>
                        {/* Desktop Menu */}
                        <div className="hidden sm:flex items-center gap-4 lg:gap-8 text-slate-600">
                        <Link href="/">Home</Link>
                        <Link href="/shop">Shop</Link>
                        <Link href="/">About</Link>
                        <Link href="/">Contact</Link>

                        <form onSubmit={handleSearch} className="hidden xl:flex items-center w-xs text-sm gap-2 bg-slate-100 px-4 py-3 rounded-full">
                            <Search size={18} className="text-slate-600" />
                            <input className="w-full bg-transparent outline-none placeholder-slate-600" type="text" placeholder="Search products" value={search} onChange={(e) => setSearch(e.target.value)} required />
                        </form>

                        <Link href="/cart" className="relative flex items-center gap-2 text-slate-600">
                            <ShoppingCart size={18} />
                            Cart
                            <span className="absolute -top-1 left-3 text-[8px] text-white bg-slate-600 size-3.5 rounded-full flex items-center justify-center">{cartCount}</span>
                        </Link>

                        {!hasAccessToken && (
                            <Link href="/login" className="px-8 py-2 bg-indigo-500 hover:bg-indigo-600 transition text-white rounded-full">
                                Login
                            </Link>
                        )}

                        {hasAccessToken && (
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setIsAccountOpen((prev) => !prev)}
                                    className="flex items-center gap-2 rounded-full bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200"
                                >
                                    <span className="max-w-32 truncate">{userName}</span>
                                    <ChevronDown size={16} className={`${isAccountOpen ? "rotate-180" : ""} transition-transform`} />
                                </button>

                                {isAccountOpen && (
                                    <div className="absolute right-0 z-20 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
                                        <div className="border-b border-slate-100 pb-3">
                                            <p className="text-sm font-semibold text-slate-800 truncate">{userName}</p>
                                            {userEmail && <p className="text-xs text-slate-500 truncate">{userEmail}</p>}
                                        </div>

                                        <div className="mt-2 space-y-1">
                                            <Link
                                                href="/orders"
                                                onClick={() => setIsAccountOpen(false)}
                                                className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                                            >
                                                Thông tin tài khoản 
                                            </Link>
                                            <Link
                                                href="/cart"
                                                onClick={() => setIsAccountOpen(false)}
                                                className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                                            >
                                                Gio hang
                                            </Link>
                                            <button
                                                type="button"
                                                onClick={handleLogout}
                                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                                            >
                                                <LogOut size={14} />
                                                Logout
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        </div>

                        {/* Mobile User Button  */}
                        <div className="sm:hidden">
                        {!hasAccessToken && (
                            <Link href="/login" className="inline-block px-7 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-sm transition text-white rounded-full">
                                Login
                            </Link>
                        )}

                            {hasAccessToken && (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => setIsAccountOpen((prev) => !prev)}
                                        className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700"
                                    >
                                        <span className="max-w-24 truncate">{userName}</span>
                                        <ChevronDown size={14} className={`${isAccountOpen ? "rotate-180" : ""} transition-transform`} />
                                    </button>

                                    {isAccountOpen && (
                                        <div className="absolute right-0 z-20 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
                                            <div className="border-b border-slate-100 pb-3">
                                                <p className="text-sm font-semibold text-slate-800 truncate">{userName}</p>
                                                {userEmail && <p className="text-xs text-slate-500 truncate">{userEmail}</p>}
                                            </div>

                                            <div className="mt-2 space-y-1">
                                                <Link
                                                    href="/orders"
                                                    onClick={() => setIsAccountOpen(false)}
                                                    className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                                                >
                                                    Thong tin tai khoan
                                                </Link>
                                                <Link
                                                    href="/cart"
                                                    onClick={() => setIsAccountOpen(false)}
                                                    className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                                                >
                                                    Gio hang
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={handleLogout}
                                                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                                                >
                                                    <LogOut size={14} />
                                                    Dang xuat
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>
            <hr className="border-gray-300" />
        </nav>
    )
}

export default Navbar