"use client";
import Image from "next/image";
import { GraduationCap, CheckCircle2 } from "lucide-react";
import { SignupCard } from "@/features/auth";

// --- Form Component (Connected to API) ---
const SignUpFormCU = () => <SignupCard title="Apply for Online MBA" className="max-w-md" onDone={() => {}} />;

// --- Main Page Section (Compact Height & White Logo BG) ---
export default function OnlineMBAPannerCU({ image = "/images/cu_building.jpg" }) {
  const backgroundStyle = { backgroundImage: `url(${image})` };

  return (
    <div className="relative w-full min-h-[50vh] flex items-center justify-center bg-slate-900 overflow-hidden">
      {/* Background with Overlay */}
      <div className="absolute inset-0 bg-cover bg-center opacity-30" style={backgroundStyle} />
      <div className="absolute inset-0 bg-gradient-to-r from-[#D50000]/90 via-[#D50000]/30 to-[#D50000"></div>

      {/* New Year Decorative Particles */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <div className="absolute top-5 left-10 text-white animate-pulse">✨</div>
        <div className="absolute bottom-10 right-1/4 text-white animate-bounce">🎊</div>
        <div className="absolute top-1/2 left-5 text-white animate-pulse">⭐</div>
      </div>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-6 max-w-7xl w-full items-center px-6 py-6">
        
        {/* Left Side: Content */}
        <div className="text-white">
          <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-3 py-1 rounded-full mb-3 border border-white/20">
            <GraduationCap className="text-yellow-400 w-4 h-4" />
            <span className="text-[10px] font-bold tracking-widest uppercase">UGC Approved Program</span>
          </div>

          <h1 className="text-4xl md:text-5xl lg:text-6xl font-black mb-2 leading-tight">
            Master of <span className="text-yellow-400">Business</span> Administration
          </h1>
          <h2 className="text-lg md:text-2xl font-light opacity-90 mb-6 border-l-4 border-yellow-400 pl-4">
            Chandigarh University Online
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-y-2 gap-x-4 mb-6">
            {[
              "100% Online Mode",
              "No Cost EMI Options",
              "Placement Assistance",
              "Global Curriculum"
            ].map((text, i) => (
              <div key={i} className="flex items-center gap-2">
                <CheckCircle2 className="text-green-400 w-4 h-4 shrink-0" />
                <span className="font-semibold text-sm md:text-base whitespace-nowrap">{text}</span>
              </div>
            ))}
          </div>

          {/* Accreditation Logos with White Background */}
          <div className="flex flex-wrap gap-3 mt-4">
            <div className="bg-white p-2 rounded-lg shadow-md border border-gray-200">
              <Image src="/images/n2.png" alt="QS Ranking" width={150} height={64} className="h-7 md:h-10 w-auto object-contain" />
            </div>
            <div className="bg-white p-2 rounded-lg shadow-md border border-gray-200">
              <Image src="/images/n3.png" alt="UGC Approved" width={150} height={64} className="h-7 md:h-10 w-auto object-contain" />
            </div>
            <div className="bg-white p-2 rounded-lg shadow-md border border-gray-200">
              <Image src="/images/AICTE.png" alt="AICTE Approved" width={1200} height={900} className="h-7 md:h-10 w-auto object-contain" />
            </div>
          </div>
        </div>

        {/* Right Side: Form */}
        <div className="flex justify-center lg:justify-end">
          <SignUpFormCU />
        </div>
      </div>
    </div>
  );
}

//   useEffect(() => setIsMounted(true), []);

//   if (!isMounted) return null;

