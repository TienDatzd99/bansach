'use client'
import { useEffect, useState } from "react"
import Loading from "../Loading"
import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"
import SellerNavbar from "./StoreNavbar"
import SellerSidebar from "./StoreSidebar"
import { getAuthSession } from "@/lib/auth/session"
import { getMySellerRequestStatus } from "@/lib/api/seller"
import { useRouter } from "next/navigation"

const StoreLayout = ({ children }) => {

    const router = useRouter()
    const [isSeller, setIsSeller] = useState(false)
    const [loading, setLoading] = useState(true)
    const [storeInfo, setStoreInfo] = useState(null)

    const fetchIsSeller = async () => {
        const session = getAuthSession()

        if (!session?.accessToken) {
            router.replace('/login')
            setLoading(false)
            return
        }

        try {
            const response = await getMySellerRequestStatus()
            const source = response?.data || response || {}
            const status = (source?.status || "").toString().trim().toLowerCase()
            const isApproved = ['approved', 'active', 'accepted', 'verified', 'enabled'].includes(status)

            if (isApproved) {
                setIsSeller(true)
                const user = session?.user || {}
                setStoreInfo({
                    name: user.name || user.full_name || user.email || "My Store",
                    logo: user.image || user.avatar || user.logo_url ||
                        "https://images.unsplash.com/photo-1542206395-9feb3edaa68d?auto=format&fit=crop&w=200&q=80",
                })
            } else {
                setIsSeller(false)
            }
        } catch {
            setIsSeller(false)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchIsSeller()
    }, [])

    return loading ? (
        <Loading />
    ) : isSeller ? (
        <div className="flex flex-col h-screen">
            <SellerNavbar />
            <div className="flex flex-1 items-start h-full overflow-y-scroll no-scrollbar">
                <SellerSidebar storeInfo={storeInfo} />
                <div className="flex-1 h-full p-5 lg:pl-12 lg:pt-12 overflow-y-scroll">
                    {children}
                </div>
            </div>
        </div>
    ) : (
        <div className="min-h-screen flex flex-col items-center justify-center text-center px-6">
            <h1 className="text-2xl sm:text-4xl font-semibold text-slate-400">You are not authorized to access this page</h1>
            <Link href="/" className="bg-slate-700 text-white flex items-center gap-2 mt-8 p-2 px-6 max-sm:text-sm rounded-full">
                Go to home <ArrowRightIcon size={18} />
            </Link>
        </div>
    )
}

export default StoreLayout