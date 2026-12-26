import { useEffect, useState } from "react";
import { COLLEGE } from "../constants/campus";
import { useReports } from "../hooks/useReports";
import { ItemsSection } from "./Items";
import { ReportSection } from "./ReportItem";
import { GallerySection } from "./Gallery";
import { LocationSection } from "./Location";
import { ContactSection } from "./Contact";

function CountUp({ value }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let current = 0;
    const target = Number(value) || 0;
    if (target === 0) {
      setDisplay(0);
      return;
    }
    const step = Math.max(1, Math.ceil(target / 25));
    const timer = setInterval(() => {
      current += step;
      if (current >= target) {
        setDisplay(target);
        clearInterval(timer);
      } else {
        setDisplay(current);
      }
    }, 35);
    return () => clearInterval(timer);
  }, [value]);

  return <h3>{display}</h3>;
}

export default function Dashboard() {
  const reportsState = useReports();
  const { stats, refreshAll } = reportsState;

  return (
    <>
      <section id="home" className="hero">
        <div className="hero-text">
          <span className="tag">
            <i className="fa-solid fa-location-dot" /> {COLLEGE.name}
          </span>
          <h1>
            Lost something on campus?
            <br />
            <span>Find it here.</span>
          </h1>
          <p>
            Report your lost belongings or post an item you found, along with a photo, location
            and contact number.
          </p>
          <div className="hero-btns">
            <a href="#report" className="btn primary">
              <i className="fa-solid fa-plus" /> Report Item
            </a>
            <a href="#items" className="btn ghost">
              <i className="fa-solid fa-magnifying-glass" /> Browse Items
            </a>
          </div>
        </div>

        <div className="stats">
          <div className="stat">
            <i className="fa-solid fa-circle-exclamation" />
            <CountUp value={stats.totalLost} />
            <p>Lost Items</p>
          </div>
          <div className="stat">
            <i className="fa-solid fa-hand-holding-heart" />
            <CountUp value={stats.totalFound} />
            <p>Found Items</p>
          </div>
          <div className="stat">
            <i className="fa-solid fa-circle-check" />
            <CountUp value={stats.totalReturned} />
            <p>Returned</p>
          </div>
          <div className="stat">
            <i className="fa-solid fa-folder-open" />
            <CountUp value={stats.myReports} />
            <p>My Reports</p>
          </div>
        </div>
      </section>

      <ItemsSection externalReportsState={reportsState} />
      <ReportSection onCreated={refreshAll} alt />
      <GallerySection />
      <LocationSection alt />
      <ContactSection />
    </>
  );
}
