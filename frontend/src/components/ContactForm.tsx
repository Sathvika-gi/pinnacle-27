import { motion, useReducedMotion } from 'motion/react';
import { MapPin, Building2, UserCheck } from 'lucide-react';
import { SYMPOSIUM_CONFIG } from '../config/symposium';

export function ContactForm() {
  const prefersReduced = useReducedMotion();
  const c = SYMPOSIUM_CONFIG.contact;

  const infoRows = [
    {
      icon: UserCheck,
      label: c.coordinator.role,
      lines: [
        `Name: ${c.coordinator.name}`,
        `Phone: ${c.coordinator.phone}`,
        `Email: ${c.coordinator.email}`,
      ],
    },
    {
      icon: UserCheck,
      label: c.hod.role,
      lines: [`Name: ${c.hod.name}`, `Email: ${c.hod.email}`],
    },
    {
      icon: Building2,
      label: 'Department & College',
      lines: [c.department, c.college],
    },
    {
      icon: MapPin,
      label: 'Venue Address',
      lines: [c.address],
      mapLink: c.mapLink,
    },
  ];

  return (
    <div className="pt-20 pb-24 md:pt-28 md:pb-24 bg-[#0A0A0A] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-14">
        <div className="max-w-2xl space-y-2.5 sm:space-y-3">
          <p className="font-mono-tech text-xs tracking-[0.2em] uppercase text-[#F5B800]">
            Contact Us
          </p>
          <h1 className="font-montserrat-black text-3xl sm:text-5xl font-black tracking-tight text-[#F5F5F5]">
            {c.heading}
          </h1>
          <p className="text-sm sm:text-base text-[#A8A8A8] leading-relaxed">
            {c.description}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {infoRows.map((row, idx) => {
            const Icon = row.icon;
            return (
              <motion.div
                key={row.label}
                initial={prefersReduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.45,
                  delay: idx * 0.07,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="rounded-2xl border border-[#2C2C2C] bg-[#161616] p-5 sm:p-6 space-y-2 hover:border-[#F5B800]/60 transition-colors"
              >
                <div className="flex items-center gap-2.5 text-[#F5B800]">
                  <Icon className="w-4 h-4 shrink-0" />
                  <h2 className="font-mono-tech text-xs uppercase tracking-wider font-semibold">
                    {row.label}
                  </h2>
                </div>
                <div className="space-y-1 text-sm text-[#F5F5F5]/90">
                  {row.lines.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
                {row.mapLink && (
                  <a
                    href={row.mapLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block pt-1 text-xs font-mono-tech text-[#F5B800] hover:underline"
                  >
                    Open Campus Map
                  </a>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

