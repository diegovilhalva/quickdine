import { Response } from "express";
import { Auth } from "../middlewares/auth.js";
import { Restaurant } from "../models/Restaurant.js";
import { Booking } from "../models/Booking.js";


export const createBooking = async (req: Auth, res: Response): Promise<void> => {
    try {
        const { restaurantId, date, time, guests, occasion, specialRequests } = req.body

        if (!restaurantId || !date || !time || !guests) {
            res.status(400).json({
                message: "Please provide all required reservation details"
            })
            return
        }

        const restaurant = await Restaurant.findById(restaurantId)

        if (!restaurant) {
            res.status(404).json({
                message: "Restaurant not found"
            })
            return
        }

        if (restaurant.status !== "approved") {
            res.status(400).json({ message: "Reservations are not open for this restaurant" })
            return
        }

        const requestedGuests = Number(guests)

        const startOfDay = new Date(date);
        startOfDay.setUTCHours(0, 0, 0, 0);
        const endOfDay = new Date(startOfDay);
        endOfDay.setUTCDate(endOfDay.getUTCDate() + 1);

        const existingBookings = await Booking.find({
            restaurant: restaurantId,
            date: { $gte: startOfDay, $lt: endOfDay },
            time,
            status: "confirmed"
        });

        const bookedSeats = existingBookings.reduce((sum, b) => sum + b.guests, 0)

        const totalSeats = restaurant.totalSeats || 20

        const availableSeats = totalSeats - bookedSeats
        if (requestedGuests > availableSeats) {
            res.status(400).json({
                message: `Unable to reserve. Only ${availableSeats} seats are available for this time slot.`
            })
            return
        }

        const booking = await Booking.create({
            user: req.user?._id,
            restaurant: restaurantId,
            date: new Date(date),
            time,
            guests: Number(guests),
            occasion,
            specialRequests,
            status: "confirmed"
        })

        const populatedBooking = await booking.populate("restaurant", "name location image address")

        res.status(201).json(populatedBooking)

    } catch (error) {
        console.error(error)
        res.status(500).json({ message: "Internal server error" })
    }
}


export const getMyBookings = async (req: Auth, res: Response): Promise<void> => {
    try {
        const bookings = await Booking.find({ user: req.user?._id }).populate("restaurant", "name location image address slug").sort({ date: -1, time: -1 })
        res.json(bookings)
    } catch (error) {
        console.error(error)
        res.status(500).json({ message: "Internal server error" })
    }
}


export const cancelBooking = async (req: Auth, res: Response): Promise<void> => {
    try {
        const booking = await Booking.findById(req.params.id)

        if (!booking) {
            res.status(404).json({
                message: "Booking not found"
            })
            return
        }

        if (booking.user.toString() !== req.user?._id.toString()) {
            res.status(403).json({
                message: "You are not authorized to cancel this booking"
            })
            return
        }

        if (booking.status !== "confirmed") {
            res.status(400).json({ message: `Booking is already ${booking.status}` });
            return;
        }

        booking.status = "cancelled"

        await booking.save()
        const populatedBooking = await booking.populate("restaurant", "name location image address")

        res.status(200).json(populatedBooking)


    } catch (error) {
        console.error(error)
        res.status(500).json({ message: "Internal server error" })
    }
}


