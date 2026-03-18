'use client'
import { Suspense, useEffect, useMemo, useState } from "react"
import ProductCard from "@/components/ProductCard"
import { MoveLeftIcon, SearchIcon, SlidersHorizontalIcon } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"
import { useSelector } from "react-redux"

 function ShopContent() {

    // get query params ?search=abc
    const searchParams = useSearchParams()
    const search = searchParams.get('search')
    const router = useRouter()

    const products = useSelector(state => state.product.list)
    const [keyword, setKeyword] = useState(search || "")
    const [searchBy, setSearchBy] = useState("name")
    const [selectedCategory, setSelectedCategory] = useState("all")
    const [sortBy, setSortBy] = useState("default")
    const [inStockOnly, setInStockOnly] = useState(false)
    const [priceRange, setPriceRange] = useState({ min: "", max: "" })

    useEffect(() => {
        setKeyword(search || "")
    }, [search])

    const categories = useMemo(() => {
        const categorySet = new Set(
            products
                .map((product) => product.category)
                .filter(Boolean)
        )

        return Array.from(categorySet)
    }, [products])

    const filteredProducts = useMemo(() => {
        const normalizedKeyword = keyword.trim().toLowerCase()
        const hasMinPrice = priceRange.min !== ""
        const hasMaxPrice = priceRange.max !== ""
        const minPrice = hasMinPrice ? Number(priceRange.min) : null
        const maxPrice = hasMaxPrice ? Number(priceRange.max) : null

        const filtered = products.filter((product) => {
            const searchableBy = {
                name: product?.name || "",
                category: product?.category || "",
                store: product?.store?.name || "",
            }

            const target = (searchableBy[searchBy] || "").toLowerCase()
            const matchesKeyword = !normalizedKeyword || target.includes(normalizedKeyword)
            const matchesCategory = selectedCategory === "all" || product?.category === selectedCategory
            const matchesStock = !inStockOnly || Number(product?.stock || 0) > 0
            const matchesMin = minPrice !== null && Number.isFinite(minPrice) ? Number(product?.price || 0) >= minPrice : true
            const matchesMax = maxPrice !== null && Number.isFinite(maxPrice) ? Number(product?.price || 0) <= maxPrice : true

            return matchesKeyword && matchesCategory && matchesStock && matchesMin && matchesMax
        })

        if (sortBy === "price-asc") {
            return filtered.sort((a, b) => Number(a?.price || 0) - Number(b?.price || 0))
        }

        if (sortBy === "price-desc") {
            return filtered.sort((a, b) => Number(b?.price || 0) - Number(a?.price || 0))
        }

        if (sortBy === "newest") {
            return filtered.sort((a, b) => new Date(b?.createdAt || 0).getTime() - new Date(a?.createdAt || 0).getTime())
        }

        return filtered
    }, [products, keyword, searchBy, selectedCategory, inStockOnly, priceRange.min, priceRange.max, sortBy])

    const clearFilters = () => {
        setKeyword("")
        setSearchBy("name")
        setSelectedCategory("all")
        setSortBy("default")
        setInStockOnly(false)
        setPriceRange({ min: "", max: "" })
    }

    return (
        <div className="min-h-[70vh] mx-6">
            <div className="max-w-7xl mx-auto">
                <h1 onClick={() => router.push('/shop')} className="text-2xl text-slate-500 my-6 flex items-center gap-2 cursor-pointer"> {search && <MoveLeftIcon size={20} />} All <span className="text-slate-700 font-medium">Products</span></h1>

                <div className="flex flex-col lg:flex-row gap-8 mb-32">
                    <aside className="lg:w-72 border border-slate-200 rounded-xl p-4 h-fit bg-white">
                        <div className="flex items-center gap-2 text-slate-700 font-medium mb-4">
                            <SlidersHorizontalIcon size={18} />
                            Search & Filters
                        </div>

                        <div className="space-y-4">
                            <div>
                                <p className="text-sm text-slate-500 mb-1">Search keyword</p>
                                <div className="relative">
                                    <SearchIcon size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                    <input
                                        value={keyword}
                                        onChange={(e) => setKeyword(e.target.value)}
                                        placeholder="Type to search..."
                                        className="w-full border border-slate-300 rounded-lg pl-9 pr-3 py-2 outline-slate-400"
                                    />
                                </div>
                            </div>

                            <div>
                                <p className="text-sm text-slate-500 mb-1">Search by</p>
                                <select value={searchBy} onChange={(e) => setSearchBy(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 outline-slate-400">
                                    <option value="name">Product name</option>
                                    <option value="category">Category</option>
                                    <option value="store">Store name</option>
                                </select>
                            </div>

                            <div>
                                <p className="text-sm text-slate-500 mb-1">Category</p>
                                <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 outline-slate-400">
                                    <option value="all">All categories</option>
                                    {categories.map((category) => (
                                        <option key={category} value={category}>{category}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <p className="text-sm text-slate-500 mb-1">Price range</p>
                                <div className="grid grid-cols-2 gap-2">
                                    <input
                                        type="number"
                                        min="0"
                                        value={priceRange.min}
                                        onChange={(e) => setPriceRange((prev) => ({ ...prev, min: e.target.value }))}
                                        placeholder="Min"
                                        className="border border-slate-300 rounded-lg px-3 py-2 outline-slate-400"
                                    />
                                    <input
                                        type="number"
                                        min="0"
                                        value={priceRange.max}
                                        onChange={(e) => setPriceRange((prev) => ({ ...prev, max: e.target.value }))}
                                        placeholder="Max"
                                        className="border border-slate-300 rounded-lg px-3 py-2 outline-slate-400"
                                    />
                                </div>
                            </div>

                            <div>
                                <p className="text-sm text-slate-500 mb-1">Sort</p>
                                <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="w-full border border-slate-300 rounded-lg px-3 py-2 outline-slate-400">
                                    <option value="default">Default</option>
                                    <option value="newest">Newest</option>
                                    <option value="price-asc">Price: Low to High</option>
                                    <option value="price-desc">Price: High to Low</option>
                                </select>
                            </div>

                            <label className="flex items-center gap-2 text-sm text-slate-600">
                                <input
                                    type="checkbox"
                                    checked={inStockOnly}
                                    onChange={(e) => setInStockOnly(e.target.checked)}
                                    className="accent-slate-700"
                                />
                                In stock only
                            </label>

                            <button onClick={clearFilters} className="w-full text-sm border border-slate-300 rounded-lg py-2 hover:bg-slate-50 transition">
                                Reset filters
                            </button>
                        </div>
                    </aside>

                    <section className="flex-1">
                        <p className="text-sm text-slate-500 mb-4">Found <span className="font-medium text-slate-700">{filteredProducts.length}</span> products</p>
                        <div className="grid grid-cols-2 sm:flex flex-wrap gap-6 xl:gap-12 mx-auto">
                            {filteredProducts.map((product) => <ProductCard key={product.id} product={product} />)}
                        </div>
                        {filteredProducts.length === 0 && (
                            <div className="border border-slate-200 rounded-xl p-6 text-slate-600 bg-slate-50">
                                {products.length === 0
                                    ? "Chua co san pham tu API. Ban hay kiem tra endpoint /books hoac NEXT_PUBLIC_API_BASE_URL."
                                    : "Khong co san pham phu hop bo loc hien tai. Thu bam Reset filters."}
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </div>
    )
}


export default function Shop() {
  return (
    <Suspense fallback={<div>Loading shop...</div>}>
      <ShopContent />
    </Suspense>
  );
}