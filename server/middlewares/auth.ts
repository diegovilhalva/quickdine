import { NextFunction, Request, Response } from "express";
import { IUser, User } from "../models/User.js";
import jwt from "jsonwebtoken"

export interface Auth extends Request {
    user?: IUser;
}


export const protect = async (req: Auth, res: Response, next: NextFunction): Promise<void> => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer")) {
        res.status(401).json({ message: "No token provided" });
        return;
    }

    try {
        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { id: string };

        const user = await User.findById(decoded.id).select("-password");
        if (!user) {
            res.status(401).json({ message: "Not authorized, user not found" });
            return;
        }

        req.user = user;
        next();
    } catch (error) {
        console.error("Auth middleware error:", error);
        res.status(401).json({ message: "Not authorized, token failed" });
    }
};





export const adminOnly = (req: Auth, res: Response, next: NextFunction): void => {
    if (req.user && req.user.role === "admin") {
        next()
    } else {
        res.status(403).json({ message: "Access denied, admin role required" })
    }
}



export const ownerOnly = (req: Auth, res: Response, next: NextFunction): void => {
    if (req.user && (req.user.role === "owner" || req.user.role === "admin")) {
        next()
    } else {
        res.status(403).json({ message: "Access denied, owner role required" })
    }
}
