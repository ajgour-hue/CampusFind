import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CATEGORIES, PLACES, validPhone } from "../constants/campus";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getErrorMessage, reportApi } from "../services/api";

const todayString = () => new Date().toISOString().slice(0, 10);

export function ReportSection({ onCreated = null, alt = true, id = "report" }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    type: "lost",
    title: "",
    category: CATEGORIES[0],
    place: PLACES[0],
    date: todayString(),
    phone: user?.phone || "",
    landmark: "",
    description: "",
  });
  const [gps, setGps] = useState(null);
  const [gpsStatus, setGpsStatus] = useState("Location not set");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleCaptureGps = () => {
    if (!navigator.geolocation) {
      return showToast("Your browser does not support location", "error");
    }
    setGpsStatus("Finding your location...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setGps({ lat, lng });
        setGpsStatus(`Location captured (${lat}, ${lng})`);
        showToast("Current location added", "success");
      },
      () => {
        setGpsStatus("Location permission denied");
        showToast("Please allow location access or select a campus place", "error");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      return showToast("Please select an image file", "error");
    }
    if (file.size > 5 * 1024 * 1024) {
      return showToast("Image must be smaller than 5 MB", "error");
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validPhone(form.phone)) {
      return showToast("Please enter a valid 10-digit contact number", "error");
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("type", form.type);
      fd.append("title", form.title.trim());
      fd.append("category", form.category);
      fd.append("place", form.place);
      fd.append("date", form.date);
      fd.append("phone", form.phone.trim());
      fd.append("landmark", form.landmark.trim());
      fd.append("description", form.description.trim());
      if (gps) {
        fd.append("latitude", String(gps.lat));
        fd.append("longitude", String(gps.lng));
      }
      if (photoFile) {
        fd.append("photo", photoFile);
      }

      const res = await reportApi.create(fd);
      showToast(res.message || "Report submitted successfully!", "success");

      setForm({
        type: "lost",
        title: "",
        category: CATEGORIES[0],
        place: PLACES[0],
        date: todayString(),
        phone: user?.phone || "",
        landmark: "",
        description: "",
      });
      setGps(null);
      setGpsStatus("Location not set");
      setPhotoFile(null);
      setPhotoPreview("");

      if (onCreated) {
        await onCreated(res.data);
        document.getElementById("items")?.scrollIntoView({ behavior: "smooth" });
      } else {
        navigate("/items");
      }
    } catch (err) {
      showToast(getErrorMessage(err, "Could not submit report"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id={id} className={`section ${alt ? "alt" : ""}`}>
      <h2 className="title">
        Report an <span>Item</span>
      </h2>

      <form className="report-form" onSubmit={handleSubmit}>
        <div className="type-switch">
          <label>
            <input
              type="radio"
              name="itype"
              value="lost"
              checked={form.type === "lost"}
              onChange={() => setForm((p) => ({ ...p, type: "lost" }))}
            />
            <span>
              <i className="fa-solid fa-circle-exclamation" /> I Lost
            </span>
          </label>
          <label>
            <input
              type="radio"
              name="itype"
              value="found"
              checked={form.type === "found"}
              onChange={() => setForm((p) => ({ ...p, type: "found" }))}
            />
            <span>
              <i className="fa-solid fa-hand-holding-heart" /> I Found
            </span>
          </label>
        </div>

        <div className="form-grid">
          <div className="fg">
            <label htmlFor="iTitle">Item name *</label>
            <input
              id="iTitle"
              type="text"
              placeholder="e.g. Black Wallet"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              required
            />
          </div>

          <div className="fg">
            <label htmlFor="iCat">Category *</label>
            <select
              id="iCat"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              required
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="fg">
            <label htmlFor="iPlace">Campus place *</label>
            <select
              id="iPlace"
              value={form.place}
              onChange={(e) => setForm((p) => ({ ...p, place: e.target.value }))}
              required
            >
              {PLACES.map((pl) => (
                <option key={pl} value={pl}>
                  {pl}
                </option>
              ))}
            </select>
          </div>

          <div className="fg">
            <label htmlFor="iDate">Date *</label>
            <input
              id="iDate"
              type="date"
              max={todayString()}
              value={form.date}
              onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
              required
            />
          </div>

          <div className="fg">
            <label htmlFor="iPhone">Contact number *</label>
            <input
              id="iPhone"
              type="tel"
              maxLength={10}
              placeholder="10 digit mobile number"
              value={form.phone}
              onChange={(e) =>
                setForm((p) => ({ ...p, phone: e.target.value.replace(/\D/g, "") }))
              }
              required
            />
          </div>

          <div className="fg">
            <label htmlFor="iLandmark">Exact landmark</label>
            <input
              id="iLandmark"
              type="text"
              placeholder="e.g. Bench outside the library"
              value={form.landmark}
              onChange={(e) => setForm((p) => ({ ...p, landmark: e.target.value }))}
            />
          </div>

          <div className="fg full">
            <label htmlFor="iDesc">Description *</label>
            <textarea
              id="iDesc"
              rows={3}
              placeholder="Color, brand, identifying marks, what was inside..."
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              required
            />
          </div>

          <div className="fg full">
            <label>GPS Location (optional)</label>
            <div className="gps-row">
              <button type="button" className="btn ghost small" onClick={handleCaptureGps}>
                <i className="fa-solid fa-crosshairs" /> Use my current location
              </button>
              <span className="gps-text">
                {gps && <i className="fa-solid fa-circle-check" style={{ color: "#10b981" }} />}
                {gpsStatus}
              </span>
            </div>
          </div>

          <div className="fg full">
            <label>Photo (optional, max 5 MB)</label>
            <label className="upload" htmlFor="iPhoto">
              <i className="fa-solid fa-cloud-arrow-up" />{" "}
              {photoPreview ? "Change selected photo" : "Select a photo"}
              {photoPreview && <img src={photoPreview} alt="preview" />}
            </label>
            <input
              id="iPhoto"
              type="file"
              accept="image/*"
              hidden
              onChange={handlePhotoChange}
            />
          </div>
        </div>

        <button className="btn primary" type="submit" disabled={submitting}>
          <i className="fa-solid fa-paper-plane" />{" "}
          {submitting ? "Submitting..." : "Submit Report"}
        </button>
      </form>
    </section>
  );
}

export default function ReportItem() {
  return <ReportSection alt={false} />;
}
