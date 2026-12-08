import express from "express";
import orderRoutes from "./routes/order_routes.js";
import customerRoutes from "./routes/customer_routes.js";
import selectRoutes from "./routes/select_routes.js";
import analyticsRoutes from "./routes/analytics_routes.js";

const app = express();

app.use(express.json());

app.use("/api/orders", orderRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api", selectRoutes);
app.use("/api/analytics", analyticsRoutes);

app.get("/", (req, res) => {
    res.json({ message: "Cosmetic shop API is running" });
});

export default app;