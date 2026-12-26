import { useEffect, useState } from "react";
import {
  CATEGORIES,
  CATEGORY_ICONS,
  COLLEGE,
  PLACES,
  formatLongDate,
  getDateInputValue,
  validPhone,
} from "../constants/campus";
import { getErrorMessage, reportApi } from "../services/api";
import { useToast } from "../context/ToastContext";

export default function ItemModal({ item, currentUserId, onClose, onUpdated, onDeleted }) {
  const { showToast } = useToast();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    type: item?.type || "lost",
    title: item?.title || "",
    category: item?.category || CATEGORIES[0],
    place: item?.place || PLACES[0],
    landmark: item?.landmark || "",
    date: getDateInputValue(item?.date),
    phone: item?.phone || "",
    description: item?.description || "",
  });
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(item?.photoUrl || "");
  const [removePhoto, setRemovePhoto] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!item) return null;

  const isOwner = Boolean(currentUserId && String(item.owner) === String(currentUserId));
  const icon = CATEGORY_ICONS[item.category] || "box";
  const mapUrl =
    item.latitude !== null && item.latitude !== undefined && item.longitude !== null && item.longitude !== undefined
      ? `https://www.google.com/maps?q=${item.latitude},${item.longitude}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${item.place} ${COLLEGE.name} ${COLLEGE.address}`
        )}`;
  const waUrl = `https://wa.me/91${item.phone}?text=${encodeURIComponent(
    `Hi, I saw your post about "${item.title}" on CampusFind and I'm contacting you about it.`
  )}`;

  const handleMarkReturned = async () => {
    setBusy(true);
    try {
      const res = await reportApi.markReturned(item.id);
      showToast(res.message || "Item marked as returned", "success");
      onUpdated(res.data);
      onClose();
    } catch (err) {
      showToast(getErrorMessage(err, "Could not update the report"), "error");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this post?")) return;
    setBusy(true);
    try {
      await reportApi.remove(item.id);
      showToast("Post deleted", "info");
      onDeleted(item.id);
      onClose();
    } catch (err) {
      showToast(getErrorMessage(err, "Could not delete the report"), "error");
    } finally {
      setBusy(false);
    }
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
    setRemovePhoto(false);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!validPhone(form.phone)) {
      return showToast("Please enter a valid 10-digit contact number", "error");
    }

    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (photoFile) {
        fd.append("photo", photoFile);
      } else if (removePhoto) {
        fd.append("removePhoto", "true");
      }

      const res = await reportApi.update(item.id, fd);
      showToast(res.message || "Report updated successfully!", "success");
      onUpdated(res.data);
      setEditing(false);
      onClose();
    } catch (err) {
      showToast(getErrorMessage(err, "Could not update the report"), "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-box">
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close modal">
          <i className="fa-solid fa-xmark" />
        </button>

        {!editing ? (
          <>
            <div className="m-img">
              {item.photoUrl ? (
                <img src={item.photoUrl} alt={item.title} />
              ) : (
                <i className={`fa-solid fa-${icon}`} />
              )}
              <span className={`badge ${item.type}`}>{item.type}</span>
              {item.status === "returned" && <span className="badge returned">Returned</span>}
            </div>

            <div className="m-body">
              <h2>{item.title}</h2>
              <div>
                <span className="cat-tag">{item.category}</span>
                {item.status === "returned" && (
                  <span className="cat-tag returned-tag">Returned</span>
                )}
              </div>
              <p className="desc">{item.description}</p>

              <div className="m-row">
                <i className="fa-solid fa-location-dot" />
                <span>
                  {item.place}
                  {item.landmark ? ` - ${item.landmark}` : ""}
                </span>
              </div>
              <div className="m-row">
                <i className="fa-regular fa-calendar" />
                <span>{formatLongDate(item.date)}</span>
              </div>
              <div className="m-row">
                <i className="fa-solid fa-user" />
                <span>Posted by {item.ownerName}</span>
              </div>
              <div className="m-row">
                <i className="fa-solid fa-phone" />
                <span>+91 {item.phone}</span>
              </div>

              <div className="m-actions">
                <a className="btn primary small" href={`tel:+91${item.phone}`}>
                  <i className="fa-solid fa-phone" /> Call Now
                </a>
                <a className="btn whatsapp small" href={waUrl} target="_blank" rel="noreferrer">
                  <i className="fa-brands fa-whatsapp" /> WhatsApp
                </a>
                <a className="btn ghost small" href={mapUrl} target="_blank" rel="noreferrer">
                  <i className="fa-solid fa-map-location-dot" /> View on Map
                </a>

                {isOwner && item.status === "open" && (
                  <button
                    type="button"
                    className="btn success small"
                    onClick={handleMarkReturned}
                    disabled={busy}
                  >
                    <i className="fa-solid fa-check" /> Mark Returned
                  </button>
                )}

                {isOwner && (
                  <button
                    type="button"
                    className="btn ghost small"
                    onClick={() => setEditing(true)}
                    disabled={busy}
                  >
                    <i className="fa-solid fa-pen" /> Edit
                  </button>
                )}

                {isOwner && (
                  <button
                    type="button"
                    className="btn danger small"
                    onClick={handleDelete}
                    disabled={busy}
                  >
                    <i className="fa-solid fa-trash" /> Delete
                  </button>
                )}
              </div>
            </div>
          </>
        ) : (
          <div className="m-body">
            <h2>Edit Report</h2>
            <form className="report-form inline-edit" onSubmit={handleEditSubmit}>
              <div className="type-switch">
                <label>
                  <input
                    type="radio"
                    name="editType"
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
                    name="editType"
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
                  <label>Item name *</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  />
                </div>
                <div className="fg">
                  <label>Category *</label>
                  <select
                    required
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="fg">
                  <label>Campus place *</label>
                  <select
                    required
                    value={form.place}
                    onChange={(e) => setForm((p) => ({ ...p, place: e.target.value }))}
                  >
                    {PLACES.map((pl) => (
                      <option key={pl} value={pl}>
                        {pl}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="fg">
                  <label>Date *</label>
                  <input
                    type="date"
                    required
                    max={new Date().toISOString().slice(0, 10)}
                    value={form.date}
                    onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
                  />
                </div>
                <div className="fg">
                  <label>Contact number *</label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={form.phone}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, phone: e.target.value.replace(/\D/g, "") }))
                    }
                  />
                </div>
                <div className="fg">
                  <label>Exact landmark</label>
                  <input
                    type="text"
                    value={form.landmark}
                    onChange={(e) => setForm((p) => ({ ...p, landmark: e.target.value }))}
                  />
                </div>
                <div className="fg full">
                  <label>Description *</label>
                  <textarea
                    rows={3}
                    required
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  />
                </div>
                <div className="fg full">
                  <label>Photo</label>
                  <label className="upload" htmlFor="editPhoto">
                    <i className="fa-solid fa-cloud-arrow-up" />{" "}
                    {photoPreview ? "Change photo" : "Select a photo"}
                    {photoPreview && <img src={photoPreview} alt="preview" />}
                  </label>
                  <input
                    id="editPhoto"
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={handlePhotoChange}
                  />
                  {photoPreview && (
                    <button
                      type="button"
                      className="btn ghost small"
                      style={{ marginTop: 10, alignSelf: "flex-start" }}
                      onClick={() => {
                        setPhotoFile(null);
                        setPhotoPreview("");
                        setRemovePhoto(true);
                      }}
                    >
                      <i className="fa-solid fa-xmark" /> Remove Photo
                    </button>
                  )}
                </div>
              </div>

              <div className="m-actions">
                <button type="submit" className="btn primary small" disabled={busy}>
                  <i className="fa-solid fa-floppy-disk" /> {busy ? "Saving..." : "Save Changes"}
                </button>
                <button
                  type="button"
                  className="btn ghost small"
                  onClick={() => setEditing(false)}
                  disabled={busy}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
