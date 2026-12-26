// Taking one Career Finder test (/why-careervidya/career-finder/<test>). Login needed.
import Header from "@/app/layout/Header";
import Footer from "@/app/layout/Footer";
import TestPlayer from "@/features/career-finder/components/TestPlayer.jsx";

export const metadata = {
  title: "Career Finder Test | CareerVidya",
  description: "Answer a few questions and find the career path and course that suit you best.",
};

export default async function CareerTestPage({ params }) {
  const { slug } = await params;
  return (
    <>
      <Header />
      <main className="min-h-[70vh] bg-background">
        <TestPlayer slug={slug} />
      </main>
      <Footer />
    </>
  );
}
