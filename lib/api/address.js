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

const INVALID_TEXT_PATTERNS = [/^unknown(\s+\w+)*$/i, /^n\/?a$/i, /^null$/i, /^undefined$/i];

const sanitizeText = (value) => {
    if (value === undefined || value === null) {
        return "";
    }

    if (typeof value === "string") {
        const trimmed = value.trim();
        if (!trimmed) {
            return "";
        }

        if (INVALID_TEXT_PATTERNS.some((pattern) => pattern.test(trimmed))) {
            return "";
        }

        return trimmed;
    }

    if (typeof value === "object") {
        const textFromObject = sanitizeText(
            value?.name ?? value?.label ?? value?.title ?? value?.full_name ?? value?.fullName ?? value?.value
        );
        return textFromObject;
    }

    return "";
};

const pickFirst = (...values) => {
    for (const value of values) {
        const normalized = sanitizeText(value);
        if (normalized) {
            return normalized;
        }
    }

    return "";
};

const normalizeAddress = (item = {}) => {
    return {
        id: item?.id ?? item?.address_id ?? item?.addressId,
        full_name: pickFirst(item?.full_name, item?.fullName, item?.recipient_name, item?.recipientName, item?.name),
        phone: pickFirst(item?.phone, item?.phone_number, item?.phoneNumber),
        city: pickFirst(item?.city, item?.city_name, item?.province, item?.state),
        district: pickFirst(item?.district, item?.district_name, item?.quan),
        ward: pickFirst(item?.ward, item?.ward_name, item?.phuong),
        address_line: pickFirst(item?.address_line, item?.addressLine, item?.street, item?.address),
        is_default: Boolean(item?.is_default ?? item?.isDefault ?? item?.default ?? item?.is_default_address ?? item?.isDefaultAddress),
        address_type: pickFirst(item?.address_type, item?.addressType, item?.type) || "home",
        created_at: item?.created_at || item?.createdAt,
        updated_at: item?.updated_at || item?.updatedAt,
    };
};

/**
 * Get all addresses for the current user
 */
export const getMyAddresses = async () => {
    try {
        const payload = await apiRequest("/addresses/me", {
            method: "GET",
            headers: getAuthHeaders(),
        });

        const addresses = Array.isArray(payload)
            ? payload
            : Array.isArray(payload?.data)
                ? payload.data
                : Array.isArray(payload?.data?.addresses)
                    ? payload.data.addresses
                    : Array.isArray(payload?.addresses)
                        ? payload.addresses
                        : [];

        return addresses.map(normalizeAddress).filter((item) => item?.id);
    } catch (error) {
        console.error("Failed to fetch addresses:", error);
        return [];
    }
};

/**
 * Create a new address
 */
export const createAddress = async (addressData) => {
    try {
        const payload = {
            full_name: addressData.full_name || addressData.recipientName,
            phone: addressData.phone,
            city: addressData.city,
            district: addressData.district,
            ward: addressData.ward,
            address_line: addressData.address_line || addressData.street,
            is_default: Boolean(addressData.is_default ?? addressData.isDefault),
            address_type: addressData.address_type || addressData.addressType || "home",
        };

        const response = await apiRequest("/addresses/me", {
            method: "POST",
            headers: getAuthHeaders(),
            body: payload,
        });

        const normalized = normalizeAddress(response?.data || response);
        return normalized;
    } catch (error) {
        const errorMessage = error?.message || (typeof error === 'string' ? error : 'Failed to create address');
        console.error("Failed to create address:", errorMessage);
        
        if (error && typeof error === 'object') {
            console.error("Error details:", {
                message: error.message,
                status: error.status,
                payload: error.payload,
                url: error.url,
            });
        }
        
        throw error;
    }
};

/**
 * Update an address
 */
export const updateAddress = async (addressId, addressData) => {
    try {
        const payload = {
            full_name: addressData.full_name || addressData.recipientName,
            phone: addressData.phone,
            city: addressData.city,
            district: addressData.district,
            ward: addressData.ward,
            address_line: addressData.address_line || addressData.street,
            is_default: Boolean(addressData.is_default ?? addressData.isDefault),
            address_type: addressData.address_type || addressData.addressType || "home",
        };

        const response = await apiRequest(`/addresses/me/${addressId}`, {
            method: "PATCH",
            headers: getAuthHeaders(),
            body: payload,
        });

        return normalizeAddress(response?.data || response);
    } catch (error) {
        console.error("Failed to update address:", error);
        throw error;
    }
};

/**
 * Set an address as default
 */
export const setDefaultAddress = async (addressId) => {
    try {
        const response = await apiRequest(`/addresses/me/${addressId}/default`, {
            method: "PATCH",
            headers: getAuthHeaders(),
        });

        return normalizeAddress(response?.data || response);
    } catch (error) {
        console.error("Failed to set default address:", error);
        throw error;
    }
};

/**
 * Delete an address
 */
export const deleteAddress = async (addressId) => {
    try {
        await apiRequest(`/addresses/me/${addressId}`, {
            method: "DELETE",
            headers: getAuthHeaders(),
        });

        return true;
    } catch (error) {
        console.error("Failed to delete address:", error);
        throw error;
    }
};
