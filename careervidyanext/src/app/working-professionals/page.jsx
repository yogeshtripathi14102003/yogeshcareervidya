"use client";

import { useEffect } from "react";

import Topbar from "@/app/working-professionals/Topbar";
import Slider from "@/app/working-professionals/Slider";
import Counter from "@/app/working-professionals/Counter";
import Keyand from "@/app/working-professionals/Keyand";
import Topuniversities from "@/app/working-professionals/Topuniversities";
import Programand from "@/app/working-professionals/Programand";
import Choose from "@/app/working-professionals/Choose";
import FAQ from "@/app/working-professionals/FAQ";
import Footer from "@/app/working-professionals/Footer";
import LearnersSlider from "@/app/working-professionals/LearnersSlider";

export default function Home() {
  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.style.scrollBehavior = "smooth";
    }
  }, []);

  return (
    <>
      <Topbar />
      <section id="enquire">
        <Slider />
      </section>
      <Counter />
      <section id="about">
        <Keyand />
      </section>
      <section id="university">
        <Topuniversities />
      </section>
      <section id="highlights">
        <Programand />
      </section>
      <section id="enquire">
        <Choose />
      </section>
      <FAQ />
      <LearnersSlider />
      <Footer />
    </>
  );
}