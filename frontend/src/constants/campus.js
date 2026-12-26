export const COLLEGE = {
  name: "JNCT College of Technology, Bhopal",
  address: "Berasia Road, Bhopal, Madhya Pradesh - 462038",
  phone: "9685764123",
  lat: 23.1773,
  lng: 77.4376,
};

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

export const CATEGORY_ICONS = {
  "Wallet / Purse": "wallet",
  "Mobile / Electronics": "mobile-screen",
  "ID Card": "id-card",
  Keys: "key",
  "Books / Notes": "book",
  Bag: "bag-shopping",
  "Bottle / Lunch Box": "bottle-water",
  Clothing: "shirt",
  "Jewellery / Watch": "gem",
  Documents: "file-lines",
  Other: "box",
};

export const LOGIN_SLIDES = [
  "/images/jnct1.jpg",
  "/images/jnct2.jpg",
  "/images/jnct3.jpg",
  "/images/jnct4.jpg",
];

export const GALLERY = [
  { src: "/images/jnct1.jpg", title: "Main Gate" },
  { src: "/images/jnct2.jpg", title: "College Building" },
  { src: "/images/jnct3.jpg", title: "Library" },
  { src: "/images/jnct4.jpg", title: "Computer Lab" },
  { src: "/images/jnct5.jpg", title: "Canteen" },
  { src: "/images/jnct6.jpg", title: "Sports Ground" },
];

export const validPhone = (p) => /^[6-9]\d{9}$/.test(String(p || "").trim());
export const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || "").trim());

export const formatShortDate = (value) => {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export const formatLongDate = (value) => {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

export const getDateInputValue = (value) => {
  if (!value) return new Date().toISOString().slice(0, 10);
  return new Date(value).toISOString().slice(0, 10);
};
