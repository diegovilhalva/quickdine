import "dotenv/config";
import express, { NextFunction, Request, Response } from 'express';
import cors from "cors";
import connectDB from "./config/db.js";
import authRouter from "./routes/authRoutes.js";
import restaurantRouter from "./routes/restaurantRoutes.js";
import bookingRouter from "./routes/bookingRoutes.js";
import multer from "multer";
import ownerRouter from "./routes/ownerRoutes.js";
import adminRouter from "./routes/adminRouter.js";

const app = express();

const allowedOrigins = process.env.CLIENT_URL?.split(",") || ["http://localhost:5173"];

app.use(cors({
    origin: allowedOrigins,
    credentials: true,
}))

app.use(express.json());

const port = process.env.PORT || 3000;

app.get('/', (_req: Request, res: Response) => {
    res.send('Server is Live!');
});

app.use("/api/auth", authRouter)
app.use("/api/restaurants", restaurantRouter)
app.use("/api/bookings", bookingRouter)
app.use("/api/owner", ownerRouter)
app.use("/api/admin",adminRouter)

app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof multer.MulterError) {
        res.status(400).json({ message: err.message }); 
        return;
    }
    if (err.message === "Only image files are allowed") {
        res.status(400).json({ message: err.message });
        return;
    }
    console.error(err.stack);
    res.status(500).json({ message: "Something went wrong" });
});

const startServer = async () => {
    await connectDB()
    app.listen(port, () => {
        console.log(`Server is running at http://localhost:${port}`);

    })
}




startServer()