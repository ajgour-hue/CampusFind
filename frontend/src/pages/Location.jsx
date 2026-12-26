import { COLLEGE } from "../constants/campus";

export function LocationSection({ alt = true, id = "location" }) {
  const d = 0.008;
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${
    COLLEGE.lng - d * 1.6
  }%2C${COLLEGE.lat - d}%2C${COLLEGE.lng + d * 1.6}%2C${
    COLLEGE.lat + d
  }&layer=mapnik&marker=${COLLEGE.lat}%2C${COLLEGE.lng}`;
  const dirUrl = `https://www.google.com/maps/dir/?api=1&destination=${COLLEGE.lat},${COLLEGE.lng}`;

  return (
    <section id={id} className={`section ${alt ? "alt" : ""}`}>
      <h2 className="title">
        College <span>Location</span>
      </h2>

      <div className="loc-wrap">
        <div className="loc-info">
          <h3>{COLLEGE.name}</h3>
          <p>
            <i className="fa-solid fa-location-dot" /> <span>{COLLEGE.address}</span>
          </p>
          <p>
            <i className="fa-solid fa-phone" /> <span>+91 {COLLEGE.phone}</span>
          </p>
          <p>
            <i className="fa-regular fa-clock" />{" "}
            <span>Lost &amp; Found Desk: 9:00 AM - 5:00 PM</span>
          </p>
          <div className="hero-btns">
            <a href={dirUrl} target="_blank" rel="noreferrer" className="btn primary">
              <i className="fa-solid fa-diamond-turn-right" /> Get Directions
            </a>
            <a href={`tel:+91${COLLEGE.phone}`} className="btn ghost">
              <i className="fa-solid fa-phone-volume" /> Call Help Desk
            </a>
          </div>
        </div>

        <iframe
          className="map-frame"
          src={mapSrc}
          title="College map"
          loading="lazy"
        />
      </div>
    </section>
  );
}

export default function Location() {
  return <LocationSection alt={false} />;
}
