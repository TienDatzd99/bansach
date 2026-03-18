import { apiRequest } from "./client";
import { getAuthSession } from "@/lib/auth/session";

const FALLBACK_PRODUCT_IMAGE = "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=900&q=80";

const getAuthHeaders = () => {
    const token = getAuthSession()?.accessToken;
    if (!token) {
        throw new Error("Please login to continue");
    }

    return {
        Authorization: `Bearer ${token}`,
    };
};

const asArray = (value) => (Array.isArray(value) ? value : []);

const extractOrders = (payload = {}) => {
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.data)) return payload.data;
    if (Array.isArray(payload?.items)) return payload.items;
    if (Array.isArray(payload?.data?.items)) return payload.data.items;
    if (Array.isArray(payload?.orders)) return payload.orders;
    if (Array.isArray(payload?.data?.orders)) return payload.data.orders;
    return [];
};

const toAddress = (source = {}) => ({
    name: source?.name || "",
    recipientName: source?.recipientName || source?.recipient_name || source?.name || "",
    street: source?.street || "",
    city: source?.city || "",
    state: source?.state || "",
    district: source?.district || source?.quan_huyen || "",
    ward: source?.ward || source?.phuong_xa || "",
    zip: source?.zip || "",
    country: source?.country || "",
    phone: source?.phone || source?.contact || "",
    isDefault: Boolean(source?.isDefault ?? source?.is_default),
    addressType: source?.addressType || source?.address_type || "home",
});

const normalizeProduct = (item = {}) => {
    const product = item?.product || item?.book || {};
    const productName = product?.name || product?.title || item?.name || "Product";
    const image =
        product?.images?.[0] ||
        product?.image_url ||
        product?.image ||
        product?.thumbnail ||
        FALLBACK_PRODUCT_IMAGE;

    return {
        id: String(product?.id || item?.productId || item?.bookId || ""),
        name: productName,
        images: [image],
        category: product?.category?.category_name || product?.category || item?.category || "Books",
    };
};

const normalizeOrderItem = (item = {}) => ({
    orderId: String(item?.orderId || item?.order_id || ""),
    productId: String(item?.productId || item?.bookId || item?.product?.id || item?.book?.id || ""),
    quantity: Number(item?.quantity || 1),
    price: Number(item?.price || item?.unitPrice || 0),
    category: item?.product?.category?.category_name || item?.book?.category?.category_name || item?.category || "Books",
    product: normalizeProduct(item),
});

export const normalizeOrder = (order = {}) => {
    const status = String(order?.status || "ORDER_PLACED").toUpperCase();
    const user = order?.user || order?.buyer || {};

    return {
        id: String(order?.id || order?._id || ""),
        code: String(order?.code || order?.orderCode || order?.order_code || order?.id || order?._id || ""),
        total: Number(order?.total || order?.amount || 0),
        status,
        createdAt: order?.createdAt || order?.created_at || new Date().toISOString(),
        paymentMethod: order?.paymentMethod || order?.payment_method || "COD",
        payment: order?.payment || { method: order?.paymentMethod || order?.payment_method || "COD" },
        isPaid: Boolean(order?.isPaid),
        isCouponUsed: Boolean(order?.isCouponUsed),
        coupon: order?.coupon || {},
        couponCode: order?.coupon?.code || order?.couponCode || order?.coupon_code || "",
        user: {
            name: user?.name || user?.full_name || user?.first_name || "Customer",
            email: user?.email || "",
        },
        address: toAddress(order?.address || order?.shippingAddress || {}),
        orderItems: asArray(order?.orderItems || order?.items).map(normalizeOrderItem),
        itemCategories: asArray(order?.orderItems || order?.items).map((item) => item?.product?.category?.category_name || item?.book?.category?.category_name || item?.category).filter(Boolean),
    };
};

export const getMyOrders = async () => {
    const response = await apiRequest("/orders/me", {
        headers: getAuthHeaders(),
    });

    return extractOrders(response).map(normalizeOrder);
};

export const getMyOrderById = async (orderId) => {
    const response = await apiRequest(`/orders/me/${orderId}`, {
        headers: getAuthHeaders(),
    });

    if (response?.data && !Array.isArray(response.data)) {
        return normalizeOrder(response.data);
    }

    return normalizeOrder(response || {});
};

