
const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Event title is required"],
      trim: true,
      minlength: 3,
      maxlength: 100,
    },

    description: {
      type: String,
      required: [true, "Event description is required"],
      maxlength: 1000,
    },

    category: {
      type: String,
      required: true,
      enum: [
        "Sports",
        "Technology",
        "Education",
        "Entertainment",
        "Travel",
        "Fitness",
        "Social",
        "Other",
      ],
    },

    image: {
      type: String,
      default: "",
    },

    organizer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    location: {
      address: {
        type: String,
        required: true,
      },

      coordinates: {
        type: {
          type: String,
          enum: ["Point"],
          default: "Point",
        },
        coordinates: {
          type: [Number],
          required: true,
        },
      },
    },

    date: {
      type: Date,
      required: true,
    },

    startTime: {
      type: String,
      required: true,
    },

    endTime: {
      type: String,
      required: true,
    },

    maxParticipants: {
      type: Number,
      required: true,
      min: 2,
      max: 500,
    },

    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    isPrivate: {
      type: Boolean,
      default: false,
    },

    status: {
      type: String,
      enum: ["upcoming", "ongoing", "completed", "cancelled"],
      default: "upcoming",
    },
  },
  {
    timestamps: true,
  }
);

// Geospatial index for location-based event discovery
eventSchema.index({
  "location.coordinates": "2dsphere",
});

const Event = mongoose.model("Event", eventSchema);

module.exports = Event;
