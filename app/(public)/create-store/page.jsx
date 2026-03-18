'use client'
import { useEffect, useState } from "react"
import toast from "react-hot-toast"
import Loading from "@/components/Loading"
import { createSellerRequest, getMySellerRequestStatus } from "@/lib/api/seller"
import { useRouter } from "next/navigation"

export default function CreateStore() {

    const router = useRouter()
    const [alreadySubmitted, setAlreadySubmitted] = useState(false)
    const [status, setStatus] = useState("")
    const [loading, setLoading] = useState(true)
    const [message, setMessage] = useState("")

    const [storeInfo, setStoreInfo] = useState({
        logo_url: "",
        username: "",
        shop_name: "",
        description: "",
        contact_email: "",
        contact_phone: "",
        address: "",
    })

    const onChangeHandler = (e) => {
        setStoreInfo({ ...storeInfo, [e.target.name]: e.target.value })
    }

    const resolveRequestStatusPayload = (payload = {}) => {
        const source = payload?.data || payload

        const hasRequest =
            typeof source?.hasRequest === "boolean"
                ? source.hasRequest
                : Boolean(source?.requestId || source?.request_id || source?.status)

        const status = (
            source?.status ||
            source?.request?.status ||
            source?.sellerRequest?.status ||
            source?.currentStatus ||
            ""
        )
            .toString()
            .trim()
            .toLowerCase()

        return {
            hasRequest,
            status,
            requestId: source?.requestId || source?.request_id || source?.id || null,
        }
    }

    const resolveRequestMessage = (currentStatus) => {
        if (currentStatus === "pending") {
            return "Your seller request is pending review. We will notify you after admin verification."
        }

        if (currentStatus === "approved") {
            return "Your seller request has been approved. You can now manage your store."
        }

        if (currentStatus === "rejected") {
            return "Your seller request was rejected. Please update your details and submit again."
        }

        return ""
    }

    const fetchSellerStatus = async () => {
        try {
            const response = await getMySellerRequestStatus()
            const currentRequest = resolveRequestStatusPayload(response)
            const currentStatus = currentRequest.status

            if (currentRequest.hasRequest && ["pending", "approved", "rejected"].includes(currentStatus)) {
                setStatus(currentStatus)
                setAlreadySubmitted(true)
                setMessage(resolveRequestMessage(currentStatus))

                if (currentStatus === "approved") {
                    setTimeout(() => {
                        router.push('/admin')
                    }, 5000)
                }

                if (currentStatus === "rejected") {
                    setAlreadySubmitted(false)
                    setMessage("")
                }
            } else if (!currentRequest.hasRequest) {
                setAlreadySubmitted(false)
                setStatus("")
                setMessage("")
            } else {
                setAlreadySubmitted(true)
                setStatus(currentStatus || "pending")
                setMessage("Your seller request has been submitted and is waiting for review.")
            }
        } catch (error) {
            const errorMessage = error?.message || ""
            const hasNoRequest = /not found|no request|chua co|does not exist/i.test(errorMessage)

            if (!hasNoRequest) {
                toast.error(errorMessage || "Failed to fetch seller request status")
            }

            setAlreadySubmitted(false)
            setStatus("")
            setMessage("")
        } finally {
            setLoading(false)
        }
    }

    const onSubmitHandler = async (e) => {
        e.preventDefault()

        const requiredFields = ["logo_url", "username", "shop_name", "description", "contact_email", "contact_phone", "address"]
        const missing = requiredFields.find((field) => !storeInfo[field]?.trim())

        if (missing) {
            throw new Error("Please fill all required fields")
        }

        await createSellerRequest(storeInfo)

        setStatus("pending")
        setAlreadySubmitted(true)
        setMessage(resolveRequestMessage("pending"))

        return true


    }

    useEffect(() => {
        fetchSellerStatus()
    }, [])

    return !loading ? (
        <>
            {!alreadySubmitted ? (
                <div className="mx-6 min-h-[70vh] my-16">
                    <form onSubmit={e => toast.promise(onSubmitHandler(e), { loading: "Submitting data...", success: "Store request submitted", error: (err) => err.message || "Failed to submit store request" })} className="max-w-7xl mx-auto flex flex-col items-start gap-3 text-slate-500">
                        {/* Title */}
                        <div>
                            <h1 className="text-3xl ">Add Your <span className="text-slate-800 font-medium">Store</span></h1>
                            <p className="max-w-lg">To become a seller on GoCart, submit your store details for review. Your store will be activated after admin verification.</p>
                        </div>

                        <p className="mt-10">Store Logo URL</p>
                        <input name="logo_url" onChange={onChangeHandler} value={storeInfo.logo_url} type="url" placeholder="https://example.com/logo.png" className="border border-slate-300 outline-slate-400 w-full max-w-lg p-2 rounded" />

                        <p>Username</p>
                        <input name="username" onChange={onChangeHandler} value={storeInfo.username} type="text" placeholder="Enter your store username" className="border border-slate-300 outline-slate-400 w-full max-w-lg p-2 rounded" />

                        <p>Shop Name</p>
                        <input name="shop_name" onChange={onChangeHandler} value={storeInfo.shop_name} type="text" placeholder="Enter your store name" className="border border-slate-300 outline-slate-400 w-full max-w-lg p-2 rounded" />

                        <p>Description</p>
                        <textarea name="description" onChange={onChangeHandler} value={storeInfo.description} rows={5} placeholder="Enter your store description" className="border border-slate-300 outline-slate-400 w-full max-w-lg p-2 rounded resize-none" />

                        <p>Email</p>
                        <input name="contact_email" onChange={onChangeHandler} value={storeInfo.contact_email} type="email" placeholder="Enter your store email" className="border border-slate-300 outline-slate-400 w-full max-w-lg p-2 rounded" />

                        <p>Contact Number</p>
                        <input name="contact_phone" onChange={onChangeHandler} value={storeInfo.contact_phone} type="text" placeholder="Enter your store contact number" className="border border-slate-300 outline-slate-400 w-full max-w-lg p-2 rounded" />

                        <p>Address</p>
                        <textarea name="address" onChange={onChangeHandler} value={storeInfo.address} rows={5} placeholder="Enter your store address" className="border border-slate-300 outline-slate-400 w-full max-w-lg p-2 rounded resize-none" />

                        <button className="bg-slate-800 text-white px-12 py-2 rounded mt-10 mb-40 active:scale-95 hover:bg-slate-900 transition ">Submit</button>
                    </form>
                </div>
            ) : (
                <div className="min-h-[80vh] flex flex-col items-center justify-center">
                    <p className="sm:text-2xl lg:text-3xl mx-5 font-semibold text-slate-500 text-center max-w-2xl">{message}</p>
                    {status === "approved" && <p className="mt-5 text-slate-400">redirecting to dashboard in <span className="font-semibold">5 seconds</span></p>}
                </div>
            )}
        </>
    ) : (<Loading />)
}