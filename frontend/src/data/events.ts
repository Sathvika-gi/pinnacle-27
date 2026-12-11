import { CategoryInfo, SymposiumEvent } from '../types';
import { SYMPOSIUM_CONFIG } from '../config/symposium';

export const EVENT_CATEGORIES: CategoryInfo[] = [
  {
    id: 'technical',
    label: 'Technical',
    count: 10,
    summary: 'Coding, design, AI, cryptography and innovation contests that test problem-solving under time pressure.',
    overview:
      'The ten technical events test coding, UI design, AI prompting, cryptography, research and marketing skills. Nine are team events for 3 members and Brand Mayhem is a solo event.',
  },
  {
    id: 'fiesta',
    label: 'Fiesta',
    count: 2,
    summary: 'Fun-filled contests of creativity, teamwork and quick thinking.',
    overview:
      "Fiesta is the lighter side of Pinnacle'27: creative, funny, fast-thinking and a little chaotic. These events reward imagination, confidence and teamwork as much as technical knowledge.",
  },
  {
    id: 'title',
    label: 'Title Event',
    count: 1,
    summary: "A multi-round technical contest to crown Mr/Ms Pinnacle'27.",
    overview: 'The Title Event crowns the face of the symposium.',
  },
  {
    id: 'online',
    label: 'Online',
    count: 2,
    summary: 'Competitive online gaming tournaments you can join from anywhere.',
    overview:
      "Can't be on campus? Online events let you compete from wherever you are, with BGMI and Free Fire tournaments open to all.",
  },
];

const urls = SYMPOSIUM_CONFIG.eventRegistrationUrls;

