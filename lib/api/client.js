const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "";

const buildUrl = (path) => {
    if (!path) return API_BASE_URL;
    if (/^https?:\/\//i.test(path)) return path;

    const base = API_BASE_URL.replace(/\/$/, "");
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    return `${base}${cleanPath}`;
};

export async function apiRequest(path, options = {}) {
    const url = buildUrl(path);

    const config = {
        ...options,
        method: options.method || "GET",
        credentials: options.credentials || "include",
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {}),
        },
    };

    if (config.body && typeof config.body !== "string" && !(config.body instanceof FormData)) {
        config.body = JSON.stringify(config.body);
    }

    if (config.body instanceof FormData) {
        delete config.headers["Content-Type"];
    }

    try {
        const response = await fetch(url, config);
        const contentType = response.headers.get("content-type") || "";
        const isJson = contentType.includes("application/json");
        const payload = isJson ? await response.json() : await response.text();

        if (!response.ok) {
            const message =
                (isJson && payload && payload.message) ||
                (typeof payload === "string" ? payload : "Request failed");
            
            const error = new Error(message);
            error.status = response.status;
            error.payload = payload;
            error.url = url;
            
            console.error(`API Error [${response.status}] ${config.method} ${url}:`, {
                message,
                payload,
                status: response.status,
            });
            
            throw error;
        }

        return payload;
    } catch (error) {
        if (error instanceof Error) {
            throw error;
        }
        
        const err = new Error(error?.message || String(error) || "Network request failed");
        console.error("Network error:", err.message);
        throw err;
    }
}
