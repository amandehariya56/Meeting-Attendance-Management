import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

const testEmail = async () => {
  try {
    const transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const info = await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: process.env.EMAIL_USER || "test@example.com",
      subject: "Test Email - Attendance Management System",
      text: "Nodemailer email transport setup is working successfully.",
    });

    
    

    process.exit(0);
  } catch (error) {
    console.error("❌ Email sending failed:", error);
    process.exit(1);
  }
};

testEmail();