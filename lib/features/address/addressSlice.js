import { createSlice } from '@reduxjs/toolkit'

const addressSlice = createSlice({
    name: 'address',
    initialState: {
        list: [],
        loading: false,
        error: null,
    },
    reducers: {
        setAddresses: (state, action) => {
            state.list = Array.isArray(action.payload) ? action.payload : []
            state.error = null
        },
        addAddress: (state, action) => {
            const newAddress = action.payload
            // Clear other addresses' default flag if this is default
            if (newAddress?.is_default || newAddress?.isDefault) {
                state.list = state.list.map((item) => ({
                    ...item,
                    is_default: false,
                    isDefault: false,
                }))
            }
            state.list.push(newAddress)
            state.error = null
        },
        updateAddress: (state, action) => {
            const updatedAddress = action.payload
            const index = state.list.findIndex((item) => item?.id === updatedAddress?.id)
            if (index !== -1) {
                // Clear other addresses' default flag if this is default
                if (updatedAddress?.is_default || updatedAddress?.isDefault) {
                    state.list = state.list.map((item) => ({
                        ...item,
                        is_default: false,
                        isDefault: false,
                    }))
                }
                state.list[index] = updatedAddress
            }
            state.error = null
        },
        removeAddress: (state, action) => {
            state.list = state.list.filter((item) => item?.id !== action.payload)
            state.error = null
        },
        setLoading: (state, action) => {
            state.loading = action.payload
        },
        setError: (state, action) => {
            state.error = action.payload
        },
    }
})

export const { setAddresses, addAddress, updateAddress, removeAddress, setLoading, setError } = addressSlice.actions

export default addressSlice.reducer