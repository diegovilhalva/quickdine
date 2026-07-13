import { Request, Response } from "express";
import { IRestaurant, Restaurant } from "../models/Restaurant.js";
import type { QueryFilter, SortOrder } from "mongoose"
import jwt from "jsonwebtoken"
import { User } from "../models/User.js";
import { Booking } from "../models/Booking.js";


export const getRestaurants = async (req: Request, res: Response): Promise<void> => {
    try {
        const { search, priceRange, cuisine, rating, location, sort } = req.query

        const queryObj: QueryFilter<IRestaurant> = { status: "approved" }

        const escapeRegex = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");



        if (search) {
            const safeSearch = escapeRegex(search as string);
            queryObj.$or = [
                { name: { $regex: safeSearch, $options: "i" } },
                { tags: { $regex: safeSearch, $options: "i" } },
                { cuisine: { $regex: safeSearch, $options: "i" } },
                { location: { $regex: safeSearch, $options: "i" } }
            ];
        }

        // Correção do Filtro de Culinária com tipagem estrita para o Mongoose
        if (cuisine) {
            const rawCuisines = Array.isArray(cuisine) ? cuisine : [cuisine];

            // Forçamos o tipo do filtro para garantir que só passem strings primitivas
            const validCuisines = rawCuisines.filter((c): c is string =>
                typeof c === "string" && c.trim() !== ""
            );

            if (validCuisines.length > 0) {
              
                queryObj.cuisine = { $in: validCuisines as string[] };
            }
        }
        const VALID_PRICE_RANGES = ["$", "$$", "$$$", "$$$$"] as const;
        type PriceRange = typeof VALID_PRICE_RANGES[number];

        const isValidPriceRange = (value: unknown): value is PriceRange =>
            typeof value === "string" && VALID_PRICE_RANGES.includes(value as PriceRange);

        if (priceRange) {
            const rawPrices = Array.isArray(priceRange) ? priceRange : [priceRange];
            const validPrices = rawPrices.filter(isValidPriceRange);

            if (validPrices.length > 0) {
                queryObj.priceRange = { $in: validPrices };
            }
        }

        if (rating) {
            const parsedRating = parseFloat(rating as string);
            if (!isNaN(parsedRating)) {
                queryObj.rating = { $gte: parsedRating };
            }
        }

        if (location) {
            queryObj.location = { $regex: location as string, $options: "i" }
        }

        let sortOption: Record<string, SortOrder> = { createdAt: -1 };

        if (sort === "rating") {
            sortOption = { rating: -1 }
        } else if (sort === "price_low") {
            sortOption = { priceRange: 1 }
        } else if (sort === "price_high") {
            sortOption = { priceRange: -1 }
        }

        const restaurants = await Restaurant.find(queryObj).sort(sortOption)

        res.status(200).json(restaurants)


    } catch (error) {
        console.error(error)
        res.status(500).json({ message: "Internal server error" })
    }
}



export const getFeaturedRestaurants = async (req: Request, res: Response): Promise<void> => {
    try {
        const featured = await Restaurant.find({
            status: "approved",
            $or: [{ featured: true }, { exclusive: true }]
        }).limit(6)

        res.json(featured)
    } catch (error) {
        console.error(error)
        res.status(500).json({ message: "Internal server error" })
    }
}


export const getRestaurantBySlug = async (req: Request, res: Response): Promise<void> => {
    try {
        const restaurant = await Restaurant.findOne({ slug: req.params.slug })

        if (!restaurant) {
            res.status(404).json({
                message: "Restaurant not found"
            })
            return;
        }


        if (restaurant.status !== "approved") {
            let isAuthorized = false
            if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
                try {
                    const token = req.headers.authorization.split(" ")[1]
                    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as { id: string }

                    const user = await User.findById(decoded.id)

                    if (user && (user.role === "admin" || (user.role === "owner" && restaurant.owner.toString() === user._id.toString()))) {
                        isAuthorized = true
                    }
                } catch (error) {
                    // ignore token verify error
                }
            }

            if (!isAuthorized) {
                res.status(404).json({
                    message: "Restaurant not found or pending approval"
                })
                return
            }

        }

        res.json(restaurant)

    } catch (error) {
        console.error(error)
        res.status(500).json({ message: "Internal server error" })
    }
}


export const getRestaurantAvailability = async (req: Request, res: Response): Promise<void> => {
    try {
        const { date } = req.query
        if (!date) {
            res.status(400).json({ message: "Please provide a date" })
            return;
        }

        const restaurant = await Restaurant.findById(req.params.id)

        if (!restaurant) {
            res.status(404).json({ message: "Restaurant not found" })
            return;
        }

        const startOfDay = new Date(date as string);
        startOfDay.setUTCHours(0, 0, 0, 0);

        const endOfDay = new Date(startOfDay);
        endOfDay.setUTCDate(endOfDay.getUTCDate() + 1);

        const bookings = await Booking.find({
            restaurant: restaurant._id,
            date: { $gte: startOfDay, $lt: endOfDay },
            status: "confirmed"
        });

        const availability = restaurant.availableSlots.map((slot) => {
            const bookedSeats = bookings.filter((b) => b.time === slot).reduce((sum, b) => sum + b.guests, 0)

            const totalSeats = restaurant.totalSeats || 20

            const availableSeats = Math.max(0, totalSeats - bookedSeats)
            return {
                time: slot,
                availableSeats,
                isAvailable: availableSeats > 0
            }
        })

        res.json(availability)


    } catch (error) {
        console.error(error)
        res.status(500).json({ message: "Internal server error" })
    }
}