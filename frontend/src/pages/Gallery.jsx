import { useEffect, useState } from "react";
import { GALLERY } from "../constants/campus";

export function GallerySection({ alt = false, id = "gallery" }) {
  const [active, setActive] = useState(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setActive(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <section id={id} className={`section ${alt ? "alt" : ""}`}>
      <h2 className="title">
        Our <span>Campus</span>
      </h2>

      <div className="gallery">
        {GALLERY.map((g, i) => {
          const fallback = `https://picsum.photos/seed/campus${i + 10}/700/500`;
          return (
            <figure
              key={g.title}
              onClick={(e) => {
                const imgEl = e.currentTarget.querySelector("img");
                setActive({ src: imgEl?.src || fallback, title: g.title });
              }}
            >
              <img
                src={g.src}
                alt={g.title}
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = fallback;
                }}
              />
              <figcaption>{g.title}</figcaption>
            </figure>
          );
        })}
      </div>

      {active && (
        <div
          className="modal"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActive(null);
          }}
        >
          <button
            type="button"
            className="modal-close"
            onClick={() => setActive(null)}
            aria-label="Close lightbox"
          >
            <i className="fa-solid fa-xmark" />
          </button>
          <img className="lightbox-img" src={active.src} alt={active.title} />
          <p className="lightbox-cap">{active.title}</p>
        </div>
      )}
    </section>
  );
}

export default function Gallery() {
  return <GallerySection />;
}
