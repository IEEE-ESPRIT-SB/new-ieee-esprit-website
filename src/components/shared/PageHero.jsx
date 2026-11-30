import GradientBlob from "./GradientBlob";
import ScrollReveal from "./ScrollReveal";
import SectionHeader from "./SectionHeader";
import Container from "./Container";
import { cn } from "../../lib/utils";

export default function PageHero({ chip = null, title, subtitle, align = "center", children, className = "" }) {
  return (
    <section className={cn("page-hero bg-surface", className)}>
      <GradientBlob color="accent" size="xl" className="page-hero__blob-a" />
      <GradientBlob color="blue" size="lg" className="page-hero__blob-b" />
      <div aria-hidden="true" className="wash-top-left" />
      <Container className="page-hero__inner">
        <ScrollReveal>
          <SectionHeader chip={chip} title={title} subtitle={subtitle} align={align} as="h1" titleClassName="page-hero__title" />
          {children}
        </ScrollReveal>
      </Container>
    </section>
  );
}