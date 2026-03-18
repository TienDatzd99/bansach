'use client'

import { useEffect, useState } from "react"
import Loading from "@/components/Loading"
import {
    confirmOrderForAdmin,
    getAdminOrderById,
    getAdminOrders,
    updateAdminOrderShippingStatus,
} from "@/lib/api/order"
import toast from "react-hot-toast"

const SHIPPING_STATUSES = ["shipping", "shipped", "delivering", "completed"]

export default function AdminOrdersPage() {
    const [orders, setOrders] = useState([])
    const [loading, setLoading] = useState(true)
    const [selectedOrder, setSelectedOrder] = useState(null)
    const [isModalOpen, setIsModalOpen] = useState(false)
    const [statusFilter, setStatusFilter] = useState("all")

    const fetchOrders = async (filter = statusFilter) => {
        try {
            const response = await getAdminOrders({ status: filter === "all" ? undefined : filter })
            setOrders(response)
        } catch (error) {
            toast.error(error.message || "Failed to fetch admin orders")
            setOrders([])
        } finally {
            setLoading(false)
        }
    }

    const openModal = async (order) => {
        try {
            const detail = await getAdminOrderById(order.id)
            setSelectedOrder(detail)
            setIsModalOpen(true)
        } catch (error) {
            toast.error(error.message || "Failed to fetch order detail")
        }
    }

    const closeModal = () => {
        setSelectedOrder(null)
        setIsModalOpen(false)
    }

    const markAsConfirmed = async (orderId) => {
        await confirmOrderForAdmin(orderId)
        await fetchOrders()

        if (selectedOrder?.id === orderId) {
            const detail = await getAdminOrderById(orderId)
            setSelectedOrder(detail)
        }

        return true
    }

    const updateShippingStatus = async (orderId, nextStatus) => {
        const currentOrder = orders.find((order) => order.id === orderId)
        if (!currentOrder) throw new Error("Order not found")

        if (!currentOrder.isPaid && currentOrder.requiresAdminConfirmation && !currentOrder.canStartShipping) {
            throw new Error("Please confirm this order before starting shipping")
        }

        await updateAdminOrderShippingStatus(orderId, nextStatus)
        await fetchOrders()

        if (selectedOrder?.id === orderId) {
            const detail = await getAdminOrderById(orderId)
            setSelectedOrder(detail)
        }

        return true
    }

    useEffect(() => {
        fetchOrders("all")
    }, [])

    const onFilterChange = async (event) => {
        const next = event.target.value
        setStatusFilter(next)
        setLoading(true)
        await fetchOrders(next)
    }

    if (loading) return <Loading />

    return (
        <>
            <div className="mb-4 flex items-center justify-between gap-3">
                <h1 className="text-2xl text-slate-500">Admin <span className="text-slate-800 font-medium">Orders</span></h1>

                <select
                    value={statusFilter}
                    onChange={onFilterChange}
                    className="rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-700 outline-none"
                >
                    <option value="all">All</option>
                    <option value="pending">Pending</option>
                    <option value="confirmed">Confirmed</option>
                    <option value="shipping">Shipping</option>
                    <option value="shipped">Shipped</option>
                    <option value="delivering">Delivering</option>
                    <option value="completed">Completed</option>
                </select>
            </div>

            {orders.length === 0 ? (
                <p>No orders found</p>
            ) : (
                <div className="overflow-x-auto max-w-5xl rounded-md shadow border border-gray-200">
                    <table className="w-full text-sm text-left text-gray-600">
                        <thead className="bg-gray-50 text-gray-700 text-xs uppercase tracking-wider">
                            <tr>
                                {[
                                    "Order",
                                    "Customer",
                                    "Total",
                                    "Payment",
                                    "Paid",
                                    "Status",
                                    "Actions",
                                    "Date",
                                ].map((heading) => (
                                    <th key={heading} className="px-4 py-3">{heading}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {orders.map((order) => {
                                const pendingConfirm = !order.isPaid && order.requiresAdminConfirmation && !order.canStartShipping

                                return (
                                    <tr
                                        key={order.id}
                                        className="hover:bg-gray-50 transition-colors duration-150 cursor-pointer"
                                        onClick={() => openModal(order)}
                                    >
                                        <td className="px-4 py-3 font-medium text-slate-700">#{order.id}</td>
                                        <td className="px-4 py-3">{order.user?.name}</td>
                                        <td className="px-4 py-3 font-medium text-slate-800">${Number(order.total || 0).toLocaleString()}</td>
                                        <td className="px-4 py-3">{order.payment?.method || order.paymentMethod || "COD"}</td>
                                        <td className="px-4 py-3">{order.isPaid ? "Yes" : "No"}</td>
                                        <td className="px-4 py-3 uppercase">{order.status}</td>
                                        <td className="px-4 py-3" onClick={(event) => event.stopPropagation()}>
                                            <div className="flex items-center gap-2">
                                                {pendingConfirm && (
                                                    <button
                                                        onClick={() =>
                                                            toast.promise(markAsConfirmed(order.id), {
                                                                loading: "Confirming order...",
                                                                success: "Order confirmed",
                                                                error: (error) => error?.message || "Failed to confirm order",
                                                            })
                                                        }
                                                        className="rounded bg-amber-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-amber-700"
                                                    >
                                                        Confirm
                                                    </button>
                                                )}

                                                <select
                                                    value={order.status}
                                                    disabled={pendingConfirm}
                                                    onChange={(event) =>
                                                        toast.promise(updateShippingStatus(order.id, event.target.value), {
                                                            loading: "Updating status...",
                                                            success: "Status updated",
                                                            error: (error) => error?.message || "Failed to update status",
                                                        })
                                                    }
                                                    className="rounded-md border-gray-300 text-xs focus:ring focus:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-60"
                                                >
                                                    <option value={order.status}>{order.status}</option>
                                                    {SHIPPING_STATUSES.filter((item) => item !== order.status).map((status) => (
                                                        <option key={status} value={status}>{status}</option>
                                                    ))}
                                                </select>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-gray-500">{new Date(order.createdAt).toLocaleString()}</td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {isModalOpen && selectedOrder && (
                <div onClick={closeModal} className="fixed inset-0 flex items-center justify-center bg-black/50 text-slate-700 text-sm backdrop-blur-xs z-50">
                    <div onClick={(event) => event.stopPropagation()} className="bg-white rounded-lg shadow-lg max-w-2xl w-full p-6 relative">
                        <h2 className="text-xl font-semibold text-slate-900 mb-4 text-center">Order Details</h2>

                        <div className="mb-4">
                            <h3 className="font-semibold mb-2">Customer</h3>
                            <p><span className="text-green-700">Name:</span> {selectedOrder.user?.name}</p>
                            <p><span className="text-green-700">Email:</span> {selectedOrder.user?.email}</p>
                            <p><span className="text-green-700">Status:</span> {selectedOrder.status}</p>
                            <p><span className="text-green-700">Paid:</span> {selectedOrder.isPaid ? "Yes" : "No"}</p>
                            <p><span className="text-green-700">Requires Confirmation:</span> {selectedOrder.requiresAdminConfirmation ? "Yes" : "No"}</p>
                            <p><span className="text-green-700">Can Start Shipping:</span> {selectedOrder.canStartShipping ? "Yes" : "No"}</p>
                        </div>

                        <div className="mb-4">
                            <h3 className="font-semibold mb-2">Items</h3>
                            <div className="space-y-2">
                                {(selectedOrder.items || []).map((item, index) => (
                                    <div key={index} className="flex items-center gap-4 border border-slate-100 shadow rounded p-2">
                                        <img
                                            src={item.product?.images?.[0]?.src || item.product?.images?.[0]}
                                            alt={item.product?.name}
                                            className="w-16 h-16 object-cover rounded"
                                        />
                                        <div className="flex-1">
                                            <p className="text-slate-800">{item.product?.name}</p>
                                            <p>Qty: {item.quantity}</p>
                                            <p>Price: ${item.price}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="flex justify-end">
                            <button onClick={closeModal} className="px-4 py-2 bg-slate-200 rounded hover:bg-slate-300">
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}
