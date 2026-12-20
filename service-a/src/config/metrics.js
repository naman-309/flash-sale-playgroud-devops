import client from "prom-client";

// Node.js ke default CPU, memory, event-loop metrics auto collect karo
export const register = new client.Registry();
client.collectDefaultMetrics({ register });

// Custom counter: kitni requests aayi (method, route, status ke saath)
export const httpRequestsTotal = new client.Counter({
    name: "http_requests_total",
    help: "Total number of HTTP requests",
    labelNames: ["method", "route", "status_code"],
    registers: [register],
});

// Middleware: har finished response pe counter +1 karo
export const metricsMiddleware = (req, res, next) => {
    res.on("finish", () => {
        const route = req.route ? req.baseUrl + req.route.path : req.path;
        httpRequestsTotal.inc({
            method: req.method,
            route,
            status_code: res.statusCode,
        });
    });
    next();
};