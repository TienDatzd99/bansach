'use client'
import Banner from "@/components/Banner";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { getProducts } from "@/lib/api/product";
import { setProduct } from "@/lib/features/product/productSlice";
import { clearCart, setCartState } from "@/lib/features/cart/cartSlice";
import { getMyCart, mapCartPayloadToState } from "@/lib/api/cart";
import toast from "react-hot-toast";

export default function PublicLayout({ children }) {
    const dispatch = useDispatch();

    useEffect(() => {
        let isMounted = true;

        const loadBooks = async () => {
            try {
                const products = await getProducts();
                if (isMounted) {
                    dispatch(setProduct(products));
                }
            } catch (error) {
                if (isMounted) {
                    toast.error(error.message || "Failed to load books");
                }
            }
        };

        const loadCart = async () => {
            try {
                const cartPayload = await getMyCart();
                if (!isMounted) return;
                dispatch(setCartState(mapCartPayloadToState(cartPayload)));
            } catch (error) {
                if (!isMounted) return;

                const unauthorized = /login|token|unauthorized|401/i.test(error?.message || "");
                if (unauthorized) {
                    dispatch(clearCart());
                    return;
                }

                toast.error(error.message || "Failed to load cart");
            }
        };

        loadBooks();
        loadCart();

        return () => {
            isMounted = false;
        };
    }, [dispatch]);

    return (
        <>
            <Banner />
            <Navbar />
            {children}
            <Footer />
        </>
    );
}
