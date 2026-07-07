import { Document } from "mongoose";
import { model, Schema } from "mongoose"

export interface IUser extends Document {
    name: string;
    email: string;
    password?: string;
    phone?: string;
    role: "user" | "admin" | "owner"
    createdAt: Date
    updatedAt: Date
}

const UserSchema = new Schema<IUser>({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true
    },
    password: {
        type: String,
        required: true,
        minlength: 8
    },
    phone: {
        type: String,
        trim: true,
        minlength: 8
    },
    role: {
        type: String,
        enum: ["user", "owner", "admin"],
        default: "user"
    },

}, { timestamps: true })

// remove password whe convertiong to JSON

UserSchema.set("toJSON", {
    transform: (doc, ret) => {
        delete ret.password;
        return ret;
    }
})


export const User = model<IUser>("User", UserSchema)
