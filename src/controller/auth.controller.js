import prisma from "../config/db.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import ApiResponse from "../utils/apiResponse.js";
import RegisterResponse from "../payload/response/RegisterResponse.js";
import { response } from "express";

const JWT_SECRET = process.env.JWT_SECRET;

const generateToken = (user) => {
    return jwt.sign(
        {
            userId: user.id,
            mobileNo: user.mobileNo,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
        },
        JWT_SECRET,
        { expiresIn: "1h" }
    );
};
export const sendOtp = async (req, res, next) => {
    try {
        const { mobileNo } = req.body;
        console.log("Mobile no for otp:", mobileNo);

        if (!mobileNo) {
            return res
                .status(400)
                .json(ApiResponse.error("Mobile number is required", 400));
        }

        const existingOtp = await prisma.otp.findFirst({
            where: { mobileNo },
        });

        const cooldownMinutes = 15;
        const maxAttempts = 5;

        if (existingOtp) {
            const minutesSinceLastTry =
                (Date.now() - new Date(existingOtp.updatedAt)) / 60000;

            if (existingOtp.noOfTry >= maxAttempts && minutesSinceLastTry < cooldownMinutes) {
                return res
                    .status(429)
                    .json(
                        ApiResponse.error(
                            `Too many attempts. Try again after ${Math.ceil(
                                cooldownMinutes - minutesSinceLastTry
                            )} minutes.`,
                            429
                        )
                    );
            }

            // Reset attempt count if cooldown passed
            let newTryCount =
                minutesSinceLastTry >= cooldownMinutes
                    ? 1
                    : existingOtp.noOfTry + 1;

            const otp = Math.floor(100000 + Math.random() * 900000).toString();

            await prisma.otp.update({
                where: { id: existingOtp.id },
                data: {
                    otp,
                    noOfTry: newTryCount,
                    updatedAt: new Date(),
                },
            });

            console.log(`OTP for ${mobileNo}: ${otp}`);
            return res
                .status(200)
                .json(ApiResponse.success("OTP sent successfully", otp));
        }

        // No record exists → create new
        const otp = Math.floor(100000 + Math.random() * 900000).toString();

        await prisma.otp.create({
            data: {
                mobileNo,
                otp,
                noOfTry: 1,
            },
        });

        console.log(`OTP for ${mobileNo}: ${otp}`);
        res
            .status(200)
            .json(ApiResponse.success("OTP sent successfully", otp));

    } catch (err) {
        next(err);
    }
};


export const verifyOtp = async (req, res, next) => {
    try {
        const { mobileNo, otp } = req.body;
        console.log(mobileNo, otp)
        if (!mobileNo || !otp) {
            return res
                .status(400)
                .json(ApiResponse.error("Mobile number and OTP are required", 400));
        }

        const otpRecord = await prisma.otp.findFirst({
            where: { mobileNo },
        });

        if (!otpRecord) {
            return res
                .status(404)
                .json(ApiResponse.error("No OTP found for this number", 404));
        }

        // OTP mismatch → increment try count
        if (otpRecord.otp !== otp) {
            await prisma.otp.update({
                where: { id: otpRecord.id },
                data: { noOfTry: otpRecord.noOfTry + 1 },
            });
            return res.status(400).json(ApiResponse.error("Invalid OTP", 400));
        }

        // OTP matched → fetch user
        const user = await prisma.users.findFirst({
            where: { mobileNo },
            include: { gyms: true },
        });

        if (!user) {
            return res
                .status(404)
                .json(ApiResponse.error("User not found for this mobile number", 404));
        }

        // Remove OTP record after successful verification
        await prisma.otp.delete({
            where: { id: otpRecord.id },
        });

        // Generate token (pass full user object if needed)
        const token = generateToken(user);


        // Return user details + token
        res.status(200).json(
            ApiResponse.successWithToken(
                "OTP verified successfully",
                new RegisterResponse(user),
                token,
                null
            )
        );
    } catch (err) {
        next(err);
    }
};


