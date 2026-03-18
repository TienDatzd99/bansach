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

export const getAdminDashboard = () =>
    apiRequest("/admin/dashboard/summary", { headers: getAuthHeaders() });

export const getAdminStores = () => apiRequest("/admin/stores", { headers: getAuthHeaders() });

export const updateStoreActive = (storeId, isActive) => {
    return apiRequest(`/admin/stores/${storeId}/active`, {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: { isActive },
    });
};

export const approveStore = (storeId, status) => {
    return apiRequest(`/admin/stores/${storeId}/status`, {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: { status },
    });
};

export const getCoupons = () => apiRequest("/admin/coupons", { headers: getAuthHeaders() });

export const addCoupon = (payload) => {
    return apiRequest("/admin/coupons", {
        method: "POST",
        headers: getAuthHeaders(),
        body: payload,
    });
};

export const deleteCoupon = (code) => {
    return apiRequest(`/admin/coupons/${code}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
    });
};
