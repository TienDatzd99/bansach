'use client'
import { setCartState } from "@/lib/features/cart/cartSlice";
import { addCartItem, getMyCart, mapCartPayloadToState, removeCartItem, updateCartItemQuantity } from "@/lib/api/cart";
import { getAuthSession } from "@/lib/auth/session";
import toast from "react-hot-toast";
import { useDispatch, useSelector } from "react-redux";

const Counter = ({ productId, maxQuantity = Number.POSITIVE_INFINITY, sellerUserId = null }) => {

    const { cartItems, cartItemIds } = useSelector(state => state.cart);

    const dispatch = useDispatch();

    const currentUserId = String(getAuthSession()?.user?.id ?? "").trim();
    const ownerUserId = String(sellerUserId ?? "").trim();
    const isOwnProduct = Boolean(currentUserId && ownerUserId && currentUserId === ownerUserId);

    const syncCart = async () => {
        const payload = await getMyCart();
        dispatch(setCartState(mapCartPayloadToState(payload)));
    }

    const addToCartHandler = async () => {
        const quantity = Number(cartItems[productId] || 0)
        const cartItemId = cartItemIds[productId]
        const max = Number(maxQuantity)

        if (isOwnProduct) {
            throw new Error("You cannot buy your own book")
        }

        if (Number.isFinite(max) && max > 0 && quantity >= max) {
            throw new Error(`Only ${max} item(s) available in stock`)
        }

        if (quantity > 0 && cartItemId) {
            await updateCartItemQuantity(cartItemId, quantity + 1)
        } else {
            await addCartItem(productId, 1)
        }

        await syncCart()
    }

    const removeFromCartHandler = async () => {
        const quantity = Number(cartItems[productId] || 0)
        const cartItemId = cartItemIds[productId]

        if (quantity <= 0) return

        if (!cartItemId) {
            await syncCart()
            return
        }

        if (quantity === 1) {
            await removeCartItem(cartItemId)
        } else {
            await updateCartItemQuantity(cartItemId, quantity - 1)
        }

        await syncCart()
    }

    const currentQty = Number(cartItems[productId] || 0)
    const reachedMax = Number.isFinite(Number(maxQuantity)) && Number(maxQuantity) > 0 && currentQty >= Number(maxQuantity)
    const disableIncrease = reachedMax || isOwnProduct

    return (
        <div className="inline-flex items-center gap-1 sm:gap-3 px-3 py-1 rounded border border-slate-200 max-sm:text-sm text-slate-600">
            <button onClick={() => toast.promise(removeFromCartHandler(), { loading: 'Updating cart...', error: (err) => err.message || 'Failed to update cart' })} className="p-1 select-none">-</button>
            <p className="p-1">{cartItems[productId]}</p>
            <button
                disabled={disableIncrease}
                onClick={() => toast.promise(addToCartHandler(), { loading: 'Updating cart...', error: (err) => err.message || 'Failed to update cart' })}
                className="p-1 select-none disabled:opacity-40 disabled:cursor-not-allowed"
            >+
            </button>
        </div>
    )
}

export default Counter