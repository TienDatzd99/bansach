'use client'
import { useEffect, useState } from "react"
import { toast } from "react-hot-toast"
import Image from "next/image"
import Loading from "@/components/Loading"
import { getSellerProducts, updateSellerProduct, updateSellerProductStock } from "@/lib/api/seller"

export default function StoreManageProducts() {

    const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || '$'

    const [loading, setLoading] = useState(true)
    const [products, setProducts] = useState([])
    const [editingProduct, setEditingProduct] = useState(null)
    const [editForm, setEditForm] = useState({
        title: "",
        description: "",
        price: "",
        mrp: "",
        discountPercent: "",
        category_id: "",
        stock_quantity: "",
    })
    const [savingEdit, setSavingEdit] = useState(false)

    const clampPercent = (value) => {
        const parsed = Number(value)
        if (!Number.isFinite(parsed)) return ""
        return Math.min(100, Math.max(0, parsed))
    }

    const calculateDiscountedPrice = (mrpValue, discountValue) => {
        const mrp = Number(mrpValue)
        const discount = Number(discountValue)
        if (!Number.isFinite(mrp) || mrp < 0) return 0
        if (!Number.isFinite(discount) || discount <= 0) return mrp
        const result = mrp - (mrp * discount) / 100
        return Math.max(0, Number(result.toFixed(2)))
    }

    const inferDiscountPercent = (mrpValue, priceValue) => {
        const mrp = Number(mrpValue)
        const price = Number(priceValue)
        if (!Number.isFinite(mrp) || mrp <= 0 || !Number.isFinite(price) || price < 0) return ""
        const percent = ((mrp - price) / mrp) * 100
        if (!Number.isFinite(percent)) return ""
        return Math.max(0, Number(percent.toFixed(2)))
    }

    const extractProductList = (response) => {
        if (Array.isArray(response)) return response
        // NestJS: { data: [], total, page, limit } — most common
        const candidates = [
            response?.data,
            response?.items,
            response?.books,
            response?.products,
            response?.list,
            response?.results,
            response?.data?.items,
            response?.data?.books,
            response?.data?.list,
        ]
        for (const c of candidates) {
            if (Array.isArray(c)) return c
        }
        return []
    }

    const resolveImage = (item = {}) => {
        if (Array.isArray(item?.images) && item.images.length > 0) {
            const first = item.images[0]
            return [typeof first === "string" ? first : first?.src || first?.url || first?.imageUrl || ""]
        }
        const single = item?.image_url || item?.imageUrl || item?.cover_image ||
            item?.coverImage || item?.thumbnail || item?.photo || item?.picture
        if (single) return [single]
        return ["/placeholder.jpg"]
    }

    const normalizeProduct = (item = {}) => ({
        id: item?.id || item?._id || "",
        name: item?.name || item?.title || item?.book_name || item?.bookName || "Unnamed Product",
        description: item?.description || item?.summary || item?.about || "",
        mrp: Number(item?.mrp || item?.original_price || item?.originalPrice ||
            item?.list_price || item?.listPrice || item?.price || 0),
        price: Number(item?.price || item?.discounted_price || item?.discountedPrice ||
            item?.sale_price || item?.salePrice || item?.mrp || 0),
        category: item?.category?.category_name || item?.category || item?.genre || item?.type || "",
        categoryId: item?.category_id || item?.categoryId || item?.category?.id || "",
        authorId: item?.author_id || item?.authorId || item?.author?.id || "",
        imageUrl: item?.image_url || item?.imageUrl || (resolveImage(item)[0] || ""),
        publisher: item?.publisher || "",
        publicationYear: item?.publication_year || item?.publicationYear || "",
        dimensions: item?.dimensions || "",
        demo: item?.demo || "",
        images: resolveImage(item),
        stockQuantity: Number(item?.stock_quantity ?? item?.stock ?? 0),
        inStock: item?.inStock ?? item?.in_stock ?? item?.available ?? item?.is_available ?? true,
    })

    const fetchProducts = async () => {
        try {
            const response = await getSellerProducts()
            const list = extractProductList(response)
            setProducts(list.map(normalizeProduct))
            if (list.length === 0) {
                toast("No products found. Add your first product!", { icon: "📦" })
            }
        } catch (error) {
            toast.error(error.message || "Failed to fetch products")
            setProducts([])
        } finally {
            setLoading(false)
        }
    }

    const toggleStock = async (productId) => {
        const product = products.find((p) => p.id === productId)
        if (!product) throw new Error("Product not found")

        const newStock = !product.inStock
        await updateSellerProductStock(productId, newStock)

        setProducts((prev) =>
            prev.map((p) => (p.id === productId ? { ...p, inStock: newStock } : p))
        )
        return true
    }

    const openEditModal = (product) => {
        const defaultDiscount = inferDiscountPercent(product?.mrp, product?.price)
        setEditingProduct(product)
        setEditForm({
            title: product?.name || "",
            description: product?.description || "",
            price: String(product?.price ?? ""),
            mrp: String(product?.mrp ?? ""),
            discountPercent: defaultDiscount === "" ? "" : String(defaultDiscount),
            category_id: String(product?.categoryId ?? ""),
            stock_quantity: String(product?.stockQuantity ?? ""),
        })
    }

    const closeEditModal = () => {
        if (savingEdit) return
        setEditingProduct(null)
    }

    const handleEditInput = (event) => {
        const { name, value } = event.target

        setEditForm((prev) => {
            if (name === "discountPercent") {
                const normalizedDiscount = value === "" ? "" : clampPercent(value)
                const nextPrice =
                    normalizedDiscount === "" ? prev.price : String(calculateDiscountedPrice(prev.mrp, normalizedDiscount))

                return {
                    ...prev,
                    discountPercent: normalizedDiscount === "" ? "" : String(normalizedDiscount),
                    price: nextPrice,
                }
            }

            if (name === "mrp") {
                const nextMrp = value
                const nextPrice =
                    prev.discountPercent === "" ? prev.price : String(calculateDiscountedPrice(nextMrp, prev.discountPercent))
                const nextDiscount =
                    prev.discountPercent === "" ? inferDiscountPercent(nextMrp, prev.price) : prev.discountPercent

                return {
                    ...prev,
                    mrp: nextMrp,
                    price: nextPrice,
                    discountPercent: nextDiscount === "" ? "" : String(nextDiscount),
                }
            }

            if (name === "price") {
                const nextPrice = value
                const nextDiscount = inferDiscountPercent(prev.mrp, nextPrice)

                return {
                    ...prev,
                    price: nextPrice,
                    discountPercent: nextDiscount === "" ? "" : String(nextDiscount),
                }
            }

            return { ...prev, [name]: value }
        })
    }

    const saveProductEdit = async () => {
        if (!editingProduct?.id) throw new Error("Product not found")

        const payload = {
            name: editForm.title,
            description: editForm.description,
            image_url: editingProduct?.imageUrl,
            publisher: editingProduct?.publisher,
            publication_year: editingProduct?.publicationYear ? Number(editingProduct.publicationYear) : undefined,
            dimensions: editingProduct?.dimensions,
            demo: editingProduct?.demo,
            categoryId: editForm.category_id ? Number(editForm.category_id) : undefined,
            author_id: editingProduct?.authorId ? Number(editingProduct.authorId) : undefined,
            stock: Number(editForm.stock_quantity || 0),
            originalPrice: Number(editForm.mrp || editForm.price),
            discount_percent: Number(editForm.discountPercent || 0),
        }

        await updateSellerProduct(editingProduct.id, payload)

        setProducts((prev) =>
            prev.map((item) =>
                item.id === editingProduct.id
                    ? {
                          ...item,
                          name: editForm.title,
                          description: editForm.description,
                          price: Number(editForm.price),
                          mrp: Number(editForm.mrp || editForm.price),
                          categoryId: editForm.category_id ? Number(editForm.category_id) : item.categoryId,
                          stockQuantity: Number(editForm.stock_quantity || 0),
                      }
                    : item
            )
        )
    }

    const onSubmitEdit = async (event) => {
        event.preventDefault()
        setSavingEdit(true)
        try {
            await toast.promise(saveProductEdit(), {
                loading: "Updating product...",
                success: "Product updated",
                error: (error) => error?.message || "Failed to update product",
            })
            setEditingProduct(null)
        } finally {
            setSavingEdit(false)
        }
    }

    const previewDiscountedPrice = calculateDiscountedPrice(editForm.mrp, editForm.discountPercent)

    useEffect(() => {
            fetchProducts()
    }, [])

    if (loading) return <Loading />

    return (
        <>
            <h1 className="text-2xl text-slate-500 mb-5">Manage <span className="text-slate-800 font-medium">Products</span></h1>
            <table className="w-full max-w-4xl text-left  ring ring-slate-200  rounded overflow-hidden text-sm">
                <thead className="bg-slate-50 text-gray-700 uppercase tracking-wider">
                    <tr>
                        <th className="px-4 py-3">Name</th>
                        <th className="px-4 py-3 hidden md:table-cell">Description</th>
                        <th className="px-4 py-3 hidden md:table-cell">MRP</th>
                        <th className="px-4 py-3">Price</th>
                        <th className="px-4 py-3">Actions</th>
                    </tr>
                </thead>
                <tbody className="text-slate-700">
                    {products.length === 0 && (
                        <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-400">No products yet. Add your first product.</td></tr>
                    )}
                    {products.map((product) => (
                        <tr key={product.id} className="border-t border-gray-200 hover:bg-gray-50">
                            <td className="px-4 py-3">
                                <div className="flex gap-2 items-center">
                                    <Image width={40} height={40} className='p-1 shadow rounded cursor-pointer' src={product.images[0]} alt="" />
                                    {product.name}
                                </div>
                            </td>
                            <td className="px-4 py-3 max-w-md text-slate-600 hidden md:table-cell truncate">{product.description}</td>
                            <td className="px-4 py-3 hidden md:table-cell">{currency} {product.mrp.toLocaleString()}</td>
                            <td className="px-4 py-3">{currency} {product.price.toLocaleString()}</td>
                            <td className="px-4 py-3 text-center">
                                <div className="flex items-center justify-center gap-3">
                                    <button
                                        onClick={() => openEditModal(product)}
                                        className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                    >
                                        Edit
                                    </button>
                                    <label className="relative inline-flex items-center cursor-pointer text-gray-900 gap-3">
                                    <input type="checkbox" className="sr-only peer" onChange={() => toast.promise(toggleStock(product.id), { loading: "Updating data..." })} checked={product.inStock} />
                                    <div className="w-9 h-5 bg-slate-300 rounded-full peer peer-checked:bg-green-600 transition-colors duration-200"></div>
                                    <span className="dot absolute left-1 top-1 w-3 h-3 bg-white rounded-full transition-transform duration-200 ease-in-out peer-checked:translate-x-4"></span>
                                    </label>
                                </div>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {editingProduct && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <form
                        onSubmit={onSubmitEdit}
                        className="w-full max-w-xl rounded-xl bg-white p-5 shadow-xl text-slate-700"
                    >
                        <h2 className="text-lg font-semibold text-slate-800">Edit Product</h2>
                        <p className="mt-1 text-xs text-slate-500">Update product information and save changes.</p>

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            <label className="text-sm sm:col-span-2">
                                <span className="mb-1 block">Title</span>
                                <input
                                    name="title"
                                    value={editForm.title}
                                    onChange={handleEditInput}
                                    required
                                    className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-slate-500"
                                />
                            </label>
                            <label className="text-sm sm:col-span-2">
                                <span className="mb-1 block">Description</span>
                                <textarea
                                    name="description"
                                    value={editForm.description}
                                    onChange={handleEditInput}
                                    rows={4}
                                    className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-slate-500"
                                />
                            </label>
                            <label className="text-sm">
                                <span className="mb-1 block">Price</span>
                                <input
                                    name="price"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={editForm.price}
                                    onChange={handleEditInput}
                                    required
                                    className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-slate-500"
                                />
                            </label>
                            <label className="text-sm">
                                <span className="mb-1 block">MRP</span>
                                <input
                                    name="mrp"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={editForm.mrp}
                                    onChange={handleEditInput}
                                    className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-slate-500"
                                />
                            </label>
                            <label className="text-sm">
                                <span className="mb-1 block">Discount (%)</span>
                                <input
                                    name="discountPercent"
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.01"
                                    value={editForm.discountPercent}
                                    onChange={handleEditInput}
                                    placeholder="e.g. 20"
                                    className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-slate-500"
                                />
                                <p className="mt-1 text-xs text-slate-500">
                                    After discount: <span className="font-medium text-slate-700">{currency} {previewDiscountedPrice.toLocaleString()}</span>
                                </p>
                            </label>
                            <label className="text-sm">
                                <span className="mb-1 block">Category ID</span>
                                <input
                                    name="category_id"
                                    type="number"
                                    min="1"
                                    value={editForm.category_id}
                                    onChange={handleEditInput}
                                    className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-slate-500"
                                />
                            </label>
                            <label className="text-sm">
                                <span className="mb-1 block">Stock Quantity</span>
                                <input
                                    name="stock_quantity"
                                    type="number"
                                    min="0"
                                    value={editForm.stock_quantity}
                                    onChange={handleEditInput}
                                    className="w-full rounded border border-slate-300 px-3 py-2 outline-none focus:border-slate-500"
                                />
                            </label>
                        </div>

                        <div className="mt-5 flex items-center justify-end gap-2">
                            <button
                                type="button"
                                onClick={closeEditModal}
                                disabled={savingEdit}
                                className="rounded border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50 disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={savingEdit}
                                className="rounded bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900 disabled:opacity-50"
                            >
                                Save Changes
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </>
    )
}