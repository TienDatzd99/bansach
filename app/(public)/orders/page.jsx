'use client'
import PageTitle from "@/components/PageTitle"
import { useEffect, useState } from "react";
import { getMyOrders } from "@/lib/api/order";
import Loading from "@/components/Loading";
import toast from "react-hot-toast";
import Image from "next/image";
import { DotIcon } from "lucide-react";
import Rating from "@/components/Rating";
import RatingModal from "@/components/RatingModal";
import { useSelector } from "react-redux";

export default function Orders() {
    const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || '$';

    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("pending");
    const [ratingModal, setRatingModal] = useState(null);

    const { ratings } = useSelector(state => state.rating);

    const normalizeStatus = (value) => String(value || "").trim().toLowerCase();

    const tabs = [
        { key: "pending", label: "Chờ xác nhận" },
        { key: "shipping", label: "Đang giao" },
        { key: "delivered", label: "Đã giao" },
    ];

    const getTabForOrder = (order = {}) => {
        const status = normalizeStatus(order?.status);

        if (["delivered", "completed"].includes(status)) return "delivered";
        if (["shipping", "shipped", "delivering"].includes(status)) return "shipping";
        return "pending";
    };

    const getStatusLabel = (order = {}) => {
        const status = normalizeStatus(order?.status);

        if (status === "pending") return "Chờ xác nhận";
        if (status === "confirmed") return "Đã xác nhận";
        if (status === "shipping") return "Đang chuẩn bị giao";
        if (status === "shipped") return "Đã gửi hàng";
        if (status === "delivering") return "Đang giao";
        if (status === "completed") return "Đã giao";
        if (status === "delivered") return "Đã giao";
        return status ? status.replace(/_/g, " ") : "Không rõ";
    };

    const getStatusStyle = (order = {}) => {
        const tab = getTabForOrder(order);
        if (tab === "delivered") return "bg-emerald-50 text-emerald-700";
        if (tab === "shipping") return "bg-blue-50 text-blue-700";
        return "bg-amber-50 text-amber-700";
    };

    const getOrdersByTab = (tabKey) => orders.filter((order) => getTabForOrder(order) === tabKey);

    const activeOrders = getOrdersByTab(activeTab);

    useEffect(() => {
        let isMounted = true;

        const fetchOrders = async () => {
            try {
                const response = await getMyOrders();
                if (isMounted) {
                    setOrders(response);
                }
            } catch (error) {
                if (!isMounted) return;

                const unauthorized = /login|token|unauthorized|401/i.test(error?.message || "");
                if (!unauthorized) {
                    toast.error(error.message || "Failed to load orders");
                }

                setOrders([]);
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        fetchOrders();

        return () => {
            isMounted = false;
        };
    }, []);

    if (loading) {
        return <Loading />;
    }

    return (
        <div className="min-h-[70vh] mx-6">
            {orders.length > 0 ? (
                <div className="my-14 max-w-7xl mx-auto">
                    <PageTitle heading="Đơn Hàng Của Tôi" text={`Tổng cộng ${orders.length} đơn hàng`} linkText={'Về trang chủ'} />

                    <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-2 sm:p-3 inline-flex gap-2 overflow-x-auto">
                        {tabs.map((tab) => {
                            const count = getOrdersByTab(tab.key).length;
                            const isActive = activeTab === tab.key;

                            return (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => setActiveTab(tab.key)}
                                    className={`whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                                        isActive
                                            ? "bg-slate-800 text-white"
                                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                    }`}
                                >
                                    {tab.label}
                                    <span className={`ml-2 rounded-full px-2 py-0.5 text-xs ${isActive ? "bg-white/20 text-white" : "bg-white text-slate-500"}`}>
                                        {count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {activeOrders.length === 0 ? (
                        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center text-slate-500">
                            Không có đơn hàng trong mục này.
                        </div>
                    ) : (
                        <div className="mt-6 grid gap-4">
                            {activeOrders.map((order) => (
                                <article key={order.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                                        <div>
                                            <p className="text-slate-800 font-semibold">Đơn #{order.id}</p>
                                            <p className="text-sm text-slate-500">{new Date(order.createdAt).toLocaleString()}</p>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${getStatusStyle(order)}`}>
                                                <DotIcon size={12} className="scale-125" />
                                                {getStatusLabel(order)}
                                            </span>
                                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
                                                {currency}{Number(order.total || 0).toLocaleString()}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="grid gap-4 pt-4 lg:grid-cols-[1fr_320px]">
                                        <div className="space-y-4">
                                            {order.orderItems.map((item, index) => {
                                                const existingRating = ratings.find(
                                                    (rating) => String(rating.orderId) === String(order.id) && String(rating.productId) === String(item.product.id)
                                                );

                                                return (
                                                    <div key={`${order.id}-${item.product.id}-${index}`} className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                                                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-white">
                                                            <Image
                                                                className="h-12 w-auto"
                                                                src={item.product.images[0]}
                                                                alt={item.product.name}
                                                                width={56}
                                                                height={56}
                                                            />
                                                        </div>

                                                        <div className="min-w-0 flex-1">
                                                            <p className="truncate font-medium text-slate-700">{item.product.name}</p>
                                                            <p className="mt-1 text-sm text-slate-500">{currency}{item.price} x {item.quantity}</p>

                                                            {activeTab === "delivered" && (
                                                                <div className="mt-2">
                                                                    {existingRating ? (
                                                                        <Rating value={existingRating.rating} />
                                                                    ) : (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => setRatingModal({ orderId: order.id, productId: item.product.id })}
                                                                            className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
                                                                        >
                                                                            Đánh giá sản phẩm
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-600">
                                            <p className="font-medium text-slate-700">Địa chỉ nhận hàng</p>
                                            <p className="mt-2">{order.address.name}</p>
                                            <p>{order.address.street}</p>
                                            <p>{order.address.city}, {order.address.state}, {order.address.zip}</p>
                                            <p>{order.address.country}</p>
                                            <p className="mt-1">{order.address.phone}</p>

                                            <div className="mt-4 border-t border-slate-200 pt-3">
                                                <p>Thanh toán: <span className="font-medium text-slate-700">{order.paymentMethod}</span></p>
                                                <p>Đã thanh toán: <span className="font-medium text-slate-700">{order.isPaid ? "Có" : "Chưa"}</span></p>
                                            </div>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}

                    {ratingModal && <RatingModal ratingModal={ratingModal} setRatingModal={setRatingModal} />}
                </div>
            ) : (
                <div className="min-h-[80vh] mx-6 flex items-center justify-center text-slate-400">
                    <h1 className="text-2xl sm:text-4xl font-semibold">You have no orders</h1>
                </div>
            )}
        </div>
    )
}