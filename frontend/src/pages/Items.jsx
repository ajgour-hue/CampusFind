import { useState } from "react";
import ItemCard from "../components/ItemCard";
import ItemModal from "../components/ItemModal";
import Loader from "../components/Loader";
import { CATEGORIES } from "../constants/campus";
import { useAuth } from "../context/AuthContext";
import { useReports } from "../hooks/useReports";

export function ItemsSection({
  externalReportsState = null,
  alt = false,
  id = "items",
}) {
  const { user } = useAuth();
  const internalState = useReports();
  const state = externalReportsState || internalState;

  const { reports, pagination, filters, loading, error, updateFilter, refreshAll } = state;
  const [selectedItem, setSelectedItem] = useState(null);

  return (
    <section id={id} className={`section ${alt ? "alt" : ""}`}>
      <h2 className="title">
        Lost &amp; Found <span>Items</span>
      </h2>

      <div className="filters">
        <div className="search">
          <i className="fa-solid fa-magnifying-glass" />
          <input
            type="text"
            placeholder="Search item, place, description..."
            value={filters.search}
            onChange={(e) => updateFilter({ search: e.target.value })}
          />
        </div>

        <select
          value={filters.type}
          onChange={(e) => updateFilter({ type: e.target.value })}
          aria-label="Filter by type"
        >
          <option value="">All Types</option>
          <option value="lost">Lost</option>
          <option value="found">Found</option>
        </select>

        <select
          value={filters.category}
          onChange={(e) => updateFilter({ category: e.target.value })}
          aria-label="Filter by category"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={filters.status}
          onChange={(e) => updateFilter({ status: e.target.value })}
          aria-label="Filter by status"
        >
          <option value="">All Status</option>
          <option value="open">Open</option>
          <option value="returned">Returned</option>
        </select>

        <select
          value={filters.sort}
          onChange={(e) => updateFilter({ sort: e.target.value })}
          aria-label="Sort items"
        >
          <option value="date_desc">Newest First</option>
          <option value="date_asc">Oldest First</option>
        </select>

        <button
          type="button"
          className={`btn ghost small ${filters.mine ? "active" : ""}`}
          onClick={() => updateFilter({ mine: !filters.mine })}
        >
          <i className="fa-solid fa-user" /> My Reports
        </button>
      </div>

      {loading ? (
        <Loader message="Loading reports..." />
      ) : error ? (
        <p className="empty">
          <i className="fa-solid fa-triangle-exclamation" /> {error}
        </p>
      ) : reports.length === 0 ? (
        <p className="empty">
          <i className="fa-regular fa-face-sad-tear" /> No items found.
        </p>
      ) : (
        <>
          <div className="grid">
            {reports.map((item, idx) => (
              <ItemCard
                key={item.id}
                item={item}
                index={idx}
                onSelect={setSelectedItem}
              />
            ))}
          </div>

          {pagination.pages > 1 && (
            <div className="pagination">
              <button
                type="button"
                className="btn ghost small"
                disabled={pagination.page <= 1}
                onClick={() => updateFilter({ page: pagination.page - 1 })}
              >
                <i className="fa-solid fa-chevron-left" /> Prev
              </button>
              <span className="pagination-info">
                Page {pagination.page} of {pagination.pages} ({pagination.total} items)
              </span>
              <button
                type="button"
                className="btn ghost small"
                disabled={pagination.page >= pagination.pages}
                onClick={() => updateFilter({ page: pagination.page + 1 })}
              >
                Next <i className="fa-solid fa-chevron-right" />
              </button>
            </div>
          )}
        </>
      )}

      {selectedItem && (
        <ItemModal
          item={selectedItem}
          currentUserId={user?.id}
          onClose={() => setSelectedItem(null)}
          onUpdated={refreshAll}
          onDeleted={refreshAll}
        />
      )}
    </section>
  );
}

export default function Items() {
  return <ItemsSection />;
}
