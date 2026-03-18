'use client'
import ProductDescription from "@/components/ProductDescription";
import ProductDetails from "@/components/ProductDetails";
import Loading from "@/components/Loading";
import { getProductById } from "@/lib/api/product";
import { getPublicShopByUserId } from "@/lib/api/shop";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

export default function Product() {

    const { productId } = useParams();
    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchProduct = async () => {
        if (!productId) return;

        try {
            const payload = await getProductById(productId);
            const sellerUserId = payload?.store?.userId;

            if (sellerUserId) {
                try {
                    const shop = await getPublicShopByUserId(sellerUserId);
                    setProduct({
                        ...payload,
                        store: {
                            ...payload.store,
                            ...shop,
                            userId: shop.userId || payload.store?.userId || "",
                        },
                    });
                    return;
                } catch {
                    // Fall back to product payload when shop endpoint is unavailable.
                }
            }

            setProduct(payload);
        } catch (error) {
            toast.error(error.message || "Failed to fetch product");
            setProduct(null);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        setLoading(true);
        fetchProduct()
        scrollTo(0, 0)
    }, [productId]);

    if (loading) return <Loading />

    return (
        <div className="mx-6">
            <div className="max-w-7xl mx-auto">

                {/* Breadcrums */}
                <div className="  text-gray-600 text-sm mt-8 mb-5">
                    Home / Products / {product?.category}
                </div>

                {/* Product Details */}
                {product && (<ProductDetails product={product} />)}

                {/* Description & Reviews */}
                {product && (<ProductDescription product={product} />)}
            </div>
        </div>
    );
}