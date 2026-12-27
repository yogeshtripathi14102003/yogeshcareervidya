import HeroSliderClient from "../../components/slider/Herosliderclient.jsx";
import { serverFetch } from "@/lib/api/serverFetch.js";
import { ENDPOINTS } from "@/lib/api/endpoints.js";

export default async function HeroSlider() {
  let banners = null; // null = the server could not ask; the browser then tries

  try {
    const { ok, data } = await serverFetch(`${ENDPOINTS.content.bannerActive}?position=HERO`, {
      next: { revalidate: 300 }, // ISR: re-fetch every 5 minutes
    });

    if (ok) {
      banners = data || []; // [] = there are no hero banners right now
    }
  } catch (err) {
    console.error("HeroSlider: banner fetch failed →", err);
  }

  // Banners already fetched on server — client gets data instantly, zero flash
  return <HeroSliderClient initialBanners={banners} />;
}