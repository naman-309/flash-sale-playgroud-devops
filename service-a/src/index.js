import "dotenv/config";
import app from "./app.js";
import { startOrderSubscriber } from "./subscribers/order.subscriber.js";

const PORT = process.env.PORT || 4001;

// Start Pub/Sub listener
startOrderSubscriber();

// Start HTTP server
app.listen(PORT, () => {
    console.log(`service-a running on port ${PORT}`);
});