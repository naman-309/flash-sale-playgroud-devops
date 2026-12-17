const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
    const count = await prisma.product.count();

    // Agar DB mein pehle se products hain, dobara duplicate mat daalo
    if (count > 0) {
        console.log("Products already exist, skipping seed.");
        return;
    }

    await prisma.product.createMany({
        data: [
            {
                name: "Wireless Headphones",
                image: "https://via.placeholder.com/300x200?text=Headphones",
                price: 1999,
            },
            {
                name: "Mechanical Keyboard",
                image: "https://via.placeholder.com/300x200?text=Keyboard",
                price: 2499,
            },
            {
                name: "Gaming Mouse",
                image: "https://via.placeholder.com/300x200?text=Mouse",
                price: 999,
            },
        ],
    });

    console.log("Seeded 3 flash-sale products!");
}

main()
    .catch((err) => {
        console.error(err);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });