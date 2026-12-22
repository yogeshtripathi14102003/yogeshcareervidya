import Image from "next/image";
import { serverFetch } from "@/lib/api/serverFetch.js";
import { assetUrl } from "@/lib/api/assets.js";
import { ENDPOINTS } from "@/lib/api/endpoints.js";

// Same-origin image path (e.g. /uploads/x.png) so the backend address never
// appears in the HTML. Proxy rule: next.config.mjs + deploy/nginx/nginx.conf.
const getFullUrl = (path) => assetUrl(path);

export default async function LogoSlider() {
  let logos = [];

  try {
    const { ok, data: json } = await serverFetch(ENDPOINTS.content.ourStudents, {
      next: { revalidate: 300 },
    });

    if (ok) {
      const data = json?.data || json || [];

      const seen = new Set();
      data.forEach((student) => {
        if (student.companyLogo && !seen.has(student.companyLogo)) {
          logos.push({
            logo: getFullUrl(student.companyLogo),
            // ✅ trim first — a whitespace-only string like " " is truthy,
            // so `student.company || fallback` would never fire without this,
            // and the page would render alt=" " (blank alt text).
            company: (student.company || "").trim(),
          });
          seen.add(student.companyLogo);
        }
      });
    }
  } catch (err) {
    console.error("LogoSlider: fetch failed →", err);
  }

  // ✅ Skip logos with no resolvable URL (e.g. BASE_URL missing) so
  // <Image> never gets an empty src and crashes the render.
  logos = logos.filter((logo) => logo.logo);

  if (logos.length === 0) return null;

  const doubled = [...logos, ...logos];

  return (
    <>
      {/* ✅ CSS directly component mein */}
      <style>{`
        @keyframes logo-scroll {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-logo-scroll {
          display: flex;
          animation: logo-scroll 25s linear infinite;
        }
        .animate-logo-scroll:hover {
          animation-play-state: paused;
        }
      `}</style>

      <section className="bg-gradient-to-r from-gray-50 via-gray-100 to-gray-50 py-10 overflow-hidden">
        <div className="max-w-[1200px] mx-auto px-4">
          <div className="flex gap-6 animate-logo-scroll whitespace-nowrap">
            {doubled.map((logo, index) => (
              <div
                key={index}
                className="flex-shrink-0 w-40 h-24 bg-white rounded-xl shadow-md border flex items-center justify-center p-3 hover:shadow-lg transition"
              >
                <Image
                  src={logo.logo}
                  // ✅ now safe: logo.company is either a real trimmed name
                  // or "" (falsy), so the fallback always kicks in correctly.
                  alt={logo.company || `Company Logo ${index + 1}`}
                  width={120}
                  height={60}
                  className="object-contain max-w-full max-h-full"
                  unoptimized
                />
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}