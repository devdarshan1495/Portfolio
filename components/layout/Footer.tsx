"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { siteConfig } from "@/content/site";
import SocialLinks from "@/components/ui/SocialLinks";

const pageColors: Record<string, string> = {
  "/": "#D0E6F0",
  "/about": "#F5E6BD",
  "/projects": "#E4D9F0",
  "/education": "#FAF6F0",
  "/certifications": "#E8C4A0",
  "/blog": "#D4E8DA",
  "/contact": "#fa8202",
};

function getPageColor(pathname: string): string {
  if (pageColors[pathname]) return pageColors[pathname];
  if (pathname.startsWith("/projects/")) return pageColors["/projects"];
  return "#FAF6F0";
}

export default function Footer() {
  const pathname = usePathname();
  const currentYear = new Date().getFullYear();
  const footerBg = getPageColor(pathname);
  
  const isContact = pathname === "/contact";
  const borderClass = isContact ? "border-white/20" : "border-charcoal/10";
  const textMain = isContact ? "text-white" : "text-charcoal";
  const textMuted = isContact ? "text-white/90 font-medium" : "text-muted";
  const textLink = isContact ? "text-white/90 font-medium hover:text-white" : "text-warm-grey hover:text-charcoal";

  return (
    <footer className={`border-t ${borderClass}`} style={{ backgroundColor: footerBg }}>
      <div className="mx-auto max-w-[var(--max-width-content)] px-[var(--spacing-page)] py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Branding */}
          <div>
            <Link
              href="/"
              data-testid="footer-logo"
              className={`font-mono text-sm font-semibold tracking-wide ${textMain}`}
            >
              {siteConfig.firstName.toLowerCase()}
              <span className={isContact ? "text-white" : "text-golden"}>.</span>
            </Link>
            <p className={`mt-2 text-sm max-w-xs ${textMuted}`}>
              {siteConfig.title}
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className={`font-mono text-xs tracking-wider uppercase mb-3 ${textMuted}`}>
              Pages
            </h3>
            <ul className="space-y-2 text-sm" role="list">
              {[
                { href: "/about", label: "About", testId: "about" },
                { href: "/projects", label: "Projects", testId: "projects" },
                { href: "/education", label: "Education", testId: "education" },
                { href: "/certifications", label: "Certifications", testId: "certifications" },
                { href: "/contact", label: "Contact", testId: "contact" },
                { href: "/admin", label: "Admin", testId: "admin" },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    data-testid={`footer-link-${link.testId}`}
                    className={`${textLink} transition-colors`}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <a
                  href={siteConfig.resumePath}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="footer-link-resume"
                  className={`${textLink} transition-colors`}
                >
                  Resume
                </a>
              </li>
            </ul>
          </div>

          {/* Social */}
          <div>
            <h3 className={`font-mono text-xs tracking-wider uppercase mb-3 ${textMuted}`}>
              Connect
            </h3>
            <SocialLinks compact />
          </div>
        </div>

        {/* Bottom bar */}
        <div className={`mt-10 pt-6 border-t ${borderClass} flex flex-col sm:flex-row items-center justify-between gap-2 text-xs ${textMuted}`}>
          <p>© {currentYear} {siteConfig.name}</p>
          <p>
            Built with{" "}
            <a
              href="https://nextjs.org"
              target="_blank"
              rel="noopener noreferrer"
              className={`${isContact ? "hover:text-white" : "hover:text-charcoal"} transition-colors`}
            >
              Next.js
            </a>{" "}
            · Deployed on{" "}
            <a
              href="https://vercel.com"
              target="_blank"
              rel="noopener noreferrer"
              className={`${isContact ? "hover:text-white" : "hover:text-charcoal"} transition-colors`}
            >
              Vercel
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
