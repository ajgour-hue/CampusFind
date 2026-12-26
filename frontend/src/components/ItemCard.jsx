import { CATEGORY_ICONS, formatShortDate } from "../constants/campus";

export default function ItemCard({ item, index = 0, onSelect }) {
  const icon = CATEGORY_ICONS[item.category] || "box";

  return (
    <div
      className="card"
      style={{ animationDelay: `${Math.min(index, 12) * 0.05}s` }}
      onClick={() => onSelect(item)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(item);
        }
      }}
    >
      <div className="card-img">
        {item.photoUrl ? (
          <img src={item.photoUrl} alt={item.title} loading="lazy" />
        ) : (
          <i className={`fa-solid fa-${icon}`} />
        )}
        <span className={`badge ${item.type}`}>{item.type}</span>
        {item.status === "returned" && <span className="badge returned">Returned</span>}
      </div>
      <div className="card-body">
        <h3>{item.title}</h3>
        <div className="meta">
          <span>
            <i className="fa-solid fa-location-dot" /> {item.place}
            {item.landmark ? ` - ${item.landmark}` : ""}
          </span>
          <span>
            <i className="fa-regular fa-calendar" /> {formatShortDate(item.date)}
          </span>
        </div>
        <span className="cat-tag">{item.category}</span>
      </div>
    </div>
  );
}
