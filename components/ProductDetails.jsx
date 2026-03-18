'use client'

import { setCartState } from "@/lib/features/cart/cartSlice";
import { addCartItem, getMyCart, mapCartPayloadToState } from "@/lib/api/cart";
import { getAuthSession } from "@/lib/auth/session";
import { StarIcon, TagIcon, EarthIcon, CreditCardIcon, UserIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Image from "next/image";
import Counter from "./Counter";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";

const ProductDetails = ({ product }) => {

    const productId = product.id;
    const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || '$';

    const cart = useSelector(state => state.cart.cartItems);
    const dispatch = useDispatch();

    const router = useRouter()

    const [mainImage, setMainImage] = useState(product.images[0]);

    const addToCartHandler = async () => {
        if (isOwnProduct) {
            throw new Error("You cannot buy your own book")
        }

        const stock = Number(product?.stock ?? product?.stock_quantity ?? 0)
        const currentInCart = Number(cart?.[productId] || 0)

        if (stock <= 0) {
            throw new Error("Out of stock")
        }

        if (currentInCart >= stock) {
            throw new Error(`Only ${stock} item(s) available in stock`)
        }

        await addCartItem(productId, 1)
        const payload = await getMyCart()
        dispatch(setCartState(mapCartPayloadToState(payload)))

        return true
    }

    const ratingList = Array.isArray(product.rating) ? product.rating : [];
    const averageRating = ratingList.length > 0
        ? ratingList.reduce((acc, item) => acc + item.rating, 0) / ratingList.length
        : 0;
    const soldCount = Number(product?.luot_ban ?? product?.luotBan ?? product?.sold ?? 0) || 0;
    const stock = Number(product?.stock ?? product?.stock_quantity ?? 0)
    const isOutOfStock = stock <= 0
    const currentUserId = String(getAuthSession()?.user?.id ?? "").trim()
    const sellerUserId = String(product?.store?.userId ?? product?.seller_user_id ?? "").trim()
    const isOwnProduct = Boolean(currentUserId && sellerUserId && currentUserId === sellerUserId)
    const price = Number(product?.price || 0)
    const mrp = Number(product?.mrp || 0)
    const hasDiscount = mrp > 0 && price >= 0 && mrp > price
    const savePercent = hasDiscount ? Math.round(((mrp - price) / mrp) * 100) : 0
    
    return (
        <div className="flex max-lg:flex-col gap-12">
            <div className="flex max-sm:flex-col-reverse gap-3">
                <div className="flex sm:flex-col gap-3">
                    {product.images.map((image, index) => (
                        <div key={index} onClick={() => setMainImage(product.images[index])} className="bg-slate-100 flex items-center justify-center size-26 rounded-lg group cursor-pointer">
                            <Image src={image} className="group-hover:scale-103 group-active:scale-95 transition" alt="" width={45} height={45} />
                        </div>
                    ))}
                </div>
                <div className="flex justify-center items-center h-100 sm:size-113 bg-slate-100 rounded-lg ">
                    <Image src={mainImage} alt="" width={250} height={250} />
                </div>
            </div>
            <div className="flex-1">
                <h1 className="text-3xl font-semibold text-slate-800">{product.name}</h1>
                <div className='flex items-center mt-2'>
                    {Array(5).fill('').map((_, index) => (
                        <StarIcon key={index} size={14} className='text-transparent mt-0.5' fill={averageRating >= index + 1 ? "#00C950" : "#D1D5DB"} />
                    ))}
                    <p className="text-sm ml-3 text-slate-500">{ratingList.length} Reviews</p>
                </div>
                <p className="text-sm mt-2 text-slate-500">Sold: <span className="font-medium text-slate-700">{soldCount}</span> books</p>
                <div className="flex items-start my-6 gap-3 text-2xl font-semibold text-slate-800">
                    <p> {currency}{price} </p>
                    {hasDiscount && <p className="text-xl text-slate-500 line-through">{currency}{mrp}</p>}
                </div>
                {hasDiscount && (
                    <div className="flex items-center gap-2 text-slate-500">
                        <TagIcon size={14} />
                        <p>Save {savePercent}% right now</p>
                    </div>
                )}
                <div className="flex items-end gap-5 mt-10">
                    {
                        cart[productId] && (
                            <div className="flex flex-col gap-3">
                                <p className="text-lg text-slate-800 font-semibold">Quantity</p>
                                <Counter productId={productId} maxQuantity={stock} sellerUserId={sellerUserId} />
                            </div>
                        )
                    }
                    <button
                        disabled={!cart[productId] && (isOutOfStock || isOwnProduct)}
                        onClick={() => !cart[productId] ? toast.promise(addToCartHandler(), { loading: 'Adding to cart...', success: 'Added to cart', error: (err) => err.message || 'Failed to add to cart' }) : router.push('/cart')}
                        className="bg-slate-800 text-white px-10 py-3 text-sm font-medium rounded hover:bg-slate-900 active:scale-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {!cart[productId] ? 'Add to Cart' : 'View Cart'}
                    </button>
                </div>
                {isOwnProduct && <p className="mt-3 text-sm text-amber-600">You cannot buy your own book.</p>}
                {isOutOfStock && <p className="mt-3 text-sm text-red-500">Out of stock</p>}
                <hr className="border-gray-300 my-5" />
                <div className="flex flex-col gap-4 text-slate-500">
                    <p className="flex gap-3"> <EarthIcon className="text-slate-400" /> Free shipping worldwide </p>
                    <p className="flex gap-3"> <CreditCardIcon className="text-slate-400" /> 100% Secured Payment </p>
                    <p className="flex gap-3"> <UserIcon className="text-slate-400" /> Trusted by top brands </p>
                </div>

            </div>
        </div>
    )
}

export default ProductDetails