export const checkoutOrder = async ({ payment_method = "cod", address_id, coupon_code = "" } = {}) => {
    const headers = getAuthHeaders();

    // New API contract with address_id
    const payload = {
        payment_method: payment_method.toLowerCase(),
        ...(address_id && { address_id }),
        ...(coupon_code && { coupon_code }),
    };

    try {
        const response = await apiRequest("/orders/checkout", {
            method: "POST",
            headers,
            body: payload,
        });

        return normalizeOrder(response?.data || response);
    } catch (error) {
        console.error("Checkout failed:", error);
        throw error;
    }
};

export const getManageableOrders = async () => {
    const headers = getAuthHeaders();
    const candidates = ["/seller/orders", "/orders"];

    for (const endpoint of candidates) {
        try {
            const response = await apiRequest(endpoint, { headers });
            const orders = extractOrders(response).map(normalizeOrder);
            if (orders.length > 0) return orders;
        } catch {
            // Try next endpoint.
        }
    }

    return [];
};

export const updateOrderStatusForManagement = async (orderId, status) => {
    const headers = getAuthHeaders();
    const candidates = [
        `/orders/${orderId}/status`,
        `/seller/orders/${orderId}/status`,
    ];

    let lastError = null;

    for (const endpoint of candidates) {
        try {
            return await apiRequest(endpoint, {
                method: "PATCH",
                headers,
                body: { status },
            });
        } catch (error) {
            lastError = error;
        }
    }

    throw lastError || new Error("Failed to update order status");
};

const extractAdminOrderList = (payload = {}) => {
    if (Array.isArray(payload)) return payload;

    const candidates = [
        payload?.data,
        payload?.orders,
        payload?.items,
        payload?.results,
        payload?.data?.orders,
        payload?.data?.items,
        payload?.data?.results,
    ];

    for (const candidate of candidates) {
        if (Array.isArray(candidate)) return candidate;
    }

    return [];
};

const normalizeAdminOrder = (order = {}) => {
    const base = normalizeOrder(order);
    const rawStatus = String(order?.status || base?.status || "pending").trim().toLowerCase();
    const isPaid = Boolean(order?.isPaid ?? order?.payment?.isPaid ?? base?.isPaid);
    const requiresAdminConfirmation = Boolean(order?.requiresAdminConfirmation);
    const canStartShipping = Boolean(
        order?.canStartShipping ??
            (isPaid || ["confirmed", "shipping", "shipped", "delivering", "completed"].includes(rawStatus))
    );

    const items = asArray(order?.items || order?.orderItems).map(normalizeOrderItem);

    return {
        ...base,
        status: rawStatus,
        isPaid,
        requiresAdminConfirmation,
        canStartShipping,
        payment: order?.payment || {},
        user: {
            ...base.user,
            ...(order?.user || {}),
            name:
                order?.user?.name ||
                order?.user?.full_name ||
                order?.user?.first_name ||
                base?.user?.name ||
                "Customer",
            email: order?.user?.email || base?.user?.email || "",
        },
        items,
        orderItems: items,
    };
};

export const getAdminOrders = async ({ status } = {}) => {
    const headers = getAuthHeaders();
    const query = status ? `?status=${encodeURIComponent(status)}` : "";
    const response = await apiRequest(`/admin/orders${query}`, { headers });
    return extractAdminOrderList(response).map(normalizeAdminOrder);
};

export const getAdminOrderById = async (orderId) => {
    const headers = getAuthHeaders();
    const response = await apiRequest(`/admin/orders/${orderId}`, { headers });

    if (response?.data && !Array.isArray(response.data)) {
        return normalizeAdminOrder(response.data);
    }

    return normalizeAdminOrder(response || {});
};

export const confirmOrderForAdmin = async (orderId) => {
    const headers = getAuthHeaders();
    return apiRequest(`/orders/${orderId}/confirm`, {
        method: "PATCH",
        headers,
    });
};

export const updateAdminOrderShippingStatus = async (orderId, status) => {
    const headers = getAuthHeaders();
    const normalizedStatus = String(status || "").trim().toLowerCase();
    const allowedStatuses = ["shipping", "shipped", "delivering", "completed"];

    if (!allowedStatuses.includes(normalizedStatus)) {
        throw new Error("Invalid status. Allowed: shipping, shipped, delivering, completed");
    }

    return apiRequest(`/orders/${orderId}/status`, {
        method: "PATCH",
        headers,
        body: {
            status: normalizedStatus,
        },
    });
};
