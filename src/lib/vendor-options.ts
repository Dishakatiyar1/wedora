export const vendorCategories = [
  { value: "PHOTOGRAPHER", label: "Photography", expenseCategory: "PHOTOGRAPHY" },
  { value: "CATERER", label: "Catering", expenseCategory: "CATERING" },
  { value: "DECORATOR", label: "Decoration", expenseCategory: "DECORATION" },
  { value: "MAKEUP_ARTIST", label: "Makeup artist", expenseCategory: "MAKEUP" },
  { value: "VENUE", label: "Venue", expenseCategory: "VENUE" },
  { value: "DJ", label: "DJ & music", expenseCategory: "ENTERTAINMENT" },
  { value: "MEHENDI_ARTIST", label: "Mehendi artist", expenseCategory: "MISCELLANEOUS" },
  { value: "OTHER", label: "Other", expenseCategory: "MISCELLANEOUS" },
] as const;

export const vendorStatuses = [
  { value: "SHORTLISTED", label: "Shortlisted" },
  { value: "CONTACTED", label: "Contacted" },
  { value: "NEGOTIATING", label: "Negotiating" },
  { value: "BOOKED", label: "Booked" },
  { value: "REJECTED", label: "Rejected" },
] as const;

export type VendorCategory = typeof vendorCategories[number]["value"];
export type VendorBookingStatus = typeof vendorStatuses[number]["value"];
