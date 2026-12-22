// Brand + contact details used across header, footer, SEO and forms.
// Change a number or address here and it updates everywhere.
export const SITE = Object.freeze({
  name: "CareerVidya",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://careervidya.in",
  email: "Info@careervidya.in",
  hours: "10 AM – 7 PM",
  address: "H-160, Sector 63, Noida - 201305",
  phones: {
    newStudent: { label: "New Student", display: "+91 9289716667", tel: "+919289716667" },
    existingStudent: { label: "Existing Student", display: "+91 9289712364", tel: "+919289712364" },
  },
  logo: { src: "/images/n12.png", alt: "CareerVidya Logo", width: 110, height: 40 },
  badge: { src: "/images/Lak.png", alt: "Free Counselling", width: 80, height: 45 },
});

export default SITE;
