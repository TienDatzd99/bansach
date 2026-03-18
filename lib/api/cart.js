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

const asArray = (value) => (Array.isArray(value) ? value : []);

const toPositiveInt = (value) => {
    const parsed = Number.parseInt(String(value ?? ""), 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const extractCartItems = (payload) => {
    if (Array.isArray(payload?.items)) return payload.items;
    if (Array.isArray(payload?.data?.items)) return payload.data.items;
    if (Array.isArray(payload?.cart?.items)) return payload.cart.items;
    if (Array.isArray(payload?.data?.cart?.items)) return payload.data.cart.items;
    if (Array.isArray(payload?.cartItems)) return payload.cartItems;
    if (Array.isArray(payload?.data?.cartItems)) return payload.data.cartItems;
    return [];
};

const extractProductId = (item = {}) => {
    return (
        item?.productId ||
        item?.product_id ||
        item?.bookId ||
        item?.book_id ||
        item?.product?.id ||
        item?.book?.id ||
        ""
    );
};

const extractCartItemId = (item = {}) => {
    return item?.id || item?._id || item?.cartItemId || item?.itemId || "";
};

const extractQuantity = (item = {}) => {
    const quantity = Number(item?.quantity ?? item?.qty ?? item?.count ?? 0);
    return Number.isFinite(quantity) && quantity > 0 ? quantity : 0;
};

export const mapCartPayloadToState = (payload = {}) => {
    const items = asArray(extractCartItems(payload));
    const cartItems = {};
    const cartItemIds = {};
    let total = 0;

    items.forEach((item) => {
        const productId = String(extractProductId(item) || "");
        if (!productId) return;

        const quantity = extractQuantity(item);
        cartItems[productId] = quantity;
        total += quantity;

        const cartItemId = extractCartItemId(item);
        if (cartItemId) {
            cartItemIds[productId] = String(cartItemId);
        }
    });

    return {
        cartItems,
        cartItemIds,
        total,
    };
};

export const getMyCart = () => {
    return apiRequest("/carts/me", {
        headers: getAuthHeaders(),
    });
};

export const addCartItem = async (productId, quantity = 1) => {
    const headers = getAuthHeaders();
    const bookId = toPositiveInt(productId);
    const safeQuantity = toPositiveInt(quantity);

    if (!bookId) {
        throw new Error("Invalid book id");
    }

    if (!safeQuantity) {
        throw new Error("Invalid quantity");
    }

    const candidates = [
        { book_id: bookId, quantity: safeQuantity },
        { bookId: bookId, quantity: safeQuantity },
        { product_id: bookId, quantity: safeQuantity },
        { productId: bookId, quantity: safeQuantity },
    ];

    let lastError = null;

    for (const body of candidates) {
        try {
            return await apiRequest("/carts/items", {
                method: "POST",
                headers,
                body,
            });
        } catch (error) {
            lastError = error;
        }
    }

    throw lastError || new Error("Failed to add item to cart");
};

export const updateCartItemQuantity = (itemId, quantity) => {
    const safeQuantity = toPositiveInt(quantity);
    if (!safeQuantity) {
        throw new Error("Invalid quantity");
    }

    return apiRequest(`/carts/items/${itemId}`, {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: { quantity: safeQuantity },
    });
};

export const removeCartItem = (itemId) => {
    return apiRequest(`/carts/items/${itemId}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
    });
};

export const clearMyCart = () => {
    return apiRequest("/carts/me/clear", {
        method: "DELETE",
        headers: getAuthHeaders(),
    });
};
