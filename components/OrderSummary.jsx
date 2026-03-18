import { PlusIcon, SquarePenIcon, XIcon } from 'lucide-react';
import React, { useState } from 'react'
import AddressModal from './AddressModal';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';
import { checkoutOrder } from '@/lib/api/order';
import { getMyCart, mapCartPayloadToState } from '@/lib/api/cart';
import { setCartState } from '@/lib/features/cart/cartSlice';
import { getAuthSession } from '@/lib/auth/session';
import { useEffect } from 'react';
import { setAddresses } from '@/lib/features/address/addressSlice';
import { getMyAddresses, setDefaultAddress } from '@/lib/api/address';

const safeDisplay = (value) => {
    if (!value || typeof value !== 'string') {
        return '';
    }
    const text = value.trim();
    if (!text || /^unknown(\s+\w+)*$/i.test(text)) {
        return '';
    }
    return text;
};

const isAddressDefault = (address) => Boolean(address?.is_default || address?.isDefault);

const OrderSummary = ({ totalPrice, items }) => {

    const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || '$';

    const router = useRouter();
    const dispatch = useDispatch();

    const addressList = useSelector(state => state.address.list);

    const [paymentMethod, setPaymentMethod] = useState('cod');
    const [selectedAddressId, setSelectedAddressId] = useState(null);
    const [showAddressModal, setShowAddressModal] = useState(false);
    const [showAddressManager, setShowAddressManager] = useState(false);
    const [editingAddress, setEditingAddress] = useState(null);
    const [couponCodeInput, setCouponCodeInput] = useState('');
    const [coupon, setCoupon] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const currentUserId = String(getAuthSession()?.user?.id ?? '').trim();

    // Fetch addresses on mount
    useEffect(() => {
        const fetchAddresses = async () => {
            try {
                const addresses = await getMyAddresses();
                dispatch(setAddresses(addresses));

                // Auto-select default address
                if (!selectedAddressId && addresses?.length > 0) {
                    const defaultAddress = addresses.find((item) => item?.is_default || item?.isDefault);
                    if (defaultAddress) {
                        setSelectedAddressId(defaultAddress.id);
                    } else {
                        setSelectedAddressId(addresses[0].id);
                    }
                }
            } catch (error) {
                console.error('Failed to fetch addresses:', error);
            }
        }

        fetchAddresses();
    }, [dispatch, selectedAddressId]);

    useEffect(() => {
        if (!selectedAddressId && addressList.length > 0) {
            const defaultAddress = addressList.find((item) => item?.is_default || item?.isDefault);
            setSelectedAddressId(defaultAddress?.id || addressList[0]?.id || null)
        }
    }, [addressList, selectedAddressId])

    const selectedAddress = addressList.find((addr) => addr?.id === selectedAddressId);
    const selectedAreaText = [
        safeDisplay(selectedAddress?.ward),
        safeDisplay(selectedAddress?.district),
        safeDisplay(selectedAddress?.city),
    ].filter(Boolean).join(', ');

    const handleOpenAddAddress = () => {
        setShowAddressManager(false)
        setEditingAddress(null)
        setShowAddressModal(true)
    }

    const handleEditAddress = (address) => {
        setShowAddressManager(false)
        setEditingAddress(address)
        setShowAddressModal(true)
    }

    const handleSetDefaultAddress = async (addressId) => {
        try {
            const targetId = String(addressId)

            // Optimistic update for immediate UI feedback.
            const optimistic = addressList.map((address) => ({
                ...address,
                is_default: String(address?.id) === targetId,
                isDefault: String(address?.id) === targetId,
            }))
            dispatch(setAddresses(optimistic))
            setSelectedAddressId(addressId)

            await setDefaultAddress(addressId)

            const addresses = await getMyAddresses()
            if (addresses.length > 0) {
                dispatch(setAddresses(addresses))
            }
            toast.success('Đã cập nhật địa chỉ mặc định')
        } catch (error) {
            const refreshed = await getMyAddresses()
            dispatch(setAddresses(refreshed))
            toast.error(error?.message || 'Không thể cập nhật địa chỉ mặc định')
        }
    }

    const handleAddressSaved = async (savedAddress) => {
        const addresses = await getMyAddresses()
        dispatch(setAddresses(addresses))

        if (savedAddress?.id) {
            setSelectedAddressId(savedAddress.id)
        } else if (addresses.length > 0) {
            const defaultAddress = addresses.find((item) => item?.is_default || item?.isDefault)
            setSelectedAddressId(defaultAddress?.id || addresses[0].id)
        } else {
            setSelectedAddressId(null)
        }

        setShowAddressManager(false)
    }

    const handleCouponCode = async (event) => {
        event.preventDefault();
        // TODO: Implement coupon validation
    }

    const handlePlaceOrder = async (e) => {
        e.preventDefault();

        if (!items?.length) {
            throw new Error('Cart is empty');
        }

        if (!selectedAddressId) {
            throw new Error('Please select an address');
        }

        const ownItem = items.find((item) => {
            const sellerId = String(item?.store?.userId ?? item?.seller_user_id ?? '').trim();
            return Boolean(currentUserId && sellerId && currentUserId === sellerId);
        });

        if (ownItem) {
            throw new Error('You cannot place an order for your own books');
        }

        setIsLoading(true);

        try {
            await checkoutOrder({
                payment_method: paymentMethod,
                address_id: selectedAddressId,
                coupon_code: coupon?.code || couponCodeInput || '',
            });

            const cartPayload = await getMyCart();
            dispatch(setCartState(mapCartPayloadToState(cartPayload)));

            router.push('/orders');
            return true;
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className='w-full max-w-lg lg:max-w-[340px] bg-slate-50/30 border border-slate-200 text-slate-500 text-sm rounded-xl p-7'>
            <h2 className='text-xl font-medium text-slate-600'>Payment Summary</h2>
            <p className='text-slate-400 text-xs my-4'>Payment Method</p>
            <div className='flex gap-2 items-center'>
                <input type="radio" id="COD" onChange={() => setPaymentMethod('cod')} checked={paymentMethod === 'cod'} className='accent-gray-500' disabled={isLoading} />
                <label htmlFor="COD" className='cursor-pointer'>COD</label>
            </div>
            <div className='flex gap-2 items-center mt-1'>
                <input type="radio" id="STRIPE" name='payment' onChange={() => setPaymentMethod('stripe')} checked={paymentMethod === 'stripe'} className='accent-gray-500' disabled={isLoading} />
                <label htmlFor="STRIPE" className='cursor-pointer'>Stripe Payment</label>
            </div>
            <div className='my-4 py-4 border-y border-slate-200 text-slate-400'>
                <p>Address</p>
                {
                    selectedAddress ? (
                        <div className='space-y-3'>
                            <div className='flex gap-2 items-start'>
                                <div className='min-w-0'>
                                    <p className='font-medium text-slate-600'>
                                        {selectedAddress.full_name || 'Người nhận'}
                                        {selectedAddress.phone ? ` • ${selectedAddress.phone}` : ''}
                                    </p>
                                    <p>{selectedAddress.address_line || 'Chưa cập nhật địa chỉ chi tiết'}</p>
                                    <p>
                                        {selectedAreaText || 'Chưa cập nhật khu vực'}
                                    </p>
                                    <p className='text-xs mt-1 uppercase'>
                                        {selectedAddress.address_type === 'office' ? 'Văn phòng' : 'Nhà riêng'}
                                        {isAddressDefault(selectedAddress) ? ' • Mặc định' : ''}
                                    </p>
                                </div>
                                <SquarePenIcon
                                    onClick={() => setShowAddressManager(true)}
                                    className='cursor-pointer shrink-0'
                                    size={18}
                                />
                            </div>
                        </div>
                    ) : (
                        <div>
                            {
                                addressList.length > 0 && (
                                    <select 
                                        className='border border-slate-400 p-2 w-full my-3 outline-none rounded' 
                                        onChange={(e) => setSelectedAddressId(Number(e.target.value))}
                                        disabled={isLoading}
                                        value={selectedAddressId || ''}
                                    >
                                        <option value="">Select Address</option>
                                        {
                                            addressList.map((address) => (
                                                <option key={address.id} value={address.id}>
                                                    {(address.full_name || 'Người nhận') + ', ' + [safeDisplay(address.district), safeDisplay(address.city)].filter(Boolean).join(', ')}
                                                </option>
                                            ))
                                        }
                                    </select>
                                )
                            }
                            <button 
                                className='flex items-center gap-1 text-slate-600 mt-1 hover:text-slate-800 disabled:opacity-50 disabled:cursor-not-allowed' 
                                onClick={handleOpenAddAddress}
                                disabled={isLoading}
                            >
                                Add Address <PlusIcon size={18} />
                            </button>
                        </div>
                    )
                }
            </div>
            <div className='pb-4 border-b border-slate-200'>
                <div className='flex justify-between'>
                    <div className='flex flex-col gap-1 text-slate-400'>
                        <p>Subtotal:</p>
                        <p>Shipping:</p>
                        {coupon && <p>Coupon:</p>}
                    </div>
                    <div className='flex flex-col gap-1 font-medium text-right'>
                        <p>{currency}{totalPrice.toLocaleString()}</p>
                        <p>Free</p>
                        {coupon && <p>{`-${currency}${(coupon.discount / 100 * totalPrice).toFixed(2)}`}</p>}
                    </div>
                </div>
                {
                    !coupon ? (
                        <form onSubmit={e => toast.promise(handleCouponCode(e), { loading: 'Checking Coupon...' })} className='flex justify-center gap-3 mt-3'>
                            <input onChange={(e) => setCouponCodeInput(e.target.value)} value={couponCodeInput} type="text" placeholder='Coupon Code' className='border border-slate-400 p-1.5 rounded w-full outline-none' disabled={isLoading} />
                            <button className='bg-slate-600 text-white px-3 rounded hover:bg-slate-800 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed' disabled={isLoading}>Apply</button>
                        </form>
                    ) : (
                        <div className='w-full flex items-center justify-center gap-2 text-xs mt-2'>
                            <p>Code: <span className='font-semibold ml-1'>{coupon.code.toUpperCase()}</span></p>
                            <p>{coupon.description}</p>
                            <XIcon size={18} onClick={() => !isLoading && setCoupon('')} className='hover:text-red-700 transition cursor-pointer disabled:opacity-50' />
                        </div>
                    )
                }
            </div>
            <div className='flex justify-between py-4'>
                <p>Total:</p>
                <p className='font-medium text-right'>{currency}{coupon ? (totalPrice - (coupon.discount / 100 * totalPrice)).toFixed(2) : totalPrice.toLocaleString()}</p>
            </div>
            <button 
                onClick={e => toast.promise(handlePlaceOrder(e), { loading: 'placing Order...', success: 'Order placed', error: (err) => err.message || 'Failed to place order' })} 
                className='w-full bg-slate-700 text-white py-2.5 rounded hover:bg-slate-900 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed'
                disabled={isLoading}
            >
                {isLoading ? 'Placing Order...' : 'Place Order'}
            </button>

            {showAddressModal && (
                <AddressModal
                    setShowAddressModal={setShowAddressModal}
                    initialData={editingAddress}
                    onSaved={handleAddressSaved}
                />
            )}

            {showAddressManager && (
                <div className='fixed inset-0 z-40 bg-black/30 backdrop-blur-[1px] p-4 flex items-center justify-center'>
                    <div className='w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 text-slate-600 shadow-2xl'>
                        <div className='flex items-center justify-between mb-4'>
                            <h3 className='text-lg font-semibold text-slate-800'>Địa chỉ</h3>
                            <button
                                type='button'
                                className='rounded-full p-1 hover:bg-slate-100'
                                onClick={() => setShowAddressManager(false)}
                                aria-label='Đóng'
                            >
                                <XIcon size={18} />
                            </button>
                        </div>

                        <div className='max-h-[70vh] overflow-y-auto space-y-3 pr-2'>
                            {addressList.map((address) => (
                                <label key={address.id} className='flex items-start gap-3 p-3 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50 transition'>
                                    <input
                                        type='radio'
                                        name='address-selection'
                                        checked={String(selectedAddressId) === String(address.id)}
                                        onChange={async () => {
                                            await handleSetDefaultAddress(address.id)
                                            setShowAddressManager(false)
                                        }}
                                        className='mt-1 accent-slate-700'
                                    />
                                    <div className='flex-1 min-w-0'>
                                        <div className='flex items-center gap-2 mb-1'>
                                            <p className='font-medium text-slate-800'>
                                                {address.full_name || 'Người nhận'}
                                            </p>
                                            {isAddressDefault(address) && (
                                                <span className='text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded border border-slate-200'>
                                                    Mặc định
                                                </span>
                                            )}
                                        </div>
                                        {address.phone && (
                                            <p className='text-xs text-slate-500 mb-1'>
                                                {address.phone}
                                            </p>
                                        )}
                                        <p className='text-xs text-slate-600'>
                                            {safeDisplay(address.address_line) && (
                                                <>
                                                    {safeDisplay(address.address_line)}
                                                    <br />
                                                </>
                                            )}
                                            {[safeDisplay(address.ward), safeDisplay(address.district), safeDisplay(address.city)].filter(Boolean).join(', ')}
                                        </p>
                                    </div>
                                    <button
                                        type='button'
                                        onClick={(e) => {
                                            e.preventDefault()
                                            handleEditAddress(address)
                                        }}
                                        className='text-sm text-slate-500 hover:text-slate-700 font-medium shrink-0'
                                    >
                                        Sửa
                                    </button>
                                </label>
                            ))}
                        </div>

                        <button
                            type='button'
                            className='w-full flex items-center justify-center gap-2 mt-4 py-2 rounded-lg border border-red-300 text-red-600 font-medium hover:bg-red-50 transition'
                            onClick={handleOpenAddAddress}
                            disabled={isLoading}
                        >
                            <PlusIcon size={20} />
                            Thêm Địa Chỉ Mới
                        </button>
                    </div>
                </div>
            )}

        </div>
    )
}

export default OrderSummary