'use client'
import { assets } from '@/assets/assets'
import { ArrowRightIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import React, { useEffect, useState } from 'react'
import CategoriesMarquee from './CategoriesMarquee'
import { getProducts } from '@/lib/api/product'
import sliderImage1 from '@/assets/slider/home_slider_image_1 (1).jpg'
import sliderImage2 from '@/assets/slider/home_slider_image_2.jpg'
import sliderImage3 from '@/assets/slider/home_slider_image_3 (1).jpg'
import sliderImage4 from '@/assets/slider/home_slider_image_4 (1).jpg'

const Hero = () => {

    const currency = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || '$'
    const slides = [
        {
            id: 'free-shipping',
            badge: 'NEWS',
            message: 'Free Shipping on Orders Above $50!',
            title: "Gadgets you'll love. Prices you'll trust.",
            priceLabel: 'Starts from',
            price: `${currency}4.90`,
            image: sliderImage1,
        },
        {
            id: 'best-products',
            badge: 'HOT',
            message: 'Fresh picks from our best-selling collection.',
            title: 'Best products for your setup and your desk.',
            priceLabel: 'Featured deal',
            price: `${currency}19.90`,
            image: sliderImage2,
        },
        {
            id: 'weekly-discount',
            badge: 'SALE',
            message: 'Weekly discounts on devices and accessories.',
            title: 'Upgrade today with smarter prices this week.',
            priceLabel: 'Save up to',
            price: '20%',
            image: sliderImage3,
        },
        {
            id: 'new-arrivals',
            badge: 'NEW',
            message: 'Daily new arrivals for your collection.',
            title: 'Discover trends before everyone else.',
            priceLabel: 'From only',
            price: `${currency}9.90`,
            image: sliderImage4,
        },
    ]
    const [currentSlide, setCurrentSlide] = useState(0)
    const [bestSoldProduct, setBestSoldProduct] = useState(null)
    const [bestDiscountProduct, setBestDiscountProduct] = useState(null)

    const parseNumber = (value, fallback = 0) => {
        const n = Number(value)
        return Number.isFinite(n) ? n : fallback
    }

    const getSoldCount = (product = {}) =>
        parseNumber(product?.luot_ban ?? product?.luotBan ?? product?.sold ?? 0, 0)

    const getDiscountPercent = (product = {}) => {
        const explicit = parseNumber(product?.discountPercent, NaN)
        if (Number.isFinite(explicit) && explicit > 0) return explicit

        const mrp = parseNumber(product?.mrp, 0)
        const price = parseNumber(product?.price, 0)
        if (mrp > 0 && mrp > price) {
            return Number((((mrp - price) / mrp) * 100).toFixed(2))
        }

        return 0
    }

    const pickRandomTopByMetric = (products = [], metricFn) => {
        if (!Array.isArray(products) || products.length === 0) return null

        let maxMetric = -Infinity
        for (const product of products) {
            const metric = parseNumber(metricFn(product), 0)
            if (metric > maxMetric) maxMetric = metric
        }

        const topCandidates = products.filter((product) => parseNumber(metricFn(product), 0) === maxMetric)
        if (topCandidates.length === 0) return null

        const randomIndex = Math.floor(Math.random() * topCandidates.length)
        return topCandidates[randomIndex]
    }

    useEffect(() => {
        const timer = window.setInterval(() => {
            setCurrentSlide((prev) => (prev + 1) % slides.length)
        }, 5000)

        return () => window.clearInterval(timer)
    }, [slides.length])

    useEffect(() => {
        let isMounted = true

        const fetchFeaturedBooks = async () => {
            try {
                const products = await getProducts()
                if (!isMounted || !Array.isArray(products) || products.length === 0) return

                const soldWinner = pickRandomTopByMetric(products, getSoldCount)
                const discountWinner = pickRandomTopByMetric(products, getDiscountPercent)

                setBestSoldProduct(soldWinner)
                setBestDiscountProduct(discountWinner)
            } catch {
                // Keep static fallback cards when API is unavailable.
            }
        }

        fetchFeaturedBooks()

        return () => {
            isMounted = false
        }
    }, [])

    const activeSlide = slides[currentSlide]

    const goToSlide = (index) => {
        setCurrentSlide(index)
    }

    const showPreviousSlide = () => {
        setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length)
    }

    const showNextSlide = () => {
        setCurrentSlide((prev) => (prev + 1) % slides.length)
    }

    return (
        <div className='mx-6'>
            <div className='flex max-xl:flex-col gap-8 max-w-7xl mx-auto my-10'>
                <div className='relative flex-1 flex flex-col rounded-3xl xl:min-h-100 overflow-hidden'>
                    <div className='absolute left-5 right-5 top-5 z-10 flex items-center justify-between sm:left-8 sm:right-8'>
                        <div className='inline-flex items-center gap-3 pr-4 p-1 rounded-full text-xs sm:text-sm bg-white/20 text-white backdrop-blur'>
                            <span className='px-3 py-1 max-sm:ml-1 rounded-full text-xs bg-black/55 text-white'>{activeSlide.badge}</span>
                            {activeSlide.message}
                            <ChevronRightIcon className='transition-all' size={16} />
                        </div>
                        <div className='hidden sm:flex items-center gap-2'>
                            <button onClick={showPreviousSlide} className='flex size-10 items-center justify-center rounded-full bg-white/70 text-slate-700 backdrop-blur transition hover:bg-white' aria-label='Previous slide'>
                                <ChevronLeftIcon size={18} />
                            </button>
                            <button onClick={showNextSlide} className='flex size-10 items-center justify-center rounded-full bg-slate-800 text-white transition hover:bg-slate-900' aria-label='Next slide'>
                                <ChevronRightIcon size={18} />
                            </button>
                        </div>
                    </div>

                    <div className='relative min-h-[28rem] sm:min-h-[32rem] '>
                        {slides.map((slide, index) => (
                            <div
                                key={slide.id}
                                className={`absolute inset-0 flex flex-col transition-all duration-500 ${index === currentSlide ? 'opacity-100 translate-x-0' : 'pointer-events-none opacity-0 translate-x-8'}`}
                                aria-hidden={index !== currentSlide}
                            >
                                <Image
                                    src={slide.image}
                                    alt={slide.title}
                                    fill
                                    priority={index === 0}
                                    className='object-cover object-center'
                                />
                                <div className='absolute inset-0 bg-gradient-to-r' />
                                <div className='p-5 pt-24 sm:p-16 sm:pt-28'>
                                    <h2 className='text-3xl sm:text-5xl leading-[1.2] my-3 font-semibold text-white max-w-xs sm:max-w-md'>
                                        {slide.title}
                                    </h2>
                                    <div className='text-white/90 text-sm font-medium mt-4 sm:mt-8'>
                                        <p>{slide.priceLabel}</p>
                                        <p className='text-3xl'>{slide.price}</p>
                                    </div>
                                    <button className='bg-slate-800 text-white text-sm py-2.5 px-7 sm:py-5 sm:px-12 mt-4 sm:mt-10 rounded-md hover:bg-slate-900 hover:scale-103 active:scale-95 transition'>LEARN MORE</button>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className='absolute bottom-5 left-5 z-10 flex items-center gap-3 sm:left-8'>
                        {slides.map((slide, index) => (
                            <button
                                key={slide.id}
                                onClick={() => goToSlide(index)}
                                className={`h-2.5 rounded-full transition-all ${index === currentSlide ? 'w-10 bg-slate-800' : 'w-2.5 bg-slate-800/30 hover:bg-slate-800/50'}`}
                                aria-label={`Go to slide ${index + 1}`}
                            />
                        ))}
                    </div>
                </div>
                <div className='flex flex-col md:flex-row xl:flex-col gap-5 w-full xl:max-w-sm text-sm text-slate-600'>
                    <div className='flex-1 flex items-center justify-between w-full bg-orange-200 rounded-3xl p-6 px-8 group'>
                        <div>
                            <p className='text-3xl font-medium bg-gradient-to-r from-slate-800 to-[#FFAD51] bg-clip-text text-transparent max-w-40'>Best products</p>
                            <Link href={bestSoldProduct?.id ? `/product/${bestSoldProduct.id}` : '/shop'} className='flex items-center gap-1 mt-4'>View more <ArrowRightIcon className='group-hover:ml-2 transition-all' size={18} /> </Link>
                        </div>
                        <Image
                            className='w-35 h-28 object-contain'
                            width={160}
                            height={120}
                            src={bestSoldProduct?.images?.[0] || assets.hero_product_img1}
                            alt='Best products'
                        />
                    </div>
                    <div className='flex-1 flex items-center justify-between w-full bg-blue-200 rounded-3xl p-6 px-8 group'>
                        <div>
                            <p className='text-3xl font-medium bg-gradient-to-r from-slate-800 to-[#78B2FF] bg-clip-text text-transparent max-w-40'>20% discounts</p>
                            <Link href={bestDiscountProduct?.id ? `/product/${bestDiscountProduct.id}` : '/shop'} className='flex items-center gap-1 mt-4'>View more <ArrowRightIcon className='group-hover:ml-2 transition-all' size={18} /> </Link>
                        </div>
                        <Image
                            className='w-35 h-28 object-contain'
                            width={160}
                            height={120}
                            src={bestDiscountProduct?.images?.[0] || assets.hero_product_img2}
                            alt='Top discounts'
                        />
                    </div>
                </div>
            </div>
            <CategoriesMarquee />
        </div>

    )
}

export default Hero