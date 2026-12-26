import { useState } from "react";
import { validEmail } from "../constants/campus";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { contactApi, getErrorMessage } from "../services/api";

export function ContactSection({ alt = false, id = "contact" }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: user?.name || "",
    email: user?.email || "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validEmail(form.email)) {
      return showToast("Please enter a valid email address", "error");
    }
    if (form.message.trim().length < 5) {
      return showToast("Please enter a message (at least 5 characters)", "error");
    }

    setSubmitting(true);
    try {
      const res = await contactApi.send({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        message: form.message.trim(),
      });
      showToast(res.message || "Message sent. We will get back to you soon!", "success");
      setForm({
        name: user?.name || "",
        email: user?.email || "",
        message: "",
      });
    } catch (err) {
      showToast(getErrorMessage(err, "Could not send your message"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id={id} className={`section ${alt ? "alt" : ""}`}>
      <h2 className="title">
        Contact <span>Us</span>
      </h2>

      <form className="contact-form" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Your name"
          value={form.name}
          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          required
        />
        <input
          type="email"
          placeholder="Your email"
          value={form.email}
          onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
          required
        />
        <textarea
          rows={4}
          placeholder="Your message"
          value={form.message}
          onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
          required
        />
        <button className="btn primary" type="submit" disabled={submitting}>
          <i className="fa-solid fa-paper-plane" />{" "}
          {submitting ? "Sending..." : "Send Message"}
        </button>
      </form>
    </section>
  );
}

export default function Contact() {
  return <ContactSection />;
}
