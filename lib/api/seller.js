import { apiRequest } from "./client";
import { getAuthSession } from "@/lib/auth/session";

const getAuthHeaders = () => {
    const token = getAuthSession()?.accessToken;
    if (!token) {
        throw new Error("Please login to continue");
    }

    return {
        Authorization: `Bearer ${token}`,
    };
};

export const getSellerDashboard = () =>
    apiRequest("/seller/dashboard", { headers: getAuthHeaders() });

export const getSellerProducts = () =>
    apiRequest("/books/me", { headers: getAuthHeaders() });

export const createSellerProduct = (formData) => {
    return apiRequest("/books/me", {
        method: "POST",
        headers: getAuthHeaders(),
        body: formData,
    });
};

export const updateSellerProductStock = (productId, inStock) => {
    return apiRequest(`/books/${productId}`, {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: { inStock },
    });
};

const normalizeSellerProductUpdatePayload = (payload = {}) => {
    const parsedPrice = Number(payload?.price);
    const parsedMrp = Number(payload?.mrp);
    const parsedOriginalPrice = Number(payload?.originalPrice ?? payload?.original_price ?? payload?.mrp);
    const parsedDiscountPercent = Number(payload?.discount_percent ?? payload?.discountPercent);
    const parsedStock = Number(payload?.stock ?? payload?.stock_quantity ?? 0);

    return {
        name: typeof payload?.name === "string" ? payload.name.trim() : payload?.name,
        description:
            typeof payload?.description === "string" ? payload.description.trim() : payload?.description,
        categoryId:
            payload?.categoryId !== undefined && payload?.categoryId !== null && payload?.categoryId !== ""
                ? Number(payload.categoryId)
                : payload?.categoryId,
        author_id:
            payload?.author_id !== undefined && payload?.author_id !== null && payload?.author_id !== ""
                ? Number(payload.author_id)
                : payload?.author_id,
        image_url: typeof payload?.image_url === "string" ? payload.image_url.trim() : payload?.image_url,
        price: Number.isFinite(parsedPrice) ? parsedPrice : payload?.price,
        mrp: Number.isFinite(parsedMrp) ? parsedMrp : payload?.mrp,
        originalPrice:
            Number.isFinite(parsedOriginalPrice) && parsedOriginalPrice >= 0
                ? parsedOriginalPrice
                : payload?.originalPrice,
        discount_percent:
            Number.isFinite(parsedDiscountPercent) && parsedDiscountPercent >= 0
                ? parsedDiscountPercent
                : payload?.discount_percent,
        stock: Number.isFinite(parsedStock) ? parsedStock : payload?.stock,
        publisher: typeof payload?.publisher === "string" ? payload.publisher.trim() : payload?.publisher,
        publication_year:
            payload?.publication_year !== undefined && payload?.publication_year !== null && payload?.publication_year !== ""
                ? Number(payload.publication_year)
                : payload?.publication_year,
        dimensions: typeof payload?.dimensions === "string" ? payload.dimensions.trim() : payload?.dimensions,
        demo: typeof payload?.demo === "string" ? payload.demo.trim() : payload?.demo,
    };
};

export const updateSellerProduct = async (productId, payload = {}) => {
    const headers = getAuthHeaders();
    const normalized = normalizeSellerProductUpdatePayload(payload);

    const name = normalized?.name || "";
    if (!name || !name.toString().trim()) {
        throw new Error("Product name is required");
    }

    const originalPrice = Number(normalized?.originalPrice ?? normalized?.mrp ?? normalized?.price);
    if (!Number.isFinite(originalPrice) || originalPrice < 0) {
        throw new Error("Original price must be a valid number");
    }

    const endpoints = [`/books/me/${productId}`, `/books/${productId}`];
    const payloadCandidates = [
        {
            name: normalized.name,
            description: normalized.description,
            image_url: normalized.image_url,
            publisher: normalized.publisher,
            publication_year: normalized.publication_year,
            dimensions: normalized.dimensions,
            demo: normalized.demo,
            categoryId: normalized.categoryId,
            author_id: normalized.author_id,
            stock: normalized.stock,
            originalPrice: normalized.originalPrice ?? normalized.mrp ?? normalized.price,
            discount_percent: normalized.discount_percent,
        }
    ];

    let lastError = null;

    for (const endpoint of endpoints) {
        for (const body of payloadCandidates) {
            try {
                return await apiRequest(endpoint, {
                    method: "PATCH",
                    headers,
                    body,
                });
            } catch (error) {
                lastError = error;
            }
        }
    }

    throw lastError || new Error("Failed to update product");
};

export const getSellerOrders = () => apiRequest("/seller/orders");

export const updateSellerOrderStatus = (orderId, status) => {
    return apiRequest(`/seller/orders/${orderId}/status`, {
        method: "PATCH",
        body: { status },
    });
};

export const getMySellerRequestStatus = () => {
    return apiRequest("/seller-requests/me/status", {
        headers: getAuthHeaders(),
    });
};

