import Header from "~/components/Header";
import Footer from "~/components/Footer";
import WhatsAppButton from "~/components/WhatsAppButton";
import MobileActionBar from "~/components/MobileActionBar";
import SeasonalTheme from "~/components/SeasonalTheme";

export default function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SeasonalTheme />
      <Header />
      <main id="contenido" className="pb-28 md:pb-0">
        {children}
      </main>
      <Footer />
      <MobileActionBar />
      <WhatsAppButton />
    </>
  );
}
