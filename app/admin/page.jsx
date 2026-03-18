'use client'
import Loading from "@/components/Loading"
import OrdersAreaChart from "@/components/OrdersAreaChart"
import { getAdminDashboard } from "@/lib/api/admin"
import { CircleDollarSignIcon, ShoppingBasketIcon, TagsIcon } from "lucide-react"
import { toast } from "react-hot-toast"
import { useEffect, useState } from "react"

export default function AdminDashboard() {

    const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || '$'

    const [loading, setLoading] = useState(true)
    const [dashboardData, setDashboardData] = useState({
        products: 0,
        revenue: 0,
        orders: 0,
        allOrders: [],
    })

    const dashboardCardsData = [
        { title: 'Total Products', value: dashboardData.products, icon: ShoppingBasketIcon },
        { title: 'Total Revenue', value: `${currency}${Number(dashboardData.revenue || 0).toLocaleString()}`, icon: CircleDollarSignIcon },
        { title: 'Total Orders', value: dashboardData.orders, icon: TagsIcon },
    ]

    const toNumber = (value, fallback = 0) => {
        const n = Number(value)
        return Number.isFinite(n) ? n : fallback
    }

    const normalizeDashboardPayload = (payload = {}) => {
        const source = payload?.data && !Array.isArray(payload.data) ? payload.data : payload
        const allOrders = Array.isArray(source?.allOrders) ? source.allOrders : []

        const products = toNumber(source?.totalProducts ?? source?.products, 0)

        const revenue = toNumber(source?.totalRevenue ?? source?.revenue, 0)

        const orders = toNumber(source?.totalOrders ?? source?.orders, 0)

        return {
            products,
            revenue,
            orders,
            allOrders,
        }
    }

    const fetchDashboardData = async () => {
        try {
            const response = await getAdminDashboard()
            setDashboardData(normalizeDashboardPayload(response))
        } catch (error) {
            toast.error(error?.message || "Failed to fetch admin dashboard")
            setDashboardData({
                products: 0,
                revenue: 0,
                orders: 0,
                allOrders: [],
            })
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchDashboardData()
    }, [])

    if (loading) return <Loading />

    return (
        <div className="text-slate-500">
            <h1 className="text-2xl">Admin <span className="text-slate-800 font-medium">Dashboard</span></h1>

            {/* Cards */}
            <div className="flex flex-wrap gap-5 my-10 mt-4">
                {
                    dashboardCardsData.map((card, index) => (
                        <div key={index} className="flex items-center gap-10 border border-slate-200 p-3 px-6 rounded-lg">
                            <div className="flex flex-col gap-3 text-xs">
                                <p>{card.title}</p>
                                <b className="text-2xl font-medium text-slate-700">{card.value}</b>
                            </div>
                            <card.icon size={50} className=" w-11 h-11 p-2.5 text-slate-400 bg-slate-100 rounded-full" />
                        </div>
                    ))
                }
            </div>

            {dashboardData.allOrders.length > 0 && <OrdersAreaChart allOrders={dashboardData.allOrders} />}
        </div>
    )
}