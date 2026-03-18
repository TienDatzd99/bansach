'use client'
import { ChevronRightIcon, XIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "react-hot-toast"
import { useDispatch } from "react-redux"
import { addAddress, removeAddress as removeAddressAction, updateAddress as updateAddressAction } from "@/lib/features/address/addressSlice"
import { getAuthSession } from "@/lib/auth/session"
import { createAddress, deleteAddress, setDefaultAddress, updateAddress } from "@/lib/api/address"

const defaultAddressState = {
    full_name: "",
    phone: "",
    city: "",
    district: "",
    ward: "",
    address_line: "",
    is_default: false,
    address_type: "home",
};

const AddressModal = ({ setShowAddressModal, initialData = null, onSaved }) => {
    const dispatch = useDispatch()

    const isEditMode = Boolean(initialData?.id)

    const [address, setAddress] = useState(defaultAddressState)

    const [isLoading, setIsLoading] = useState(false)

    useEffect(() => {
        if (!initialData) {
            setAddress(defaultAddressState)
            return
        }

        setAddress({
            full_name: initialData?.full_name || "",
            phone: initialData?.phone || "",
            city: initialData?.city || "",
            district: initialData?.district || "",
            ward: initialData?.ward || "",
            address_line: initialData?.address_line || "",
            is_default: Boolean(initialData?.is_default || initialData?.isDefault),
            address_type: initialData?.address_type || "home",
        })
    }, [initialData])

    const handleAddressChange = (e) => {
        setAddress({
            ...address,
            [e.target.name]: e.target.value
        })
    }

    const handleAddressToggle = (name, value) => {
        setAddress((prev) => ({
            ...prev,
            [name]: value,
        }))
    }

    const handleSubmit = async (e) => {
        if (e && typeof e.preventDefault === 'function') {
            e.preventDefault();
        }
        
        setIsLoading(true);

        try {
            const session = getAuthSession();
            if (!session?.user) {
                throw new Error("Please login to add address");
            }

            const addressPayload = {
                full_name: address.full_name,
                phone: address.phone,
                city: address.city,
                district: address.district,
                ward: address.ward,
                address_line: address.address_line,
                is_default: Boolean(address.is_default),
                address_type: address.address_type,
            };

            if (isEditMode) {
                const updatedAddress = await updateAddress(initialData.id, addressPayload)
                dispatch(updateAddressAction(updatedAddress))
                if (updatedAddress?.is_default) {
                    await setDefaultAddress(updatedAddress.id)
                }
                onSaved?.(updatedAddress)
            } else {
                const createdAddress = await createAddress(addressPayload)
                dispatch(addAddress(createdAddress))
                if (createdAddress?.is_default) {
                    await setDefaultAddress(createdAddress.id)
                }
                onSaved?.(createdAddress)
            }

            setShowAddressModal(false);
            return true;
        } catch (error) {
            const errorMessage = (error && error.message) 
                ? error.message 
                : (typeof error === 'string' ? error : 'Failed to save address');
            console.error("Error saving address:", errorMessage);
            
            if (error && typeof error === 'object') {
                console.error("Error object:", {
                    message: error.message,
                    status: error.status,
                });
            }
            
            throw new Error(errorMessage);
        } finally {
            setIsLoading(false);
        }
    }

    const handleDelete = async () => {
        if (!isEditMode || !initialData?.id) {
            return
        }

        setIsLoading(true)
        try {
            await deleteAddress(initialData.id)
            dispatch(removeAddressAction(initialData.id))
            onSaved?.(null)
            setShowAddressModal(false)
            toast.success("Đã xóa địa chỉ")
        } catch (error) {
            const message = error?.message || "Không thể xóa địa chỉ"
            toast.error(message)
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <form onSubmit={e => {
            try {
                e.preventDefault();
                handleSubmit(e).then(() => {
                    toast.success(isEditMode ? 'Đã cập nhật địa chỉ' : 'Địa chỉ đã lưu');
                }).catch((error) => {
                    const errorMsg = (error && error.message) ? error.message : 'Lỗi khi lưu địa chỉ';
                    console.error("Submit error:", errorMsg);
                    toast.error(errorMsg);
                });
            } catch (e) {
                console.error("Form submit error:", e);
                const errorMsg = (e && e.message) ? e.message : 'Lỗi khi lưu địa chỉ';
                toast.error(errorMsg);
            }
        }} className="fixed inset-0 z-50 bg-white/60 backdrop-blur h-screen flex items-center justify-center p-4">
            <div className="flex flex-col gap-5 text-slate-700 w-full max-w-md rounded-3xl bg-[#f8f8f8] p-5 shadow-xl">
                <h2 className="text-2xl font-semibold">{isEditMode ? "Chỉnh sửa địa chỉ" : "Địa chỉ giao hàng"}</h2>

                <div className="rounded-2xl bg-white p-4 shadow-sm">
                    <p className="text-sm font-medium text-slate-800">Thông tin địa chỉ</p>

                    <input name="full_name" onChange={handleAddressChange} value={address.full_name} className="mt-4 w-full border-b border-slate-200 pb-4 outline-none" type="text" placeholder="Họ và tên" required disabled={isLoading} />
                    <input name="phone" onChange={handleAddressChange} value={address.phone} className="mt-4 w-full border-b border-slate-200 pb-4 outline-none" type="text" placeholder="Số điện thoại" required disabled={isLoading} />

                    <div className="mt-4 grid gap-3 border-b border-slate-200 pb-4 sm:grid-cols-3">
                        <input name="city" onChange={handleAddressChange} value={address.city} className="outline-none" type="text" placeholder="Tỉnh/Thành phố" required disabled={isLoading} />
                        <input name="district" onChange={handleAddressChange} value={address.district} className="outline-none" type="text" placeholder="Quận/Huyện" required disabled={isLoading} />
                        <div className="flex items-center gap-2">
                            <input name="ward" onChange={handleAddressChange} value={address.ward} className="min-w-0 flex-1 outline-none" type="text" placeholder="Phường/Xã" required disabled={isLoading} />
                            <ChevronRightIcon size={16} className="text-slate-400" />
                        </div>
                    </div>

                    <input name="address_line" onChange={handleAddressChange} value={address.address_line} className="mt-4 w-full border-b border-slate-200 pb-4 outline-none" type="text" placeholder="Tên đường, Tòa nhà, Số nhà" required disabled={isLoading} />

                    <div className="mt-4 grid grid-cols-2 gap-3">
                        <input name="zip" className="rounded-xl border border-slate-200 px-3 py-2 outline-none" type="text" placeholder="Mã bưu điện (tùy chọn)" disabled={isLoading} />
                    </div>
                </div>

                <div className="rounded-2xl bg-white p-4 shadow-sm">
                    <div className="flex items-center justify-between">
                        <p className="font-medium text-slate-800">Đặt làm địa chỉ mặc định</p>
                        <button
                            type="button"
                            onClick={() => handleAddressToggle('is_default', !address.is_default)}
                            disabled={isLoading}
                            className={`relative h-8 w-14 rounded-full transition ${address.is_default ? 'bg-slate-800' : 'bg-slate-200'} ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            <span className={`absolute top-1 h-6 w-6 rounded-full bg-white transition ${address.is_default ? 'right-1' : 'left-1'}`} />
                        </button>
                    </div>

                    <div className="mt-4 flex items-center gap-3">
                        <p className="font-medium text-slate-800">Loại địa chỉ:</p>
                        <button
                            type="button"
                            onClick={() => handleAddressToggle('address_type', 'office')}
                            disabled={isLoading}
                            className={`rounded-lg px-4 py-2 text-sm ${address.address_type === 'office' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'} ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            Văn phòng
                        </button>
                        <button
                            type="button"
                            onClick={() => handleAddressToggle('address_type', 'home')}
                            disabled={isLoading}
                            className={`rounded-lg px-4 py-2 text-sm ${address.address_type === 'home' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600'} ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                            Nhà riêng
                        </button>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    {isEditMode && (
                        <button
                            type="button"
                            onClick={handleDelete}
                            disabled={isLoading}
                            className="w-1/3 border border-red-200 text-red-600 text-sm font-medium py-3 rounded-xl hover:bg-red-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Xóa
                        </button>
                    )}
                    <button disabled={isLoading} className="flex-1 bg-slate-800 text-white text-sm font-medium py-3 rounded-xl hover:bg-slate-900 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                        {isLoading ? 'ĐANG LƯU...' : isEditMode ? 'CẬP NHẬT ĐỊA CHỈ' : 'LƯU ĐỊA CHỈ'}
                    </button>
                </div>
            </div>
            <XIcon size={30} className="absolute top-5 right-5 text-slate-500 hover:text-slate-700 cursor-pointer" onClick={() => !isLoading && setShowAddressModal(false)} />
        </form>
    )
}

export default AddressModal