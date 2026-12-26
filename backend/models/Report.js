import mongoose from "mongoose";

export const CATEGORIES = [
  "Wallet / Purse",
  "Mobile / Electronics",
  "ID Card",
  "Keys",
  "Books / Notes",
  "Bag",
  "Bottle / Lunch Box",
  "Clothing",
  "Jewellery / Watch",
  "Documents",
  "Other",
];

export const PLACES = [
  "Main Gate",
  "Library",
  "Canteen",
  "Hostel",
  "Playground",
  "Computer Lab",
  "Admin Block",
  "Parking",
  "Auditorium",
  "Classroom Block",
  "Bus Stop",
  "Other",
];

const reportSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["lost", "found"],
      required: [true, "Report type is required"],
      index: true,
    },
    title: {
      type: String,
      required: [true, "Item title is required"],
      trim: true,
      minlength: [2, "Title must be at least 2 characters"],
      maxlength: [100, "Title cannot exceed 100 characters"],
    },
    category: {
      type: String,
      enum: CATEGORIES,
      required: [true, "Category is required"],
      index: true,
    },
    place: {
      type: String,
      enum: PLACES,
      required: [true, "Campus place is required"],
      index: true,
    },
    landmark: {
      type: String,
      trim: true,
      maxlength: [120, "Landmark cannot exceed 120 characters"],
      default: "",
    },
    date: {
      type: Date,
      required: [true, "Date is required"],
      index: true,
    },
    phone: {
      type: String,
      required: [true, "Contact number is required"],
      trim: true,
      match: [/^[6-9]\d{9}$/, "Please enter a valid 10-digit mobile number"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      minlength: [5, "Description must be at least 5 characters"],
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    photoUrl: {
      type: String,
      default: "",
    },
    photoPublicId: {
      type: String,
      default: "",
    },
    latitude: {
      type: Number,
      default: null,
      min: -90,
      max: 90,
    },
    longitude: {
      type: Number,
      default: null,
      min: -180,
      max: 180,
    },
    status: {
      type: String,
      enum: ["open", "returned"],
      default: "open",
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    ownerName: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

reportSchema.index({ title: "text", description: "text", place: "text", landmark: "text", category: "text" });
reportSchema.index({ status: 1, type: 1, date: -1 });

const Report = mongoose.model("Report", reportSchema);
export default Report;
