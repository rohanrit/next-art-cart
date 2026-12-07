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
  ["IN", "+91"], ["US", "+1"], ["CA", "+1"], ["GB", "+44"], ["AU", "+61"],
  ["NZ", "+64"], ["AE", "+971"], ["SA", "+966"], ["QA", "+974"], ["KW", "+965"],
  ["OM", "+968"], ["BH", "+973"], ["JO", "+962"], ["SG", "+65"], ["MY", "+60"],
  ["ID", "+62"], ["TH", "+66"], ["VN", "+84"], ["PH", "+63"], ["PK", "+92"],
  ["BD", "+880"], ["NP", "+977"], ["LK", "+94"], ["CN", "+86"], ["HK", "+852"],
  ["TW", "+886"], ["JP", "+81"], ["KR", "+82"], ["DE", "+49"], ["FR", "+33"],
  ["IT", "+39"], ["ES", "+34"], ["NL", "+31"], ["BE", "+32"], ["CH", "+41"],
  ["AT", "+43"], ["SE", "+46"], ["NO", "+47"], ["DK", "+45"], ["FI", "+358"],
  ["IE", "+353"], ["PT", "+351"], ["PL", "+48"], ["TR", "+90"], ["ZA", "+27"],
  ["NG", "+234"], ["EG", "+20"], ["BR", "+55"], ["MX", "+52"],
] as const;
