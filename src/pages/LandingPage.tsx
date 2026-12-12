import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Mail,
  MapPin,
  Menu,
  Phone,
  Scissors,
  X,
} from 'lucide-react';
import { FirebaseSetupModal } from '../components/FirebaseSetupGuide';

interface LandingPageProps {
  onNavigateAuth: (mode: 'login' | 'register') => void;
}

const FEATURES = [
  {
    num: '01',
    title: 'Client Directory & Style Notes',
    summary:
      'Maintain complete contact records, residential addresses, preferred silhouettes, and full historical order timelines for every walk-in or online client.',
    span: 'md:col-span-2',
  },
  {
    num: '02',
    title: 'Eight-Stage Order Lifecycle',
    summary:
      'Track garments from Order Received and Fabric Selected through Cutting, Stitching, Trial, Alteration, Ready for Delivery, and Delivered.',
    span: 'md:col-span-1',
  },
  {
    num: '03',
    title: 'Centimetre Measurement Vault',
    summary:
      'Store multiple garment-specific measurement sheets—shoulder, bust, waist, hip, sleeve, armhole, inseam, and more—in verified centimetres.',
    span: 'md:col-span-1',
  },
  {
    num: '04',
    title: 'Fabric Inventory & Stock Ledger',
    summary:
      'Monitor meterage across Silk, Linen, Cotton, Georgette, and Velvet bolts with automatic low-stock alerts and usage transaction logs.',
    span: 'md:col-span-2',
  },
  {
    num: '05',
    title: 'Tailor Production Board',
    summary:
      'Assign master tailors, set trial and completion dates, and give clients real-time visibility into their garment stitching milestones.',
    span: 'md:col-span-1',
  },
  {
    num: '06',
    title: 'Invoicing, PDFs & Reports',
    summary:
      'Generate itemized invoices, track Cash, UPI, or Bank Transfer installments, download PDFs in one click, and review live revenue charts.',
    span: 'md:col-span-2',
  },
];

