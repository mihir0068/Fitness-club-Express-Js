import nodemailer from "nodemailer";
import path from "path";
import fs from "fs";
// Create transporter using Gmail SMTP
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD
    }
});


const loadTemplate = (fileName, replacements) => {
    const templatePath = path.resolve("email-template", fileName);
    let html = fs.readFileSync(templatePath, "utf-8");
    Object.keys(replacements).forEach(key => {
        html = html.replace(new RegExp(`{{${key}}}`, "g"), replacements[key]);
    });
    return html;
};

export const sendPlanExpiryEmail = async (member) => {
    const html = loadTemplate("PlanExpiryReminder.html", {
        firstName: member.firstName,
        planName: member.planName,
        endDate: member.endDate
    });
    await transporter.sendMail({
        from: `"Fitness Club" <${process.env.EMAIL_USER}>`,
        to: member.email,
        subject: "Your Plan is Expiring Soon!",
        html
    });
};

export const sendPendingPaymentAfterExpiryEmail = async (member) => {
    const html = loadTemplate("PendingPaymentNotify.html", {
        firstName: member.firstName,
        planName: member.planName,
        endDate: member.endDate,
        pendingAmount: member.pendingAmount
    });
    await transporter.sendMail({
        from: `"Fitness Club" <${process.env.EMAIL_USER}>`,
        to: member.email,
        subject: "Pending Payment Reminder",
        html
    });
};

export const sendEmailToNewMember = async (memberData) => {
    try {
        const templatePath = path.resolve("email-template", "NewMemberEmail.html");
        console.log(templatePath);
        let htmlTemplate = fs.readFileSync(templatePath, "utf-8");

        // Replace placeholders in template with member data
        htmlTemplate = htmlTemplate
            .replace(/{{firstName}}/g, memberData.firstName)
            .replace(/{{lastName}}/g, memberData.lastName)
            .replace(/{{planName}}/g, memberData.planName)
            .replace(/{{startDate}}/g, memberData.startDate)
            .replace(/{{endDate}}/g, memberData.endDate);

        await transporter.sendMail({
            from: `"Fitness Club" <${process.env.EMAIL_USER}>`,
            to: memberData.email,
            subject: "Welcome to Fitness Club! 🎉",
            html: htmlTemplate
        });

        console.log(`Email sent to ${memberData.email}`);
    } catch (error) {
        console.error("Error sending email:", error);
    }
};
const sendEmail = async (to, subject, text) => {
    try {
        await transporter.sendMail({
            from: '"Gym Management" <your-email@gmail.com>',
            to,
            subject,
            text,
        });
        console.log("Email sent successfully to", to);
    } catch (error) {
        console.error("Error sending email:", error);
    }
};
