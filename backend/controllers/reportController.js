import mongoose from "mongoose";
import Report from "../models/Report.js";
import { deleteReportImage, uploadReportImage } from "../middleware/uploadMiddleware.js";

const escapeRegex = (str = "") => String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const serializeReport = (doc) => ({
  id: doc._id.toString(),
  type: doc.type,
  title: doc.title,
  category: doc.category,
  place: doc.place,
  landmark: doc.landmark || "",
  date: doc.date,
  phone: doc.phone,
  description: doc.description,
  photoUrl: doc.photoUrl || "",
  latitude: doc.latitude,
  longitude: doc.longitude,
  status: doc.status,
  owner: doc.owner?.toString ? doc.owner.toString() : doc.owner,
  ownerName: doc.ownerName,
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
});

// @desc   Get paginated reports with search, filters, and sort
// @route  GET /api/reports
export const getReports = async (req, res, next) => {
  try {
    const {
      search = "",
      type = "",
      category = "",
      status = "",
      mine = "",
      sort = "date_desc",
    } = req.query;

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const skip = (page - 1) * limit;

    const query = {};

    if (type === "lost" || type === "found") query.type = type;
    if (status === "open" || status === "returned") query.status = status;
    if (category && category !== "all") query.category = category;
    if (mine === "true" && req.user) query.owner = req.user._id;

    const trimmedSearch = String(search).trim();
    if (trimmedSearch) {
      const rx = new RegExp(escapeRegex(trimmedSearch), "i");
      query.$or = [
        { title: rx },
        { description: rx },
        { place: rx },
        { landmark: rx },
        { category: rx },
        { ownerName: rx },
      ];
    }

    const sortMap = {
      date_desc: { date: -1, createdAt: -1 },
      date_asc: { date: 1, createdAt: -1 },
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
    };
    const sortQuery = sortMap[sort] || sortMap.date_desc;

    const [reports, total] = await Promise.all([
      Report.find(query).sort(sortQuery).skip(skip).limit(limit).lean(),
      Report.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: reports.map(serializeReport),
      pagination: {
        total,
        page,
        limit,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc   Get dynamic dashboard statistics from MongoDB
// @route  GET /api/reports/stats
export const getStats = async (req, res, next) => {
  try {
    const [totalLost, totalFound, totalReturned, totalReports, myReports] = await Promise.all([
      Report.countDocuments({ type: "lost", status: "open" }),
      Report.countDocuments({ type: "found", status: "open" }),
      Report.countDocuments({ status: "returned" }),
      Report.countDocuments({}),
      req.user ? Report.countDocuments({ owner: req.user._id }) : Promise.resolve(0),
    ]);

    res.status(200).json({
      success: true,
      stats: {
        totalLost,
        totalFound,
        totalReturned,
        totalReports,
        myReports,
      },
    });
  } catch (err) {
    next(err);
  }
};

// @desc   Get single report by ID
// @route  GET /api/reports/:id
export const getReportById = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report ID.",
      });
    }

    const report = await Report.findById(req.params.id).lean();
    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found.",
      });
    }

    res.status(200).json({
      success: true,
      data: serializeReport(report),
    });
  } catch (err) {
    next(err);
  }
};

// @desc   Create a new lost/found report
// @route  POST /api/reports
export const createReport = async (req, res, next) => {
  try {
    const {
      type,
      title,
      category,
      place,
      landmark = "",
      date,
      phone,
      description,
      latitude,
      longitude,
    } = req.body;

    const { photoUrl, photoPublicId } = await uploadReportImage(req.file, req);

    const parsedLat =
      latitude !== undefined && latitude !== "" && latitude !== null ? Number(latitude) : null;
    const parsedLng =
      longitude !== undefined && longitude !== "" && longitude !== null ? Number(longitude) : null;

    const report = await Report.create({
      type,
      title: title.trim(),
      category,
      place,
      landmark: landmark.trim(),
      date: new Date(date),
      phone: phone.trim(),
      description: description.trim(),
      photoUrl,
      photoPublicId,
      latitude: Number.isFinite(parsedLat) ? parsedLat : null,
      longitude: Number.isFinite(parsedLng) ? parsedLng : null,
      status: "open",
      owner: req.user._id,
      ownerName: req.user.name,
    });

    res.status(201).json({
      success: true,
      message: "Report submitted successfully!",
      data: serializeReport(report),
    });
  } catch (err) {
    next(err);
  }
};

// @desc   Update an existing report (owner only)
// @route  PATCH /api/reports/:id
export const updateReport = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid report ID." });
    }

    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ success: false, message: "Report not found." });
    }

    if (report.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to edit this report.",
      });
    }

    const allowedFields = ["type", "title", "category", "place", "landmark", "date", "phone", "description", "status"];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        if (field === "date") {
          report.date = new Date(req.body.date);
        } else if (typeof req.body[field] === "string") {
          report[field] = req.body[field].trim();
        } else {
          report[field] = req.body[field];
        }
      }
    }

    if (req.body.latitude !== undefined) {
      const val = req.body.latitude === "" || req.body.latitude === null ? null : Number(req.body.latitude);
      report.latitude = Number.isFinite(val) ? val : null;
    }
    if (req.body.longitude !== undefined) {
      const val = req.body.longitude === "" || req.body.longitude === null ? null : Number(req.body.longitude);
      report.longitude = Number.isFinite(val) ? val : null;
    }

    if (req.file) {
      const oldPublicId = report.photoPublicId;
      const uploaded = await uploadReportImage(req.file, req);
      report.photoUrl = uploaded.photoUrl;
      report.photoPublicId = uploaded.photoPublicId;
      if (oldPublicId) await deleteReportImage(oldPublicId);
    } else if (String(req.body.removePhoto) === "true" && report.photoPublicId) {
      await deleteReportImage(report.photoPublicId);
      report.photoUrl = "";
      report.photoPublicId = "";
    }

    await report.save();

    res.status(200).json({
      success: true,
      message: "Report updated successfully!",
      data: serializeReport(report),
    });
  } catch (err) {
    next(err);
  }
};

// @desc   Mark report as returned (owner only)
// @route  PATCH /api/reports/:id/returned
export const markReportReturned = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid report ID." });
    }

    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ success: false, message: "Report not found." });
    }

    if (report.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this report.",
      });
    }

    report.status = "returned";
    await report.save();

    res.status(200).json({
      success: true,
      message: "Item marked as returned!",
      data: serializeReport(report),
    });
  } catch (err) {
    next(err);
  }
};

// @desc   Delete report (owner only)
// @route  DELETE /api/reports/:id
export const deleteReport = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid report ID." });
    }

    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ success: false, message: "Report not found." });
    }

    if (report.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to delete this report.",
      });
    }

    if (report.photoPublicId) {
      await deleteReportImage(report.photoPublicId);
    }

    await report.deleteOne();

    res.status(200).json({
      success: true,
      message: "Report deleted successfully.",
      id: req.params.id,
    });
  } catch (err) {
    next(err);
  }
};
