import { createSlice } from '@reduxjs/toolkit'

const cartSlice = createSlice({
    name: 'cart',
    initialState: {
        total: 0,
        cartItems: {},
        cartItemIds: {},
    },
    reducers: {
        setCartState: (state, action) => {
            state.total = action.payload?.total || 0
            state.cartItems = action.payload?.cartItems || {}
            state.cartItemIds = action.payload?.cartItemIds || {}
        },
        addToCart: (state, action) => {
            const { productId } = action.payload
            if (state.cartItems[productId]) {
                state.cartItems[productId]++
            } else {
                state.cartItems[productId] = 1
            }
            state.total += 1
        },
        removeFromCart: (state, action) => {
            const { productId } = action.payload
            if (state.cartItems[productId]) {
                state.cartItems[productId]--
                if (state.cartItems[productId] === 0) {
                    delete state.cartItems[productId]
                }
            }
            state.total -= 1
        },
        deleteItemFromCart: (state, action) => {
            const { productId } = action.payload
            state.total -= state.cartItems[productId] ? state.cartItems[productId] : 0
            delete state.cartItems[productId]
            delete state.cartItemIds[productId]
        },
        clearCart: (state) => {
            state.cartItems = {}
            state.cartItemIds = {}
            state.total = 0
        },
    }
})

export const { setCartState, addToCart, removeFromCart, clearCart, deleteItemFromCart } = cartSlice.actions

export default cartSlice.reducer
