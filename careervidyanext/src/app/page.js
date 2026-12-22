import { pageMetadata } from "@/lib/seo";
import Counter from "./components/counter";
import Slider from "./components/slider";
import TeamSection from "./components/TeamSection";
import Footer from "./layout/Footer";
import Header from "./layout/Header";
import Studentimageslider from "./components/Studentimageslider";
import Getcourse from "./components/Getcourse";
import FAQ from "./components/FAQ";
import FLOW from "./components/FLOW";
import Studentstrustus from "./components/Studentstrustus";
import TestimonialsSlider from "./components/TestimonialsSlider";
import LogoSlider from "./components/LogoSlider";
  import QueryPopup from "./components/QueryPopup";
import  Universityimage  from "../app/components/universityimage";
import ChatbotFloating from "./components/ChatbotFloating";
import SocialSidebar from "./components/SocialSidebar";
import ServiceSlider from "./components/ServiceSlider";
import Notification from "../app/components/Notification";
import VideoSlider from "./components/VideoSlider";
import CareervidyaFromModal from "./components/CareervidyaFormModal";
import Requesttocallbackhome from "./components/Requesttocallbackhome";

// ✅ Forces this page to render on every request (SSR) instead of being
// pre-rendered at build time. Needed because HeroSlider/LogoSlider fetch
// data from the DB via API_URL — that data isn't available/ready at
// build time, so static generation was failing the whole build.
// export const dynamic = "force-dynamic";

export const metadata = pageMetadata("/");

export default function Home() {
  return (
    <div>
      {/* SEO: Single H1 for the homepage — hidden visually, read by search engines & screen readers */}
      <h1 className="sr-only">
        Online Degrees, Top Universities & Career Guidance | CareerVidya
      </h1>
      <Header />
      <Notification />
      <Slider />
      <Counter />
      <Getcourse />
      <Universityimage />
      <FLOW />
      <Studentstrustus />
      <TeamSection />
      <TestimonialsSlider />
      <Studentimageslider />
      <LogoSlider />
      <ServiceSlider />

      <QueryPopup />

<Requesttocallbackhome />
      <VideoSlider />
      <FAQ />

      <Footer />
      <ChatbotFloating />
      <SocialSidebar />
      <CareervidyaFromModal />
    </div>
  );
}