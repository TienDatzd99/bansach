const AUTH_SESSION_KEY = "gocart_auth_session";

const isBrowser = () => typeof window !== "undefined";

const safeJsonParse = (value) => {
    try {
        return JSON.parse(value);
    } catch {
        return null;
    }
};

const toDisplayName = (user = {}) => {
    if (!user || typeof user !== "object") return "User";

    const fullName = user.full_name || user.fullName || user.name;
    if (typeof fullName === "string" && fullName.trim()) return fullName.trim();

    const firstName = user.first_name || user.firstName || "";
    const lastName = user.last_name || user.lastName || "";
    const joined = `${firstName} ${lastName}`.trim();
    if (joined) return joined;

    if (typeof user.email === "string" && user.email.includes("@")) {
        return user.email.split("@")[0];
    }

    return "User";
};

const extractUser = (payload = {}) => {
    const sourceUser =
        payload?.user ||
        payload?.data?.user ||
        payload?.profile ||
        payload?.data?.profile ||
        payload?.account ||
        payload?.data?.account ||
        {};

    const roleFromPayload =
        payload?.role ||
        payload?.user_role ||
        payload?.userRole ||
        payload?.data?.role ||
        payload?.data?.user_role ||
        payload?.data?.userRole ||
        payload?.data?.account_type ||
        payload?.data?.accountType ||
        "";

    const rolesFromPayload =
        sourceUser?.roles ||
        payload?.roles ||
        payload?.data?.roles ||
        [];

    return {
        ...sourceUser,
        role: sourceUser?.role || sourceUser?.user_role || roleFromPayload || "",
        roles: Array.isArray(rolesFromPayload) ? rolesFromPayload : [],
        is_admin:
            sourceUser?.is_admin ??
            sourceUser?.isAdmin ??
            payload?.is_admin ??
            payload?.isAdmin ??
            payload?.data?.is_admin ??
            payload?.data?.isAdmin ??
            false,
        name: toDisplayName(sourceUser),
    };
};

const resolveUserRole = (user = {}) => {
    if (!user || typeof user !== "object") return "";

    const normalizedRoles = Array.isArray(user.roles)
        ? user.roles
            .map((item) => item?.toString().trim().toLowerCase())
            .filter(Boolean)
        : [];

    if (normalizedRoles.includes("role_admin")) return "admin";
    if (normalizedRoles.includes("admin")) return "admin";
    if (normalizedRoles.some((item) => item.includes("admin"))) return "admin";

    const role =
        user.role ||
        user.user_role ||
        user.userRole ||
        user.type ||
        user.account_type ||
        user.accountType ||
        "";

    return role.toString().trim().toLowerCase();
};

export const extractAuthSession = (payload = {}) => {
    const accessToken =
        payload?.access_token ||
        payload?.accessToken ||
        payload?.token ||
        payload?.data?.access_token ||
        payload?.data?.accessToken ||
        payload?.data?.token ||
        "";

    return {
        accessToken,
        user: extractUser(payload),
    };
};

export const isAdminSession = (session = null) => {
    const user = session?.user || {};
    const role = resolveUserRole(user);
    const roles = Array.isArray(user?.roles)
        ? user.roles.map((item) => item?.toString().trim().toLowerCase())
        : [];
    const explicitAdmin = Boolean(
        user?.is_admin === true ||
        user?.isAdmin === true ||
        session?.is_admin === true ||
        session?.isAdmin === true ||
        roles.includes("role_admin") ||
        roles.includes("admin") ||
        roles.some((item) => item.includes("admin"))
    );

    if (explicitAdmin) return true;
    if (!role) return false;

    return role === "admin" || role === "super_admin" || role.includes("admin");
};

export const saveAuthSession = (session) => {
    if (!isBrowser()) return;
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session || {}));
};

export const getAuthSession = () => {
    if (!isBrowser()) return null;
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    return safeJsonParse(raw);
};

export const clearAuthSession = () => {
    if (!isBrowser()) return;
    localStorage.removeItem(AUTH_SESSION_KEY);
};
