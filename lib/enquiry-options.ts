export const enquiryThemes = ["Default", "Modern", "Minimal", "Black & White"] as const;

export const enquiryInterestValues = [
  "door_magnets",
  "pixie_dust_gifts",
  "pixie_dust_bags",
  "other",
] as const;

export const enquiryInterests = [
  { value: "door_magnets", label: "Door magnets" },
  { value: "pixie_dust_gifts", label: "Pixie Dust gifts" },
  { value: "pixie_dust_bags", label: "Pixie Dust bags" },
  { value: "other", label: "Other" },
] as const;

export const enquirySources = [
  "website_form",
  "whatsapp",
  "instagram",
  "referral",
  "walk_in",
] as const;

export const countryCodes = [
  ["IN", "+91", "India"], ["US", "+1", "United States"], ["CA", "+1", "Canada"], ["GB", "+44", "United Kingdom"], ["AU", "+61", "Australia"],
  ["NZ", "+64", "New Zealand"], ["AE", "+971", "United Arab Emirates"], ["SA", "+966", "Saudi Arabia"], ["QA", "+974", "Qatar"], ["KW", "+965", "Kuwait"],
  ["OM", "+968", "Oman"], ["BH", "+973", "Bahrain"], ["JO", "+962", "Jordan"], ["SG", "+65", "Singapore"], ["MY", "+60", "Malaysia"],
  ["ID", "+62", "Indonesia"], ["TH", "+66", "Thailand"], ["VN", "+84", "Vietnam"], ["PH", "+63", "Philippines"], ["PK", "+92", "Pakistan"],
  ["BD", "+880", "Bangladesh"], ["NP", "+977", "Nepal"], ["LK", "+94", "Sri Lanka"], ["CN", "+86", "China"], ["HK", "+852", "Hong Kong"],
  ["TW", "+886", "Taiwan"], ["JP", "+81", "Japan"], ["KR", "+82", "South Korea"], ["DE", "+49", "Germany"], ["FR", "+33", "France"],
  ["IT", "+39", "Italy"], ["ES", "+34", "Spain"], ["NL", "+31", "Netherlands"], ["BE", "+32", "Belgium"], ["CH", "+41", "Switzerland"],
  ["AT", "+43", "Austria"], ["SE", "+46", "Sweden"], ["NO", "+47", "Norway"], ["DK", "+45", "Denmark"], ["FI", "+358", "Finland"],
  ["IE", "+353", "Ireland"], ["PT", "+351", "Portugal"], ["PL", "+48", "Poland"], ["TR", "+90", "Turkey"], ["ZA", "+27", "South Africa"],
  ["NG", "+234", "Nigeria"], ["EG", "+20", "Egypt"], ["BR", "+55", "Brazil"], ["MX", "+52", "Mexico"],
] as const;
