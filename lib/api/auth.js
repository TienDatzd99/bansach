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

export const login = (payload) => {
    return apiRequest("/auth/login", {
        method: "POST",
        body: payload,
    });
};

export const register = (payload) => {
    return apiRequest("/auth/register", {
        method: "POST",
        body: payload,
    });
};

export const googleLoginUrl = () => {
    const apiBase = (process.env.NEXT_PUBLIC_API_BASE_URL || "").replace(/\/$/, "");
    return `${apiBase}/auth/google`;
};

export const getAuthMe = () => {
    return apiRequest("/auth/me", {
        headers: getAuthHeaders(),
    });
};
