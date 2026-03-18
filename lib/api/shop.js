import { apiRequest } from "./client";
import { normalizeBookToProduct } from "./product";

const FALLBACK_SHOP_LOGO =
    "https://images.unsplash.com/photo-1542206395-9feb3edaa68d?auto=format&fit=crop&w=200&q=80";

const toArray = (value) => (Array.isArray(value) ? value : []);

const pickFirst = (...values) => {
    for (const value of values) {
        if (typeof value === "string" && value.trim()) return value.trim();
    }
    return "";
};

const pickNumber = (...values) => {
    for (const value of values) {
        const n = Number(value);
        if (Number.isFinite(n) && n > 0) return n;
    }
    return null;
};

const extractShopSource = (payload = {}) => {
    if (payload?.data && !Array.isArray(payload.data)) return payload.data;
    if (payload?.shop && typeof payload.shop === "object") return payload.shop;
    return payload;
};

const extractBooks = (payload = {}) => {
    if (Array.isArray(payload)) return payload;
    const candidates = [
        payload?.data,
        payload?.items,
        payload?.books,
        payload?.results,
        payload?.data?.items,
        payload?.data?.books,
    ];
    for (const candidate of candidates) {
        if (Array.isArray(candidate)) return candidate;
    }
    return [];
};

export const normalizeShop = (payload = {}, fallbackUserId = null) => {
    const source = extractShopSource(payload);
    const userId = pickNumber(
        source?.userId,
        source?.user_id,
        source?.ownerId,
        source?.owner_id,
        source?.sellerId,
        source?.seller_id,
        fallbackUserId,
    );

    return {
        userId: userId ? String(userId) : "",
        name: pickFirst(source?.shop_name, source?.name, source?.title, source?.displayName) || "Book Store",
        description: pickFirst(source?.description, source?.bio),
        logo: pickFirst(source?.logo_url, source?.logo, source?.avatar, source?.image) || FALLBACK_SHOP_LOGO,
        email: pickFirst(source?.contact_email, source?.email),
        address: pickFirst(source?.address),
        username: pickFirst(source?.username),
    };
};

export const getPublicShopByUserId = async (userId) => {
    const response = await apiRequest(`/shops/${userId}`);
    return normalizeShop(response, userId);
};

export const getPublicShopBooksByUserId = async (userId, { page = 1, limit = 12 } = {}) => {
    const response = await apiRequest(`/shops/${userId}/books?page=${page}&limit=${limit}`);
    const books = extractBooks(response).map(normalizeBookToProduct);

    const metaSource = response?.data && !Array.isArray(response.data) ? response.data : response;
    const total = Number(metaSource?.total ?? metaSource?.totalItems ?? metaSource?.count ?? books.length) || books.length;
    const currentPage = Number(metaSource?.page ?? metaSource?.currentPage ?? page) || page;
    const pageSize = Number(metaSource?.limit ?? metaSource?.size ?? limit) || limit;

    return {
        data: books,
        total,
        page: currentPage,
        limit: pageSize,
        totalPages: Math.max(1, Math.ceil(total / Math.max(1, pageSize))),
    };
};

export const getMyShop = async () => {
    const response = await apiRequest("/shops/me");
    return normalizeShop(response);
};

export const createMyShop = async (payload) => {
    const response = await apiRequest("/shops", {
        method: "POST",
        body: payload,
    });
    return normalizeShop(response);
};

export const updateMyShop = async (payload) => {
    const response = await apiRequest("/shops/me", {
        method: "PATCH",
        body: payload,
    });
    return normalizeShop(response);
};