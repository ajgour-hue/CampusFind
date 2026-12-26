import Message from "../models/Message.js";

// @desc   Save contact form message in MongoDB
// @route  POST /api/contact
export const submitContactMessage = async (req, res, next) => {
  try {
    const name = req.body.name.trim();
    const email = req.body.email.trim().toLowerCase();
    const message = req.body.message.trim();

    const saved = await Message.create({ name, email, message });

    res.status(201).json({
      success: true,
      message: "Message sent! We will get back to you soon.",
      data: {
        id: saved._id.toString(),
        createdAt: saved.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
};
