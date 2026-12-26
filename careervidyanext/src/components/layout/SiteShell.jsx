// Site header + footer around a page. The root layout has neither, so each
// public page adds them; route layouts use this to do it in one line.
import Header from "@/app/layout/Header.jsx";
import Footer from "@/app/layout/Footer.jsx";

export default function SiteShell({ children }) {
  return (
    <>
      <Header />
      {children}
      <Footer />
    </>
  );
}
