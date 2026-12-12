import { useState, FormEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Check, Loader2, Send, MapPin, Building2, UserCheck, AlertCircle } from 'lucide-react';
import { SYMPOSIUM_CONFIG } from '../config/symposium';

interface ContactFormProps {
  onSuccessToast: (title: string, description: string) => void;
  onErrorToast: (title: string, description: string) => void;
}

export function ContactForm({ onSuccessToast, onErrorToast }: ContactFormProps) {
  const prefersReduced = useReducedMotion();
  const c = SYMPOSIUM_CONFIG.contact;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shake, setShake] = useState(false);

  const triggerError = (msg: string) => {
    setErrorMsg(msg);
    setShake(true);
    window.setTimeout(() => setShake(false), 450);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (name.trim().length < 2) {
      triggerError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      triggerError('Please enter a valid email address.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 7) {
      triggerError('Please enter a valid phone number.');
      return;
    }
    if (subject.trim().length < 2) {
      triggerError('Please enter a subject.');
      return;
    }
    if (message.trim().length < 10) {
      triggerError('Please enter a message of at least 10 characters.');
      return;
    }

    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          subject: subject.trim(),
          message: message.trim(),
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.ok) {
        const err = data.error || 'Failed to send your message.';
        triggerError(err);
        onErrorToast('Submission Failed', err);
        setSubmitting(false);
        return;
      }

      setSubmitting(false);
      setSubmitted(true);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
      onSuccessToast(
        'Message Sent',
        `Reference ${data.id} · Thank you for contacting Pinnacle’27.`
      );
      window.setTimeout(() => setSubmitted(false), 4000);
    } catch {
      const err = 'Network error while sending message. Please try again.';
      triggerError(err);
      onErrorToast('Network Error', err);
      setSubmitting(false);
    }
  };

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

  const fieldClass =
    'w-full min-h-[44px] px-4 py-3 rounded-xl bg-[#0A0A0A] border border-[#2C2C2C] text-base sm:text-sm text-[#F5F5F5] placeholder:text-[#A8A8A8]/50 focus:border-[#F5B800] focus:ring-1 focus:ring-[#F5B800]/40 focus:outline-none transition-all';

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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 items-start">
          {/* Message Form (first on mobile for quick interaction) */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className={`order-1 lg:order-2 lg:col-span-7 rounded-2xl border border-[#2C2C2C] bg-[#161616] p-5 sm:p-10 ${
              shake ? 'animate-shake' : ''
            }`}
          >
            <form onSubmit={handleSubmit} noValidate className="space-y-4 sm:space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-[#2C2C2C]">
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#F5F5F5]">
                  Send a Message
                </h2>
                <span className="font-mono-tech text-xs text-[#A8A8A8]">
                  All fields required
                </span>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-500/50 bg-red-950/30 px-4 py-3 flex items-center gap-2.5 text-sm text-red-300"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-name"
                    className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                  >
                    Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                    className={fieldClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-email"
                    className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                  >
                    Email
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className={fieldClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-phone"
                    className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                  >
                    Phone Number
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit phone number"
                    className={fieldClass}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="contact-subject"
                    className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                  >
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Events, Hackathon, Registration..."
                    className={fieldClass}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="contact-message"
                  className="block font-mono-tech text-xs uppercase tracking-wider text-[#A8A8A8]"
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your question or inquiry here..."
                  className={`${fieldClass} resize-y`}
                />
              </div>

              <div className="pt-2 flex items-center justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-[#F5B800] text-[#0A0A0A] text-xs font-bold tracking-wider uppercase hover:bg-[#FFD54A] active:scale-[0.97] disabled:opacity-60 transition-all"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Sending...</span>
                    </>
                  ) : submitted ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Message Sent</span>
                    </>
                  ) : (
                    <>
                      <span>Send Message</span>
                      <Send className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>

          {/* Configurable Contact Details */}
          <div className="order-2 lg:order-1 lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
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
    </div>
  );
}
