const Notification = require("../models/notification.model");
const NOTIFICATION_TYPES = require("../utils/notificationTypes");


const createNotification = async ({
  io,
  recipient,
  sender = null,
  type,
  title,
  message,
  relatedEvent = null,
}) => {
  try {
    if (!recipient || !type || !title || !message) {
      throw new Error("Required notification fields are missing");
    }

    const notification = await Notification.create({
      recipient,
      sender,
      type,
      title,
      message,
      relatedEvent,
    });

    if (io) {
      io.to(`user:${recipient.toString()}`).emit(
        "new_notification",
        notification
      );
    }

    return notification;
  } catch (error) {
    console.error("Notification creation error:", error);
    return null;
  }
};



const createBulkNotifications = async (notifications = [], io) => {
  try {
    if (!Array.isArray(notifications) || notifications.length === 0) {
      return [];
    }

    const savedNotifications = await Notification.insertMany(
      notifications,
      { ordered: false }
    );

    if (io) {
      savedNotifications.forEach((notification) => {
        io.to(`user:${notification.recipient.toString()}`).emit(
          "new_notification",
          notification
        );
      });
    }

    return savedNotifications;
  } catch (error) {
    console.error("Bulk notification creation error:", error);
    return [];
  }
};


module.exports = {
  createNotification,
  createBulkNotifications,
};