const normalizeSellerRequestPayload = (payload = {}) => ({
    logo_url: typeof payload.logo_url === "string" ? payload.logo_url.trim() : payload.logo_url,
    username: typeof payload.username === "string" ? payload.username.trim() : payload.username,
    shop_name: typeof payload.shop_name === "string" ? payload.shop_name.trim() : payload.shop_name,
    description: typeof payload.description === "string" ? payload.description.trim() : payload.description,
    contact_email:
        typeof payload.contact_email === "string" ? payload.contact_email.trim() : payload.contact_email,
    contact_phone:
        typeof payload.contact_phone === "string" ? payload.contact_phone.trim() : payload.contact_phone,
    address: typeof payload.address === "string" ? payload.address.trim() : payload.address,
});

const validateSellerRequestPayload = (payload = {}) => {
    const errors = [];
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (typeof payload.username !== "string" || !payload.username) {
        errors.push("Username is required");
    } else if (payload.username.length < 3 || payload.username.length > 80) {
        errors.push("Username must be between 3 and 80 characters");
    }

    if (typeof payload.shop_name !== "string" || !payload.shop_name) {
        errors.push("Shop name is required");
    } else if (payload.shop_name.length > 120) {
        errors.push("Shop name must be at most 120 characters");
    }

    if (typeof payload.contact_email !== "string" || !payload.contact_email) {
        errors.push("Contact email is required");
    } else if (!emailRegex.test(payload.contact_email)) {
        errors.push("Contact email must be a valid email address");
    }

    if (typeof payload.contact_phone !== "string" || !payload.contact_phone) {
        errors.push("Contact phone is required");
    } else if (payload.contact_phone.length > 20) {
        errors.push("Contact phone must be at most 20 characters");
    }

    if (typeof payload.address !== "string" || !payload.address) {
        errors.push("Address is required");
    } else if (payload.address.length > 255) {
        errors.push("Address must be at most 255 characters");
    }

    if (errors.length > 0) {
        throw new Error(errors[0]);
    }
};

export const createSellerRequest = (payload) => {
    const normalizedPayload = normalizeSellerRequestPayload(payload);
    validateSellerRequestPayload(normalizedPayload);

    return apiRequest("/seller-requests", {
        method: "POST",
        headers: getAuthHeaders(),
        body: normalizedPayload,
    });
};

export const approveSellerRequest = (requestId) => {
    return apiRequest(`/seller-requests/${requestId}/approve`, {
        method: "PATCH",
        headers: getAuthHeaders(),
    });
};

export const rejectSellerRequest = (requestId) => {
    return apiRequest(`/seller-requests/${requestId}/reject`, {
        method: "PATCH",
        headers: getAuthHeaders(),
    });
};

export const getSellerRequestDetailForAdmin = (requestId) => {
    return apiRequest(`/seller-requests/admin/${requestId}`, {
        headers: getAuthHeaders(),
    });
};

const extractList = (payload) => {
    if (Array.isArray(payload)) return payload;

    const candidates = [
        payload?.data,
        payload?.items,
        payload?.list,
        payload?.rows,
        payload?.content,
        payload?.results,
        payload?.requests,
        payload?.sellerRequests,
        payload?.data?.items,
        payload?.data?.list,
        payload?.data?.rows,
        payload?.data?.content,
        payload?.data?.results,
        payload?.data?.requests,
        payload?.data?.sellerRequests,
        payload?.data?.data,
    ];

    for (const candidate of candidates) {
        if (Array.isArray(candidate)) {
            return candidate;
        }
    }

    return [];
};

const normalizeStatus = (item = {}) => {
    const source = item?.request || item?.sellerRequest || item?.storeRequest || item;

    return (
        source?.status ||
        source?.request_status ||
        source?.requestStatus ||
        source?.approval_status ||
        source?.approvalStatus ||
        source?.state ||
        source?.store?.status ||
        ""
    )
        .toString()
        .trim()
        .toLowerCase();
};

export const getSellerRequestsForAdmin = async () => {
    const headers = getAuthHeaders();
    const candidates = [
        "/seller-requests/admin?status=pending",
        "/seller-requests/admin",
        "/admin/seller-requests/pending",
        "/admin/seller-requests?status=pending",
        "/admin/seller-requests",
        "/admin/store-requests?status=pending",
        "/admin/store-requests",
        "/seller-requests/pending",
        "/seller-requests?status=pending",
        "/seller-requests",
        "/admin/stores?status=pending",
        "/admin/stores",
    ];

    let lastError = null;

    for (const endpoint of candidates) {
        try {
            const response = await apiRequest(endpoint, { headers });
            const items = extractList(response);

            if (items.length > 0) {
                const pendingItems = items.filter((item) => normalizeStatus(item) === "pending");
                return pendingItems.length > 0 ? pendingItems : items;
            }
        } catch (error) {
            lastError = error;
            const message = (error?.message || "").toLowerCase();
            const isAuthError = /401|403|unauthorized|forbidden|token|login/.test(message);
            if (isAuthError) {
                throw error;
            }

            // Try next candidate endpoint.
        }
    }

    if (lastError) {
        throw lastError;
    }

    return [];
};