export const BoutiqueLogoMark: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect x="4" y="4" width="24" height="24" rx="7" fill="#F7E6E8" stroke="#B67B7E" strokeWidth="1.5" />
    <path
      d="M11 10.5C11 9.67 11.67 9 12.5 9H19.5C20.33 9 21 9.67 21 10.5C21 11.33 20.33 12 19.5 12H12.5C11.67 12 11 11.33 11 10.5Z"
      fill="#B67B7E"
    />
    <path
      d="M11 21.5C11 20.67 11.67 20 12.5 20H19.5C20.33 20 21 20.67 21 21.5C21 22.33 20.33 23 19.5 23H12.5C11.67 23 11 22.33 11 21.5Z"
      fill="#B67B7E"
    />
    <path d="M13 12V20M16 12V20M19 12V20" stroke="#232023" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigateAuth }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [setupGuideOpen, setSetupGuideOpen] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [fabricImgFailed, setFabricImgFailed] = useState(false);
  const [aboutImgFailed, setAboutImgFailed] = useState(false);
  const [avatarImgFailed, setAvatarImgFailed] = useState(false);

  const [contactForm, setContactForm] = useState({ name: '', email: '', boutique: '', message: '' });
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSent, setContactSent] = useState(false);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim()) {
      setContactError('Please enter your name, email address, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactForm.email.trim())) {
      setContactError('Please enter a valid email address.');
      return;
    }
    setContactSent(true);
    setContactForm({ name: '', email: '', boutique: '', message: '' });
  };

  return (
    <div id="home" className="min-h-screen bg-[#FAF7F2] text-[#232023]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-sm border-b border-[#E5D9C8]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#home"
            className="flex items-center gap-2.5 text-2xl font-display font-semibold tracking-tight text-[#232023] whitespace-nowrap shrink-0"
          >
            <BoutiqueLogoMark className="w-7 h-7" />
            <span>BoutiqueEase</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6E6566]">
            <a href="#home" className="hover:text-[#232023] transition-colors whitespace-nowrap shrink-0">
              Home
            </a>
            <a href="#features" className="hover:text-[#232023] transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#about" className="hover:text-[#232023] transition-colors whitespace-nowrap shrink-0">
              About Us
            </a>
            <a href="#contact" className="hover:text-[#232023] transition-colors whitespace-nowrap shrink-0">
              Contact
            </a>
            <button
              type="button"
              onClick={() => onNavigateAuth('login')}
              className="hover:text-[#232023] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Login
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateAuth('register')}
              className="hidden sm:inline-flex items-center gap-2 px-5 py-2 text-sm font-medium bg-[#232023] text-[#FAF7F2] rounded-lg hover:bg-[#3A353A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get Started
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-lg border border-[#E5D9C8] text-[#232023]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E5D9C8] bg-[#FFFDFB] px-6 py-4 space-y-3 text-sm">
            <a
              href="#home"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 text-[#232023] font-medium"
            >
              Home
            </a>
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 text-[#232023] font-medium"
            >
              Features
            </a>
            <a
              href="#about"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 text-[#232023] font-medium"
            >
              About Us
            </a>
            <a
              href="#contact"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 text-[#232023] font-medium"
            >
              Contact
            </a>
            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigateAuth('login');
                }}
                className="flex-1 px-4 py-2 text-center border border-[#E5D9C8] rounded-lg font-medium"
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onNavigateAuth('register');
                }}
                className="flex-1 px-4 py-2 text-center bg-[#232023] text-[#FAF7F2] rounded-lg font-medium"
              >
                Get Started
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-xs font-medium tracking-wide text-[#9E6367]">
              Atelier Operations · Tailoring Studios · Independent Designers
            </p>
            <h1 className="text-[clamp(2.4rem,4.3vw,3.85rem)] leading-[1.08] font-display font-semibold text-[#232023] text-balance">
              Manage Your Boutique. Simplify Your Fashion Business.
            </h1>
            <p className="text-base sm:text-lg text-[#6E6566] leading-relaxed max-w-xl">
              One smart platform for managing customers, clothing orders, measurements, inventory and payments.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigateAuth('register')}
                className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-medium bg-[#232023] text-[#FAF7F2] rounded-lg hover:bg-[#3A353A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateAuth('login')}
                className="inline-flex items-center px-5 py-3 text-sm font-medium text-[#232023] bg-[#EFE7DC] rounded-lg hover:bg-[#E5D9C8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In to Workspace
              </button>
            </div>

            <div className="pt-4 border-t border-[#E5D9C8] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6E6566]">
              <span>Role-protected Admin &amp; Client Portals</span>
              <span aria-hidden="true">·</span>
              <span>PDF Invoices</span>
              <span aria-hidden="true">·</span>
              <span>Firebase Free Tier Ready</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[320px] lg:min-h-[460px] rounded-2xl overflow-hidden border border-[#E5D9C8] bg-[#EFE7DC]">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/hero_boutique_atelier_1797011122139.jpg"
                  alt="Sunlit BoutiqueEase bespoke fashion atelier with blush silk dresses and rose gold racks"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-10 bg-gradient-to-br from-[#F7E6E8] to-[#EFE7DC] text-center space-y-3">
                  <Scissors className="w-10 h-10 text-[#9E6367]" />
                  <p className="font-display text-2xl font-semibold text-[#232023]">BoutiqueEase Atelier</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Full-width 4-column studio benchmark strip below Hero split */}
        <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-b border-[#E5D9C8] py-7">
          <div>
            <p className="text-2xl sm:text-3xl font-display font-semibold tabular-nums text-[#232023]">8 Stages</p>
            <p className="text-xs text-[#6E6566] mt-1">Order intake to final delivery tracking</p>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-display font-semibold tabular-nums text-[#232023]">13 Metrics</p>
            <p className="text-xs text-[#6E6566] mt-1">Standardised centimetre measurement fields</p>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-display font-semibold tabular-nums text-[#232023]">9 Collections</p>
            <p className="text-xs text-[#6E6566] mt-1">Real-time Cloud Firestore business records</p>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-display font-semibold tabular-nums text-[#232023]">Spark Plan</p>
            <p className="text-xs text-[#6E6566] mt-1">Zero paid APIs or billing lock-in</p>
          </div>
        </div>
      </section>

      {/* Features Asymmetric Bento Grid */}
      <section id="features" className="bg-[#FFFDFB] border-t border-b border-[#E5D9C8] py-20">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="grid lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-7 space-y-3">
              <p className="text-xs font-medium text-[#9E6367]">Core Platform Capabilities</p>
              <h2 className="text-3xl sm:text-4xl font-display font-semibold text-[#232023] text-balance">
                Every atelier workflow connected in one calm workspace.
              </h2>
            </div>
            <div className="lg:col-span-5">
              <p className="text-sm text-[#6E6566] leading-relaxed">
                Replace scattered notebooks, spreadsheet tabs, and missed trial reminders with structured records shared safely between studio owners and clients.
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {FEATURES.map((feat) => (
              <div
                key={feat.num}
                className={`${feat.span} bg-[#FAF7F2] border border-[#E5D9C8] rounded-xl p-7 flex flex-col justify-between space-y-4`}
              >
                <div className="space-y-3">
                  <span className="font-mono text-xs text-[#9E6367]">{feat.num}.</span>
                  <h3 className="text-2xl font-display font-semibold text-[#232023]">{feat.title}</h3>
                  <p className="text-sm text-[#6E6566] leading-relaxed">{feat.summary}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Fabric Visual Feature Spotlight */}
          <div className="grid lg:grid-cols-12 gap-8 items-center pt-6">
            <div className="lg:col-span-5 rounded-xl overflow-hidden border border-[#E5D9C8] aspect-[4/3] bg-[#EFE7DC]">
              {!fabricImgFailed ? (
                <img
                  src="/src/assets/images/feature_fabric_swatches_1797011123457.jpg"
                  alt="Folded blush silk, cream linen, beige georgette, and charcoal velvet fabrics"
                  referrerPolicy="no-referrer"
                  onError={() => setFabricImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#F7E6E8] text-sm text-[#6E6566]">
                  Textile Inventory Catalog
                </div>
              )}
            </div>
            <div className="lg:col-span-7 space-y-5 lg:pl-6">
              <p className="text-xs font-medium text-[#9E6367]">Inventory &amp; Billing Precision</p>
              <h3 className="text-3xl font-display font-semibold text-[#232023] text-balance">
                Know every bolt on your shelf and every rupee on your ledger.
              </h3>
              <p className="text-sm text-[#6E6566] leading-relaxed">
                Deduct meters as orders enter cutting, catch low-stock silk or lining rolls before a fitting week, record Cash, UPI, or Bank Transfer installments, and export branded PDF invoices instantly in the browser.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigateAuth('register')}
                  className="px-5 py-2.5 text-sm font-medium bg-[#B67B7E] text-white rounded-lg hover:bg-[#9E6367] transition-colors cursor-pointer"
                >
                  Create Client Account
                </button>
                <button
                  type="button"
                  onClick={() => setSetupGuideOpen(true)}
                  className="px-5 py-2.5 text-sm font-medium border border-[#E5D9C8] text-[#232023] rounded-lg hover:bg-[#EFE7DC] transition-colors cursor-pointer"
                >
                  View Firebase Setup Guide
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Us & Proof Section */}
      <section id="about" className="max-w-7xl mx-auto px-6 py-20">
        <div className="grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-medium text-[#9E6367]">About BoutiqueEase</p>
            <h2 className="text-3xl sm:text-4xl font-display font-semibold text-[#232023] text-balance">
              Crafted for fashion houses where fit, timing, and client trust come first.
            </h2>
            <p className="text-sm sm:text-base text-[#6E6566] leading-relaxed">
              Independent boutiques and tailoring workshops juggle bespoke client expectations alongside intricate production timelines. BoutiqueEase pairs a serene editorial workspace for studio owners with a dedicated private portal where customers inspect their verified measurements, follow stitching milestones, and review payment receipts.
            </p>

            {/* Attributable Testimonial adjacent to claim */}
            <div className="bg-[#FFFDFB] border border-[#E5D9C8] rounded-xl p-6 space-y-4">
              <p className="text-sm text-[#232023] leading-relaxed italic">
                “Moving our bridal blouses and custom gowns onto BoutiqueEase cut fitting reschedules in half over three months—every tailor checks the same centimetre record and clients track their trial dates without calling.”
              </p>
              <div className="flex items-center gap-3.5 pt-1">
                <div className="w-11 h-11 rounded-full overflow-hidden border border-[#E5D9C8] shrink-0 bg-[#EFE7DC]">
                  {!avatarImgFailed ? (
                    <img
                      src="/src/assets/images/avatar_boutique_founder_1797011123748.jpg"
                      alt="Nandini Verma, Creative Director at Atelier Verma"
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-medium text-[#232023]">
                      NV
                    </div>
                  )}
                </div>
                <div className="text-xs">
                  <div className="font-semibold text-[#232023]">Nandini Verma</div>
                  <div className="text-[#6E6566]">Creative Director · Atelier Verma, Pune</div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-[#E5D9C8] aspect-[4/3] bg-[#EFE7DC]">
              {!aboutImgFailed ? (
                <img
                  src="/src/assets/images/about_tailor_craft_1797011122226.jpg"
                  alt="Tailoring workbench with brass shears, centimetre tape, and muslin pattern"
                  referrerPolicy="no-referrer"
                  onError={() => setAboutImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#EFE7DC] text-sm text-[#6E6566]">
                  Bespoke Tailoring Craft
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="bg-[#FFFDFB] border-t border-[#E5D9C8] py-20">
        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-medium text-[#9E6367]">Contact Atelier Support</p>
            <h2 className="text-3xl sm:text-4xl font-display font-semibold text-[#232023]">
              Ready to organize your boutique?
            </h2>
            <p className="text-sm text-[#6E6566] leading-relaxed">
              Questions about onboarding your tailoring team, configuring your admin email, or deploying on Firebase Hosting? Send us a note.
            </p>
            <div className="space-y-3 pt-2 text-sm text-[#232023]">
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-[#9E6367]" />
                <span>hello@boutiqueease.studio</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-[#9E6367]" />
                <span className="font-mono">+91 20 4100 8820</span>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-[#9E6367]" />
                <span>Kala Ghoda Design District, Mumbai</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleContactSubmit}
              className="bg-[#FAF7F2] border border-[#E5D9C8] rounded-xl p-6 sm:p-8 space-y-5"
            >
              {contactSent && (
                <div className="flex items-center gap-2.5 p-3.5 rounded-lg bg-[#FFFDFB] border border-[#B9D4C2] text-sm text-[#1F4A31]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Thank you! Your inquiry has been received by the BoutiqueEase studio team.</span>
                </div>
              )}
              {contactError && (
                <div className="p-3.5 rounded-lg bg-[#FFFDFB] border border-[#E4B8BD] text-sm text-[#7D2830]">
                  {contactError}
                </div>
              )}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={contactForm.name}
                    onChange={(e) => setContactForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Priya Nair"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDFB] border border-[#E5D9C8] rounded-lg focus:outline-none focus:border-[#B67B7E]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#232023] mb-1.5">Email Address</label>
                  <input
                    type="email"
                    value={contactForm.email}
                    onChange={(e) => setContactForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder="priya@atelier.in"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDFB] border border-[#E5D9C8] rounded-lg focus:outline-none focus:border-[#B67B7E]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#232023] mb-1.5">
                  Boutique / Studio Name (Optional)
                </label>
                <input
                  type="text"
                  value={contactForm.boutique}
                  onChange={(e) => setContactForm((f) => ({ ...f, boutique: e.target.value }))}
                  placeholder="Maison Rose Tailors"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDFB] border border-[#E5D9C8] rounded-lg focus:outline-none focus:border-[#B67B7E]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#232023] mb-1.5">Message</label>
                <textarea
                  rows={4}
                  value={contactForm.message}
                  onChange={(e) => setContactForm((f) => ({ ...f, message: e.target.value }))}
                  placeholder="Tell us about your boutique team size and workflow..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FFFDFB] border border-[#E5D9C8] rounded-lg focus:outline-none focus:border-[#B67B7E]"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-6 py-2.5 text-sm font-medium bg-[#232023] text-[#FAF7F2] rounded-lg hover:bg-[#3A353A] transition-colors cursor-pointer"
                >
                  Send Message
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-[#FAF7F2] border-t border-[#E5D9C8] py-10">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#6E6566]">
          <div className="flex items-center gap-2 text-[#232023] font-display text-lg font-semibold">
            <BoutiqueLogoMark className="w-5 h-5" />
            <span>BoutiqueEase</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#features" className="hover:text-[#232023]">
              Features
            </a>
            <a href="#about" className="hover:text-[#232023]">
              About Us
            </a>
            <a href="#contact" className="hover:text-[#232023]">
              Contact
            </a>
            <button
              type="button"
              onClick={() => setSetupGuideOpen(true)}
              className="hover:text-[#232023] cursor-pointer"
            >
              Firebase Setup
            </button>
          </div>
          <p>© {new Date().getFullYear()} BoutiqueEase. Free-Tier Spark Ready.</p>
        </div>
      </footer>

      <FirebaseSetupModal open={setupGuideOpen} onClose={() => setSetupGuideOpen(false)} />
    </div>
  );
};
