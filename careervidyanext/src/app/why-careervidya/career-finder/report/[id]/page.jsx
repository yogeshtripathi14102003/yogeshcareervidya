// A student's Career Finder report. Private: only the student (or staff) can open it.
import Header from "@/app/layout/Header";
import Footer from "@/app/layout/Footer";
import ReportView from "@/features/career-finder/components/ReportView.jsx";

export const metadata = {
  title: "Your Career Report | CareerVidya",
  robots: { index: false, follow: false },
};

export default async function CareerReportPage({ params }) {
  const { id } = await params;
  return (
    <>
      <Header />
      <main className="min-h-[70vh] bg-background">
        <ReportView id={id} />
      </main>
      <Footer />
    </>
  );
}
