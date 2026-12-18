const express = require("express");
const OpenAI = require("openai");

const router = express.Router();

const openAiKey = process.env.OPENAI_API_KEY || process.env.Open_Api;
const openai = openAiKey ? new OpenAI({ apiKey: openAiKey }) : null;

const getLocalChatReply = (message = "") => {
    const text = message.toLowerCase();
    const hasAny = (...words) => words.some((word) => text.includes(word));

    if (hasAny("hi", "hello", "hey")) {
        return "Hi! Ask me about room booking, coworking reservations, wishlist, login, or your account.";
    }

    if (hasAny("price", "cost", "rate", "charge", "fees")) {
        return "Prices depend on the room or coworking space you choose. Open the place details page to check the listed price before booking.";
    }

    if (hasAny("room type", "standard", "deluxe", "suite", "family")) {
        return "Room options include Standard Room, Deluxe Room, Family Suite, and Premium Suite. Pick one from the Room Type dropdown on the Book Room page.";
    }

    if (hasAny("room", "hotel", "book", "booking")) {
        return "To book a room, go to Book Room, enter your name, email, room type, number of rooms, check-in date, and check-out date, then submit.";
    }

    if (hasAny("date", "check in", "check-in", "checkout", "check out")) {
        return "Select your check-in and check-out dates in the booking form. Make sure the check-out date is after the check-in date.";
    }

    if (hasAny("reservation", "reserve", "cowork", "space", "seat")) {
        return "For coworking reservations, open the coworking space page, choose a place, and send your reservation details.";
    }

    if (hasAny("wishlist", "favourite", "favorite", "save")) {
        return "Use the wishlist button on a place to save it. You can view saved places from your wishlist page.";
    }

    if (hasAny("login", "sign in", "signin", "register", "signup", "sign up", "account")) {
        return "Use the account page to log in or create a new account. After login, you can manage reservations and wishlist items.";
    }

    if (hasAny("cancel", "delete", "remove")) {
        return "To cancel or remove something, open the related booking, reservation, or wishlist item and use the available remove option.";
    }

    if (hasAny("contact", "support", "help")) {
        return "Tell me what you need help with: room booking, coworking reservations, wishlist, login, or account support.";
    }

    return "I did not fully understand that. Please ask about booking a room, reserving a coworking space, wishlist, login, prices, or dates.";
};

router.post("/api/chat", async (req, res) => {
    try {
        const userMessage = req.body.message;

        if (!userMessage) {
            return res.status(400).send({
                statuscode: 0,
                message: "Message is required"
            });
        }

        if (!openai) {
            return res.send({
                statuscode: 1,
                reply: getLocalChatReply(userMessage)
            });
        }

        const response = await openai.responses.create({
            model: "gpt-4.1-mini",
            instructions: `
You are a helpful chatbot for a coworking and cafe booking website called WorkWave.
Help users with reservations, room booking, coworking spaces, wishlist, login, and account questions.
Keep answers short, friendly, and simple.
`,
            input: userMessage
        });

        res.send({
            statuscode: 1,
            reply: response.output_text
        });
    } catch (error) {
        console.log("OpenAI chatbot error:", error);

        if (error.status === 429 || error.code === "insufficient_quota") {
            const isQuotaError =
                error.code === "insufficient_quota" ||
                error.message?.toLowerCase().includes("quota");

            if (isQuotaError) {
                return res.send({
                    statuscode: 1,
                    reply: getLocalChatReply(req.body.message)
                });
            }

            return res.status(429).send({
                statuscode: 0,
                message: "OpenAI is receiving too many requests right now. Please wait a moment and try again."
            });
        }

        res.status(500).send({
            statuscode: 0,
            message: error.message || "Chatbot error"
        });
    }
});

module.exports = router;
