import jwt from "jsonwebtoken";
import Worker from "../models/Worker.js";

export const protectWorker = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer "))
      return res.status(401).json({ message: "Not authorized – no token." });

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== "worker")
      return res.status(403).json({ message: "Access denied – admin token used on worker route." });

    const worker = await Worker.findById(decoded.id).select("-pin");
    if (!worker)
      return res.status(401).json({ message: "Worker not found." });

    if (!worker.isActive)
      return res.status(403).json({ message: "Account is deactivated." });

    req.worker = worker;
    next();
  } catch (err) {
    res.status(401).json({ message: "Token invalid or expired." });
  }
};
