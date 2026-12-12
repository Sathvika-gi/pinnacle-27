export const BRAND_ASSETS = {
  pinnacleLogo: '/assets/aistudio/Logo_solid_7a89c1b9.png',
  introLogo: '/assets/aistudio/Logo_solid_notitle.png',
  collegeLogo: '/assets/aistudio/EEC_text_logo_white__1__0711e595.png',
  associationLogo: '/assets/aistudio/IT_Student_association_logo.jpg_2c1d9d61.jpeg',
} as const;

export const SYMPOSIUM_CONFIG = {
  name: "PINNACLE'27",
  subtitle: 'International Level Technical Symposium',
  tagline: 'Innovate. Compete. Conquer.',
  department: 'Department of Information Technology',
  college: 'Easwari Engineering College (Autonomous)',
  location: 'Chennai',
  symposiumDateLabel: 'To be announced',
  registrationFeePaymentNote: 'Payment method to be confirmed. Spot registration will also be available at the venue.',

  hackathon: {
    name: "DEV ARENA '27 – 1.0",
    badge: '8-Hour Hackathon',
    organizer: 'Department of Information Technology, Easwari Engineering College',
    tagline: 'Get ready to code, innovate & compete!',
    description:
      "Dev Arena is an 8-hour, build-it-today hackathon that opens Pinnacle'27 to developers and innovators. Teams take a problem, plan their approach, write real code and present a working solution before the clock runs out. It rewards clear thinking, teamwork and the ability to ship something that works.",
    details: {
      format: '8-hour hackathon',
      date: 'To be announced',
      time: 'To be announced',
      venue: 'Easwari Engineering College, Department of Information Technology',
      highlight: 'Exciting Cash Prizes',
      openFor: 'Enthusiastic developers & innovators',
    },
    whyJoin: [
      'Build something real in a single day.',
      'Get feedback from judges and mentors.',
      'Compete for exciting cash prizes.',
      'Meet developers who like building as much as you do.',
    ],
    // Set an ISO 8601 date string (e.g. '2027-02-20T09:00:00+05:30') when confirmed.
    // Leaving null displays the unconfirmed TBA state without inventing a date.
    targetIsoDate: null as string | null,
    // Set to true (or past registrationDeadlineIso) to switch CTA to REGISTRATION CLOSED.
    registrationClosed: false,
    registrationDeadlineIso: null as string | null,
    // Set to a Google Form URL to redirect directly, or leave null to use the built-in registration form.
    registrationUrl: null as string | null,
    teamSizeLabel: 'Team Event',
    feeLabel: 'To be announced',
  },

  // Central per-event registration URL overrides (replace null with official Google Form URLs when ready)
  eventRegistrationUrls: {
    'promptverse': null as string | null,
    'pixelcraft': null as string | null,
    'algobidz': null as string | null,
    'innovate-x': null as string | null,
    'code-rewind': null as string | null,
    'syntax-storm': null as string | null,
    'cipher-trail': null as string | null,
    'tech-thesis': null as string | null,
    'crack-the-code': null as string | null,
    'brand-mayhem': null as string | null,
    'goalstorm': null as string | null,
    'boundary-x': null as string | null,
    'smash-sphere': null as string | null,
    'chroma-quest': null as string | null,
    'tech-talkdown': null as string | null,
    'mindcache': null as string | null,
    'ctrl-alt-chaos': null as string | null,
    'mr-ms-pinnacle': null as string | null,
    'drop-zone': null as string | null,
    'snapstory': null as string | null,
    'reel-rush': null as string | null,
    'blaze-battle-ground': null as string | null,
  },

  contact: {
    heading: 'GET IN TOUCH',
    description:
      'Questions about events, registration or the hackathon? Reach out to the symposium team and we will get back to you.',
    coordinator: {
      role: 'Symposium Coordinator',
      name: 'To be confirmed',
      phone: 'To be confirmed',
      email: 'To be confirmed',
    },
    hod: {
      role: 'HOD / IT',
      name: 'To be confirmed',
      email: 'To be confirmed',
    },
    department: 'Department of Information Technology',
    college: 'Easwari Engineering College (Autonomous)',
    address: 'To be confirmed',
    mapLink: null as string | null,
  },

  socials: [
    {
      id: 'instagram',
      label: 'Instagram',
      url: 'https://www.instagram.com/student_association_iteec?cnvx=MW9uYjk3YzBsZ3VkbQ==' as string | null,
      note: '',
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      url: 'https://www.linkedin.com/in/departmentofiteec/' as string | null,
      note: '',
    },
    { id: 'youtube', label: 'YouTube', url: null as string | null, note: 'To be confirmed' },
  ],
} as const;
