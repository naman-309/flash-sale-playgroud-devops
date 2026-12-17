require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const os = require("os");

const app = express();
const PORT = process.env.PORT || 4001;

// Security headers, CORS, request logging, JSON body parser
app.use(helmet());
app.use(cors());
app.use(morgan("dev"));
app.use(express.json());

// Har response pe container ID bhejo (load balancing live dekhne ke liye)
app.use((req, res, next) => {
    res.setHeader("X-Instance-ID", os.hostname());
    next();
});

app.get("/health", (req, res) => {  
    res.json({ service: "service-a", status: "ok", instance: os.hostname() });
});

app.listen(PORT, () => {
    console.log(`service-a running on port ${PORT}`);
});