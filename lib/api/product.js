import { apiRequest } from "./client";

const FALLBACK_PRODUCT_IMAGE = "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=900&q=80";
const FALLBACK_AVATAR = "https://images.unsplash.com/photo-1542206395-9feb3edaa68d?auto=format&fit=crop&w=200&q=80";

const parseNumber = (value, defaultValue = 0) => {
	const n = Number(value);
	return Number.isFinite(n) ? n : defaultValue;
};

const asNonEmptyString = (value) => {
	if (typeof value !== "string") return "";
	return value.trim();
};

const normalizeCategory = (value) => {
	if (typeof value === "string" && value.trim()) {
		return value.trim();
	}

	if (value && typeof value === "object") {
		return (
			asNonEmptyString(value.category_name) ||
			asNonEmptyString(value.name) ||
			asNonEmptyString(value.title) ||
			"Books"
		);
	}

	return "Books";
};

const normalizeImageList = (book) => {
	if (Array.isArray(book?.images) && book.images.length > 0) {
		return book.images.filter(Boolean);
	}

	if (typeof book?.image_url === "string" && book.image_url.trim()) {
		return [book.image_url];
	}

	if (typeof book?.image === "string" && book.image.trim()) {
		return [book.image];
	}

	if (typeof book?.thumbnail === "string" && book.thumbnail.trim()) {
		return [book.thumbnail];
	}

	return [FALLBACK_PRODUCT_IMAGE];
};

const normalizeRating = (book) => {
	const rawRatings = Array.isArray(book?.rating) ? book.rating : Array.isArray(book?.ratings) ? book.ratings : [];
	if (rawRatings.length > 0) return rawRatings;

	const score = parseNumber(book?.averageRating ?? book?.avgRating ?? book?.ratingScore, 0);
	if (!score) return [];

	return [
		{
			rating: score,
			review: "",
			createdAt: book?.updatedAt || book?.createdAt || new Date().toISOString(),
			user: {
				name: "Reader",
				image: FALLBACK_AVATAR,
			},
		},
	];
};

export const normalizeBookToProduct = (book = {}) => {
	const basePrice = parseNumber(book?.price, NaN);
	const explicitSalePrice = parseNumber(
		book?.discounted_price ?? book?.discountedPrice ?? book?.sale_price ?? book?.salePrice ?? book?.final_price ?? book?.finalPrice,
		NaN
	);
	const rawMrp = parseNumber(
		book?.mrp ?? book?.original_price ?? book?.originalPrice ?? book?.list_price ?? book?.listPrice ?? book?.base_price ?? book?.basePrice,
		NaN
	);
	const rawDiscountPercent = parseNumber(book?.discount_percent ?? book?.discountPercent ?? book?.discount, NaN);

	let price = Number.isFinite(basePrice) && basePrice >= 0 ? basePrice : 0;
	let mrp = Number.isFinite(rawMrp) && rawMrp > 0 ? rawMrp : price;

	if (Number.isFinite(explicitSalePrice) && explicitSalePrice >= 0) {
		price = explicitSalePrice;
		if (!(Number.isFinite(rawMrp) && rawMrp > 0) && Number.isFinite(basePrice) && basePrice > 0) {
			mrp = basePrice;
		}
	}

	if (
		!(Number.isFinite(explicitSalePrice) && explicitSalePrice >= 0) &&
		Number.isFinite(rawDiscountPercent) &&
		rawDiscountPercent > 0 &&
		rawDiscountPercent < 100 &&
		Number.isFinite(basePrice) &&
		basePrice > 0
	) {
		// If backend stores original price + discount percent, derive sale price for UI.
		mrp = Number.isFinite(rawMrp) && rawMrp > 0 ? rawMrp : basePrice;
		price = Number((mrp - (mrp * rawDiscountPercent) / 100).toFixed(2));
	}

	const discountPercent =
		Number.isFinite(rawDiscountPercent) && rawDiscountPercent >= 0
			? Number(rawDiscountPercent.toFixed(2))
			: mrp > 0 && mrp > price
			? Number((((mrp - price) / mrp) * 100).toFixed(2))
			: 0;
	const luotBan = parseNumber(book?.luot_ban ?? book?.luotBan ?? book?.sold ?? book?.salesCount, 0);
	const storeUserId =
		book?.store?.userId ??
		book?.store?.user_id ??
		book?.seller_user_id ??
		book?.sellerId ??
		book?.seller_id ??
		book?.userId ??
		book?.user_id ??
		book?.ownerId ??
		book?.owner_id ??
		null;
	const demo1 = book?.demo1 ?? book?.demo_1 ?? book?.demoField1 ?? null;
	const demo2 = book?.demo2 ?? book?.demo_2 ?? book?.demoField2 ?? null;
	const firstName = book?.author?.first_name || book?.author?.firstName || "";
	const lastName = book?.author?.last_name || book?.author?.lastName || "";
	const authorName =
		book?.author?.author_name ||
		book?.authorName ||
		`${firstName} ${lastName}`.trim() ||
		"Unknown Author";

	return {
		id: String(book?.id ?? book?._id ?? ""),
		name: book?.title || book?.name || "Untitled Book",
		price,
		mrp,
		discountPercent,
		publisher: book?.publisher || "",
		publicationYear: Number(book?.publication_year ?? book?.publicationYear ?? 0) || null,
		dimensions: book?.dimensions || "",
		category: normalizeCategory(book?.category),
		description: book?.description || "No description available.",
		images: normalizeImageList(book),
		rating: normalizeRating(book),
		createdAt: book?.createdAt || book?.created_at || new Date().toISOString(),
		updatedAt: book?.updatedAt || book?.updated_at || book?.createdAt || book?.created_at || new Date().toISOString(),
		stock: parseNumber(book?.stock_quantity ?? book?.stock ?? 0, 0),
		luot_ban: luotBan,
		luotBan,
		demo1: demo1,
		demo2: demo2,
		demo: book?.demo ?? null,
		store: {
			userId: storeUserId ? String(storeUserId) : "",
			logo: book?.store?.logo || book?.store?.logo_url || FALLBACK_AVATAR,
			name: book?.store?.shop_name || book?.store?.name || authorName,
			username: book?.store?.username || "book-store",
		},
		author: {
			...(book?.author || {}),
			name: authorName,
		},
	};
};

const extractBooks = (payload) => {
	if (Array.isArray(payload)) return payload;
	if (Array.isArray(payload?.data)) return payload.data;
	if (Array.isArray(payload?.books)) return payload.books;
	if (Array.isArray(payload?.data?.items)) return payload.data.items;
	if (Array.isArray(payload?.data?.books)) return payload.data.books;
	if (Array.isArray(payload?.items)) return payload.items;
	if (Array.isArray(payload?.result)) return payload.result;
	if (Array.isArray(payload?.data?.result)) return payload.data.result;
	return [];
};

export const getProducts = async () => {
	const response = await apiRequest("/books");
	const books = extractBooks(response);
	return books.map(normalizeBookToProduct);
};

export const getProductById = async (productId) => {
	const response = await apiRequest(`/books/${productId}`);

	if (Array.isArray(response)) {
		return normalizeBookToProduct(response[0] || {});
	}

	if (response?.data && !Array.isArray(response.data)) {
		return normalizeBookToProduct(response.data);
	}

	return normalizeBookToProduct(response || {});
};
