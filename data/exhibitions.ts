import { IMG } from "./images";

export interface Exhibition {
  id: string;
  /** Locality shown as the card headline, e.g. "Noida". */
  city: string;
  state: string;
  /** Venue name plus the area in brackets, as printed on the invite. */
  venue: string;
  area: string;
  /** Display-formatted dates — this phase has no date library. */
  startDate: string;
  endDate: string;
  timing: string;
  image: string;
  /** Derived from the dates on the server (lib/exhibitions.ts). */
  status: "upcoming" | "past";
}

/** Starter data imported by `npm run db:seed`; the store reads the database. */
export const EXHIBITIONS: Exhibition[] = [
  /* ---------------------------- Upcoming ---------------------------- */
  {
    id: "ex-noida",
    city: "Noida",
    state: "Uttar Pradesh",
    venue: "Jal Vayu Vihar",
    area: "Sector-25, Noida",
    startDate: "8 Sep 2026",
    endDate: "9 Sep 2026",
    timing: "11:00 AM – 8:00 PM",
    image: IMG.saree1,
    status: "upcoming",
  },
  {
    id: "ex-crpark",
    city: "CR Park",
    state: "Delhi",
    venue: "Purbasree Mahila Samity",
    area: "EPDP Colony, CR Park",
    startDate: "11 Sep 2026",
    endDate: "12 Sep 2026",
    timing: "10:30 AM – 7:30 PM",
    image: IMG.saree3,
    status: "upcoming",
  },
  {
    id: "ex-pune",
    city: "Pune",
    state: "Maharashtra",
    venue: "Harshal Banquet Hall",
    area: "Karve Rd, Kothrud",
    startDate: "29 Sep 2026",
    endDate: "30 Sep 2026",
    timing: "11:00 AM – 8:00 PM",
    image: IMG.saree5,
    status: "upcoming",
  },
  {
    id: "ex-mumbai",
    city: "Bandra West",
    state: "Maharashtra",
    venue: "The Studio, Linking Road",
    area: "Opp. National College, Bandra",
    startDate: "10 Oct 2026",
    endDate: "12 Oct 2026",
    timing: "11:00 AM – 9:00 PM",
    image: IMG.lehenga2,
    status: "upcoming",
  },
  {
    id: "ex-kolkata",
    city: "Salt Lake",
    state: "West Bengal",
    venue: "Bidhannagar Community Hall",
    area: "Sector 1, Salt Lake City",
    startDate: "24 Oct 2026",
    endDate: "26 Oct 2026",
    timing: "10:00 AM – 8:00 PM",
    image: IMG.saree6,
    status: "upcoming",
  },

  /* ------------------------------ Past ------------------------------ */
  {
    id: "ex-chattarpur",
    city: "Chattarpur",
    state: "Delhi",
    venue: "Chattarpur Farms",
    area: "Chattarpur Mandir Road",
    startDate: "12 Jul 2026",
    endDate: "14 Jul 2026",
    timing: "11:00 AM – 8:00 PM",
    image: IMG.lehenga1,
    status: "past",
  },
  {
    id: "ex-bengaluru",
    city: "Jayanagar",
    state: "Karnataka",
    venue: "Rangoli Art Centre",
    area: "4th Block, Jayanagar",
    startDate: "6 Jun 2026",
    endDate: "8 Jun 2026",
    timing: "10:30 AM – 7:00 PM",
    image: IMG.craft3,
    status: "past",
  },
];