export const registerUser = async (req, res, next) => {
    try {
        const { firstName, lastName, email, mobileNo, password, gyms } = req.body;

        if (!firstName || !lastName || !email || !mobileNo || !password) {
            return res.status(400).json(ApiResponse.error("First name, last name, email, mobile, and password are required", 400));
        }

        // Check if user exists
        const existingUser = await prisma.users.findFirst({
            where: { OR: [{ email }, { mobileNo }] },
        });

        if (existingUser) {
            return res.status(400).json(ApiResponse.error("User already exists with this email or mobile", 400));
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        // Create user and gyms in one transaction
        const user = await prisma.users.create({
            data: {
                firstName,
                lastName,
                email,
                mobileNo,
                password: hashedPassword,
                gyms: gyms && gyms.length > 0
                    ? {
                        create: gyms.map(g => ({
                            name: g.name,
                            location: g.location,
                        })),
                    }
                    : undefined,
            },
            include: {
                gyms: true,
            },
        });

        const token = generateToken(user);

        res.status(201).json(ApiResponse.successWithToken("User registered successfully",
            new RegisterResponse(user),
            token,
            null));
    } catch (err) {
        next(err);
    }
};

export const loginUser = async (req, res, next) => {
    try {
        const { mobileNo, email, password, pin } = req.body;

        // Require at least one identifier
        if (!mobileNo && !email) {
            return res
                .status(400)
                .json(ApiResponse.error("Email or Mobile number is required", 400));
        }

        // Require at least one credential type
        if (!password && !pin) {
            return res
                .status(400)
                .json(ApiResponse.error("Password or PIN is required", 400));
        }

        // Find user by email or mobile
        const user = await prisma.users.findFirst({
            where: {
                OR: [
                    email ? { email } : undefined,
                    mobileNo ? { mobileNo } : undefined,
                ].filter(Boolean),
            },
            // include: { gyms: true }
        });

        if (!user) {
            return res.status(404).json(ApiResponse.error("User not found", 404));
        }

        // Validate credentials
        if (password) {
            const isPasswordValid = await bcrypt.compare(password, user.password);
            if (!isPasswordValid) {
                return res.status(400).json(ApiResponse.error("Invalid credentials", 400));
            }
        } else if (pin) {
            const isPinValid = await bcrypt.compare(pin, user.pin);
            if (!isPinValid) {
                return res.status(400).json(ApiResponse.error("Invalid PIN", 400));
            }
        }

        // Generate token
        const token = generateToken(user);

        res.status(200).json(
            ApiResponse.successWithToken(
                "Login successful",
                new RegisterResponse(user),
                token,
                null
            )
        );
    } catch (err) {
        next(err);
    }
};

export const setPin = async (req, res, next) => {
  try {
    const { pin } = req.body;

    if (!pin) {
      return res.status(400).json(ApiResponse.error("PIN is required", 400));
    }

    if (!/^\d{4,6}$/.test(pin)) {
      return res.status(400).json(ApiResponse.error("PIN must be 4 to 6 digits", 400));
    }

    // ✅ Require JWT — userId comes from validateJwt middleware
    if (!req.user?.userId) {
      return res.status(401).json(ApiResponse.error("Unauthorized: Missing or invalid token", 401));
    }

    const user = await prisma.users.findUnique({
      where: { id: Number(req.user.userId) }
    });

    if (!user) {
      return res.status(404).json(ApiResponse.error("User not found", 404));
    }

    // Hash the PIN`
    const hashedPin = await bcrypt.hash(pin, 10);

    const updatedUser = await prisma.users.update({
      where: { id: user.id },
      data: { pin: hashedPin }
    });

    // Return only safe data
    const userDto = {
      id: updatedUser.id,
      firstName: updatedUser.firstName,
      lastName: updatedUser.lastName,
      email: updatedUser.email,
      mobileNo: updatedUser.mobileNo,
      pinSet: true
    };

    return res
      .status(200)
      .json(ApiResponse.success("PIN set successfully", userDto));
  } catch (err) {
    next(err);
  }
};