export const ALL_EVENTS: SymposiumEvent[] = [
  // A. TECHNICAL EVENTS (10)
  {
    id: 'promptverse',
    number: 1,
    name: 'PromptVerse',
    category: 'technical',
    categoryLabel: 'Technical',
    shortDescription: 'AI prompting challenge testing precision, creativity, and structured prompt engineering.',
    fullDescription:
      'PromptVerse is part of the ten technical events lineup at Pinnacle’27 testing AI prompting skills under time pressure.',
    teamSizeLabel: '3 members per team',
    minMembers: 3,
    maxMembers: 3,
    feeLabel: '₹150 per team',
    registrationUrl: urls['promptverse'],
    statusNote: 'Detailed rules and round structure will be updated once the technical events brief is published.',
  },
  {
    id: 'pixelcraft',
    number: 2,
    name: 'PixelCraft',
    category: 'technical',
    categoryLabel: 'Technical',
    shortDescription: 'UI design competition focused on interface craft, visual hierarchy, and usability.',
    fullDescription:
      'PixelCraft is part of the ten technical events lineup at Pinnacle’27 testing UI design skills under time pressure.',
    teamSizeLabel: '3 members per team',
    minMembers: 3,
    maxMembers: 3,
    feeLabel: '₹150 per team',
    registrationUrl: urls['pixelcraft'],
    statusNote: 'Detailed rules and round structure will be updated once the technical events brief is published.',
  },
  {
    id: 'algobidz',
    number: 3,
    name: 'AlgoBidz',
    category: 'technical',
    categoryLabel: 'Technical',
    shortDescription: 'Algorithmic strategy and problem-solving contest combining logic with tactical bidding.',
    fullDescription:
      'AlgoBidz is part of the ten technical events lineup at Pinnacle’27 testing algorithmic thinking and problem-solving under time pressure.',
    teamSizeLabel: '3 members per team',
    minMembers: 3,
    maxMembers: 3,
    feeLabel: '₹150 per team',
    registrationUrl: urls['algobidz'],
    statusNote: 'Detailed rules and round structure will be updated once the technical events brief is published.',
  },
  {
    id: 'innovate-x',
    number: 4,
    name: 'Innovate X',
    category: 'technical',
    categoryLabel: 'Technical',
    shortDescription: 'Innovation and prototype showcase for original ideas and practical engineering solutions.',
    fullDescription:
      'Innovate X is part of the ten technical events lineup at Pinnacle’27 testing innovation and solution building under time pressure.',
    teamSizeLabel: '3 members per team',
    minMembers: 3,
    maxMembers: 3,
    feeLabel: '₹200 per team',
    registrationUrl: urls['innovate-x'],
    statusNote: 'Detailed rules and round structure will be updated once the technical events brief is published.',
  },
  {
    id: 'code-rewind',
    number: 5,
    name: 'Code Rewind',
    category: 'technical',
    categoryLabel: 'Technical',
    shortDescription: 'Reverse-logic and coding challenge testing code comprehension and debugging speed.',
    fullDescription:
      'Code Rewind is part of the ten technical events lineup at Pinnacle’27 testing coding and analytical problem-solving under time pressure.',
    teamSizeLabel: '3 members per team',
    minMembers: 3,
    maxMembers: 3,
    feeLabel: '₹150 per team',
    registrationUrl: urls['code-rewind'],
    statusNote: 'Detailed rules and round structure will be updated once the technical events brief is published.',
  },
  {
    id: 'syntax-storm',
    number: 6,
    name: 'Syntax Storm',
    category: 'technical',
    categoryLabel: 'Technical',
    shortDescription: 'High-tempo programming contest testing speed, syntax mastery, and clean execution.',
    fullDescription:
      'Syntax Storm is part of the ten technical events lineup at Pinnacle’27 testing coding skills under time pressure.',
    teamSizeLabel: '3 members per team',
    minMembers: 3,
    maxMembers: 3,
    feeLabel: '₹150 per team',
    registrationUrl: urls['syntax-storm'],
    statusNote: 'Detailed rules and round structure will be updated once the technical events brief is published.',
  },
  {
    id: 'cipher-trail',
    number: 7,
    name: 'Cipher Trail',
    category: 'technical',
    categoryLabel: 'Technical',
    shortDescription: 'Cryptography and clue-decoding trail built around ciphers, patterns, and deduction.',
    fullDescription:
      'Cipher Trail is part of the ten technical events lineup at Pinnacle’27 testing cryptography and logical deduction under time pressure.',
    teamSizeLabel: '3 members per team',
    minMembers: 3,
    maxMembers: 3,
    feeLabel: '₹150 per team',
    registrationUrl: urls['cipher-trail'],
    statusNote: 'Detailed rules and round structure will be updated once the technical events brief is published.',
  },
  {
    id: 'tech-thesis',
    number: 8,
    name: 'Tech Thesis',
    category: 'technical',
    categoryLabel: 'Technical',
    shortDescription: 'Technical research and paper presentation event judged on depth and clarity.',
    fullDescription:
      'Tech Thesis is part of the ten technical events lineup at Pinnacle’27 testing research and technical presentation skills.',
    teamSizeLabel: '3 members per team',
    minMembers: 3,
    maxMembers: 3,
    feeLabel: '₹200 per team',
    registrationUrl: urls['tech-thesis'],
    statusNote: 'Detailed rules and round structure will be updated once the technical events brief is published.',
  },
  {
    id: 'crack-the-code',
    number: 9,
    name: 'Crack the Code',
    category: 'technical',
    categoryLabel: 'Technical',
    shortDescription: 'Logical coding and problem-cracking sprint designed to challenge team accuracy.',
    fullDescription:
      'Crack the Code is part of the ten technical events lineup at Pinnacle’27 testing coding and problem-solving under time pressure.',
    teamSizeLabel: '3 members per team',
    minMembers: 3,
    maxMembers: 3,
    feeLabel: '₹150 per team',
    registrationUrl: urls['crack-the-code'],
    statusNote: 'Detailed rules and round structure will be updated once the technical events brief is published.',
  },
  {
    id: 'brand-mayhem',
    number: 10,
    name: 'Brand Mayhem',
    category: 'technical',
    categoryLabel: 'Technical',
    shortDescription: 'Solo technical marketing challenge testing positioning, pitch clarity, and brand strategy.',
    fullDescription:
      'Brand Mayhem is the solo event in the ten technical events lineup at Pinnacle’27 testing technical marketing skills.',
    teamSizeLabel: '1 member (Solo)',
    minMembers: 1,
    maxMembers: 1,
    feeLabel: '₹50 per person',
    registrationUrl: urls['brand-mayhem'],
    statusNote: 'Detailed rules and round structure will be updated once the technical events brief is published.',
  },

  // B. FIESTA EVENTS (2)
  {
    id: 'chroma-quest',
    name: 'CHROMA QUEST',
    category: 'fiesta',
    categoryLabel: 'Fiesta',
    shortDescription:
      'Turn a green-screen setup into an entertaining or creative visual story on screen.',
    fullDescription:
      'Chroma Quest hands participants a green-screen setup and asks them to turn it into an entertaining or creative visual scene. You choose the backgrounds, effects and performance that bring your idea to life. The event is about telling a story on screen with a clever use of the green-screen concept. Participants are evaluated on creativity, coordination, presentation and how effectively they use the green screen.',
    teamSizeLabel: '1 member',
    minMembers: 1,
    maxMembers: 1,
    feeLabel: '₹50 per person',
    evaluationCriteria: [
      'Creativity',
      'Coordination',
      'Presentation',
      'Effective use of the green screen',
    ],
    registrationUrl: urls['chroma-quest'],
  },
  {
    id: 'ctrl-alt-chaos',
    name: 'CTRL+ALT+CHAOS',
    category: 'fiesta',
    categoryLabel: 'Fiesta',
    shortDescription:
      'Physical and logical challenges with unexpected rule changes and shifting instructions.',
    fullDescription:
      'Ctrl+Alt+Chaos puts teams through physical and logical challenges while the rules keep changing. Expect unexpected rule changes, conflicting instructions and misleading commands that test whether your team can keep its head. Teams must overcome these system disruptions through quick thinking and strong teamwork. Evaluation is based on adaptability, logical reasoning and decision-making.',
    teamSizeLabel: '3 members',
    minMembers: 3,
    maxMembers: 3,
    feeLabel: '₹150 per team',
    evaluationCriteria: ['Adaptability', 'Logical reasoning', 'Decision-making'],
    registrationUrl: urls['ctrl-alt-chaos'],
  },

  // D. TITLE EVENT (1)
  {
    id: 'mr-ms-pinnacle',
    name: "MR/MS PINNACLE'27",
    subtitle: 'Technical',
    category: 'title',
    categoryLabel: 'Title Event',
    shortDescription:
      "Multi-round flagship technical competition crowning Mr and Ms Pinnacle'27.",
    fullDescription:
      "The Title Event crowns the face of the symposium.\n\nMr/Ms Pinnacle'27 is a multi-round technical competition that tests knowledge, logic, problem-solving and programming skills. Participants move through successive rounds, and each one raises the difficulty. Only those who stay accurate, creative and organised under time pressure reach the final. Evaluation covers accuracy, technical understanding, creativity, time management and overall performance. The winners carry the title of Mr and Ms Pinnacle'27.",
    teamSizeLabel: '1 member',
    minMembers: 1,
    maxMembers: 1,
    feeLabel: '₹50 per person',
    evaluationCriteria: [
      'Accuracy',
      'Technical understanding',
      'Creativity',
      'Time management',
      'Overall performance',
    ],
    registrationUrl: urls['mr-ms-pinnacle'],
  },

  // D. ONLINE EVENTS (2)
  {
    id: 'drop-zone',
    name: 'DROP ZONE',
    subtitle: 'BGMI',
    category: 'online',
    categoryLabel: 'Online',
    shortDescription:
      'Online Battlegrounds Mobile India (BGMI) squad tournament judged on match performance and points.',
    fullDescription:
      'Drop Zone is an online Battlegrounds Mobile India (BGMI) tournament where players compete against each other for the top spot. Teams register in the format specified by the organisers, and matches are played online. Players join the designated room using the room ID and password provided. Fair play is expected, and hacks, cheats or any unfair practices are strictly prohibited. Winners are decided on overall match performance and points earned.',
    teamSizeLabel: '4 members',
    minMembers: 4,
    maxMembers: 4,
    feeLabel: '₹200 per team',
    requiresInGameId: true,
    rules: [
      'Matches are played online; join the designated room via the provided Room ID and password.',
      'Fair play is mandatory; hacks, cheats, or unfair practices result in immediate disqualification.',
    ],
    evaluationCriteria: ['Overall match performance', 'Total points earned'],
    registrationUrl: urls['drop-zone'],
  },
  {
    id: 'blaze-battle-ground',
    name: 'BLAZE BATTLE GROUND',
    subtitle: 'Free Fire',
    category: 'online',
    categoryLabel: 'Online',
    shortDescription:
      'Online Free Fire squad tournament where teams battle for top overall points.',
    fullDescription:
      'Blaze Battle Ground is an online Free Fire tournament where players compete against each other. Teams register in the format specified by the organisers, and matches are played online. Players join the designated room using the room ID and password provided. Fair play is required throughout, and hacks or unfair gameplay methods are strictly prohibited. Winners are decided on match performance and overall points.',
    teamSizeLabel: '4 members',
    minMembers: 4,
    maxMembers: 4,
    feeLabel: '₹200 per team',
    requiresInGameId: true,
    rules: [
      'Matches are played online; join using the provided Room ID and password.',
      'Fair play is required throughout; hacks or unfair gameplay methods are strictly prohibited.',
    ],
    evaluationCriteria: ['Match performance', 'Overall points'],
    registrationUrl: urls['blaze-battle-ground'],
  },
];
