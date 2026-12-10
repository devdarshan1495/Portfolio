import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/content/site";
import SocialLinks from "@/components/ui/SocialLinks";
import HeroHeading from "./HeroHeading";

export default function Hero() {
  return (
    <section aria-label="Introduction">
      <div className="mx-auto max-w-[var(--max-width-content)] px-[var(--spacing-page)] py-16 md:py-24">
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-10 lg:gap-16 items-center">
          {/* Text Content */}
          <div className="order-2 md:order-1">
            <HeroHeading />
            <p className="mt-3 text-xl md:text-2xl text-charcoal/70 font-medium">
              {siteConfig.heroSubheading}
            </p>
            <p className="mt-2 text-sm text-charcoal/50 font-mono">
              {siteConfig.title}
            </p>
            <p className="mt-6 text-base text-charcoal/80 leading-relaxed max-w-lg">
              {siteConfig.shortBio}
            </p>

            <div className="mt-8">
              <SocialLinks />
            </div>
          </div>

          {/* Illustration — clickable Easter-egg link to admin portal */}
          <div className="order-1 md:order-2 flex justify-center md:justify-end">
            <Link
              href="/admin"
              data-testid="hero-admin-link"
              aria-label="Admin portal login"
              className="relative block w-80 h-56 md:w-[340px] md:h-[240px] lg:w-[480px] lg:h-[330px] cursor-pointer transition-transform hover:scale-[1.02]"
            >
              <Image
                src="/images/illustrations/hero-dev.png"
                alt="Pixel art illustration of Devdarshan waving with a laptop"
                fill
                className="object-contain"
                priority
                sizes="(max-width: 768px) 320px, (max-width: 1024px) 420px, 480px"
              />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
