import jwt from "jsonwebtoken";
import ApiResponse from "../utils/apiResponse.js";
const JWT_SECRET = process.env.JWT_SECRET;

export const validateJwt = (req, res, next) => {
  const authHeader = req.headers["authorization"];

  if (!authHeader) {
    return res.status(401).json(ApiResponse.error("Authorization header missing", 401));
  }

  const token = authHeader.split(" ")[1];
  if (!token) {
    return res.status(401).json(ApiResponse.error("Token not provided", 401));
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      if (err.name === "TokenExpiredError") {
        return res.status(401).json(ApiResponse.error("Token expired, please login again", 401));
      } else {
        return res.status(401).json(ApiResponse.error("Invalid token", 401));
      }
    }
    req.user = decoded; 
    next();
  });
};
