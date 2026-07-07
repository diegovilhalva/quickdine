import { Request, Response } from "express"
import jwt from "jsonwebtoken"
import { User } from "../models/User.js"
import bcrypt from "bcrypt"
import { Auth } from "../middlewares/auth.js"

const generateToken = (id: string) => {
    return jwt.sign({ id }, process.env.JWT_SECRET as string, {
        expiresIn: "30d"
    })
}


export const register = async (req: Request, res: Response): Promise<void> => {
    try {
        const { name, email, password, phone, role } = req.body
        if (!name || !email || !password) {
            res.status(400).json({
                message: "Please enter all required fields"
            })
            return;
        }

        const existedUser = await User.findOne({ email })

        if (existedUser) {
            res.status(400).json({
                message: "User already exists"
            })
            return
        }

        const salt = await bcrypt.genSalt(10)
        const hashedPassaword = await bcrypt.hash(password, salt)

        const user = await User.create({
            name,
            email,
            password: hashedPassaword,
            phone,
            role
        })

        if (user) {
            res.status(201).json({
                _id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role,
                token: generateToken(user._id.toString())
            })
        } else {
            res.status(400).json({ message: "Invalid user data" })
        }

    } catch (error) {
        if (error instanceof Error && error.name === "ValidationError") {
            res.status(400).json({ message: error.message });
            return;
        }
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
}

export const login = async (req: Request, res: Response): Promise<void> => {
    try {
        const { email, password } = req.body
        if (!email || !password) {
            res.status(400).json({
                message: "Please provide your credentials"
            })
            return;
        }

        const user = await User.findOne({ email })

        if (!user) {
            res.status(401).json({
                message: "Invalid email or password"
            })
            return
        }


        const isMatch = await bcrypt.compare(password, user.password || "")
        if (!isMatch) {
            res.status(401).json({
                message: "Invalid email or password"
            })
            return
        }

        res.status(200).json({
            _id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            token: generateToken(user._id.toString())
        })
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
}



export const getMe = async (req: Auth, res: Response) => {
    try {
        if (!req.user) {
            res.status(401).json({
                message: "Not authorized"
            })
            return
        }
        res.json(req.user)
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Internal server error" });
    }
}